import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { businesses, providerEvents, withBusinessTransaction, withDispatcherTransaction } from "@lobbystack/db";
import { createOrder } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { getDispatcherDatabase, getWorkerDatabase } from "@/lib/api-helpers";
import { mapShopifyOrderToCreateInput, verifyHmacSha256Base64 } from "@/lib/store-webhooks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
  if (!secret?.trim()) {
    return NextResponse.json({ error: "SHOPIFY_WEBHOOK_SECRET is not configured." }, { status: 503 });
  }

  const businessId = new URL(request.url).searchParams.get("businessId")?.trim() ?? "";
  if (!isUuid(businessId)) {
    return NextResponse.json({ error: "A valid businessId query parameter is required." }, { status: 400 });
  }

  const rawBody = await request.text();
  if (!verifyHmacSha256Base64(rawBody, request.headers.get("x-shopify-hmac-sha256"), secret)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const mapped = mapShopifyOrderToCreateInput(payload);
  if (!mapped.isCod) {
    return NextResponse.json({ accepted: true, skipped: "not_cod" });
  }

  const [business] = await withDispatcherTransaction(getDispatcherDatabase().db, (tx) =>
    tx.select({ id: businesses.id }).from(businesses).where(eq(businesses.id, businessId)).limit(1),
  );
  if (!business) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const webhookId = request.headers.get("x-shopify-webhook-id")?.trim() || `shopify-order:${mapped.externalEventId}`;

  const result = await withBusinessTransaction(getWorkerDatabase().db, { businessId, actorType: "worker" }, async (tx) => {
    const insertedEvent = await tx
      .insert(providerEvents)
      .values({
        businessId,
        provider: "shopify",
        providerEventId: webhookId,
        eventType: request.headers.get("x-shopify-topic") ?? "orders/create",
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
