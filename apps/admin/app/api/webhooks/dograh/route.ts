import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { businesses, providerEvents, withBusinessTransaction, withDispatcherTransaction } from "@lobbystack/db";
import { applyDograhOrderCallOutcome } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { getDispatcherDatabase, getWorkerDatabase } from "@/lib/api-helpers";
import { dograhCodWebhookSchema, mapDograhCodWebhookOutcome, verifyDograhBearerAuth } from "@/lib/dograh-webhook";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const configuredSecret = process.env.DOGRAH_CALLBACK_SECRET;
  if (!configuredSecret?.trim()) {
    return NextResponse.json({ error: "Dograh callback secret is not configured." }, { status: 503 });
  }

  if (!verifyDograhBearerAuth(request.headers.get("authorization"), configuredSecret)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON webhook body." }, { status: 400 });
  }

  const parsed = dograhCodWebhookSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Dograh webhook payload." }, { status: 400 });
  }

  const payload = parsed.data;
  const outcome = mapDograhCodWebhookOutcome(payload);
  const deliveryId = request.headers.get("x-dograh-delivery-id")?.trim() || `dograh-run-${payload.call_id}`;
  const rawBusinessId = payload.business_id?.trim() ?? "";
  const rawAttemptId = payload.order_attempt_id?.trim() ?? "";
  const parsedRunId = /^\d+$/.test(payload.call_id) ? Number(payload.call_id) : null;

  if (!isUuid(rawBusinessId)) {
    console.info(
      JSON.stringify({
        event: "ops.dograh.webhook_received_unscoped",
        deliveryId,
        callId: payload.call_id,
        orderReference: payload.order_reference ?? null,
        disposition: outcome.disposition,
        orderStatus: outcome.orderStatus,
        finalCodPriceTnd: outcome.finalCodPriceTnd,
        hasModifications: outcome.orderModifications !== null,
      }),
    );
    return NextResponse.json({
      accepted: true,
      persisted: false,
      deliveryId,
      callId: payload.call_id,
      orderAttemptId: isUuid(rawAttemptId) ? rawAttemptId : null,
      orderReference: payload.order_reference && payload.order_reference !== "none" ? payload.order_reference : null,
      outcome,
    });
  }

  try {
    const businessId = await withDispatcherTransaction(getDispatcherDatabase().db, async (tx) => {
      return (await tx.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, rawBusinessId)).limit(1))[0]?.id;
    });

    if (!businessId) {
      console.error(
        JSON.stringify({
          event: "ops.dograh.webhook_unknown_business",
          deliveryId,
          callId: payload.call_id,
          businessId: rawBusinessId,
        }),
      );
      return NextResponse.json({
        accepted: true,
        persisted: false,
        ignored: true,
        reason: "unknown_business",
        deliveryId,
        callId: payload.call_id,
        outcome,
      });
    }

    const workerDb = getWorkerDatabase().db;
    const inserted = await withBusinessTransaction(workerDb, { businessId, actorType: "worker" }, async (tx) => {
      const [stored] = await tx
        .insert(providerEvents)
        .values({
          provider: "dograh",
          providerEventId: deliveryId,
          eventType: `cod.${outcome.disposition}`,
          businessId,
          payload: {
            raw: payload,
            outcome,
          },
        })
        .onConflictDoNothing()
        .returning({ id: providerEvents.id });
      return Boolean(stored);
    });

    const applied = await applyDograhOrderCallOutcome(
      { db: workerDb },
      {
        businessId,
        orderAttemptId: isUuid(rawAttemptId) ? rawAttemptId : null,
        dograhRunId: parsedRunId,
        disposition: outcome.disposition,
        confirmedAddress: payload.confirmed_address,
        orderModifications: payload.order_modifications,
        finalCodPriceTnd: payload.final_cod_price_tnd,
        courierDeliveryNotes: payload.courier_delivery_notes,
        secondaryPhone: payload.secondary_phone,
        durationSeconds: outcome.callDurationSeconds,
        recordingUrl: outcome.recordingUrl,
        transcriptUrl: outcome.transcriptUrl,
        extractedJson: payload,
      },
    );

    return NextResponse.json({
      accepted: true,
      persisted: inserted,
      duplicate: !inserted || applied.duplicate,
      orderUpdated: applied.applied,
      orderId: applied.orderId,
      newOrderStatus: applied.newOrderStatus,
      deliveryId,
      callId: payload.call_id,
      outcome,
    });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
