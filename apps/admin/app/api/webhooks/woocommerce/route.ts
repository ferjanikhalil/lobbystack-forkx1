import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { businesses, providerEvents, withBusinessTransaction, withDispatcherTransaction } from "@lobbystack/db";
import { createOrder } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { getDispatcherDatabase, getWorkerDatabase } from "@/lib/api-helpers";
import { mapWooCommerceOrderToCreateInput, verifyHmacSha256Base64 } from "@/lib/store-webhooks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.WOOCOMMERCE_WEBHOOK_SECRET;
  if (!secret?.trim()) {
    return NextResponse.json({ error: "WOOCOMMERCE_WEBHOOK_SECRET is not configured." }, { status: 503 });
  }

  const businessId = new URL(request.url).searchParams.get("businessId")?.trim() ?? "";
  if (!isUuid(businessId)) {
    return NextResponse.json({ error: "A valid businessId query parameter is required." }, { status: 400 });
  }

  const rawBody = await request.text();
  // WooCommerce sends a form-encoded ping (`webhook_id=...`) when first registering a webhook.
  if (rawBody.startsWith("webhook_id=")) {
    return NextResponse.json({ accepted: true, ping: true });
  }

  if (!verifyHmacSha256Base64(rawBody, request.headers.get("x-wc-webhook-signature"), secret)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const mapped = mapWooCommerceOrderToCreateInput(payload);
  if (!mapped.isCod) {
    return NextResponse.json({ accepted: true, skipped: "not_cod" });
  }

  const [business] = await withDispatcherTransaction(getDispatcherDatabase().db, (tx) =>
    tx.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, businessId)).limit(1),
  );
  if (!business) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const deliveryId = request.headers.get("x-wc-webhook-delivery-id")?.trim() || `wc-order:${mapped.externalEventId}`;

  const result = await withBusinessTransaction(getWorkerDatabase().db, { businessId, actorType: "worker" }, async (tx) => {
    const insertedEvent = await tx
      .insert(providerEvents)
      .values({
        businessId,
        provider: "woocommerce",
        providerEventId: deliveryId,
        eventType: request.headers.get("x-wc-webhook-topic") ?? "order.created",
        payload,
      })
      .onConflictDoNothing()
      .returning({ id: providerEvents.id });

    if (insertedEvent.length === 0) {
      return { duplicate: true as const };
    }

    const created = await createOrder(tx, businessId, mapped.input);
    return {
      duplicate: false as const,
      orderId: created.order.id,
      status: created.order.status,
      queuedCall: created.queuedCall,
    };
  });

  return NextResponse.json({ accepted: true, ...result });
}
