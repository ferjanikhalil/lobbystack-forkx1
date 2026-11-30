import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { businesses, enqueueOutbox, providerEvents, withBusinessTransaction, withDispatcherTransaction } from "@lobbystack/db";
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
      orderAttemptId: payload.order_attempt_id && payload.order_attempt_id !== "none" ? payload.order_attempt_id : null,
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

    const inserted = await withBusinessTransaction(getWorkerDatabase().db, { businessId, actorType: "worker" }, async (tx) => {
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

      if (stored) {
        await enqueueOutbox(tx, {
          topic: "dograh.cod.outcome_received",
          businessId,
          aggregateType: "provider_event",
          aggregateId: stored.id,
          dedupeKey: `provider-event:dograh:${deliveryId}`,
          payload: {
            providerEventId: stored.id,
            callId: payload.call_id,
            orderAttemptId: payload.order_attempt_id ?? null,
            orderReference: payload.order_reference ?? null,
            outcome,
          },
        });
      }
      return Boolean(stored);
    });

    return NextResponse.json({
      accepted: true,
      persisted: inserted,
      duplicate: !inserted,
      deliveryId,
      callId: payload.call_id,
      outcome,
    });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
