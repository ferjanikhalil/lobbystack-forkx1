import { NextResponse } from "next/server";
import { z } from "zod";

import { withBusinessTransaction } from "@lobbystack/db";
import { bearerToken, createOrder, listOrders, resolveApiKey, touchApiKeyLastUsed } from "@lobbystack/domain";
import { getWorkerDatabase } from "@/lib/api-helpers";
import { runAfterResponse } from "@/lib/after-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const v1CreateOrderSchema = z.object({
  external_ref: z.string().trim().max(120).optional(),
  customer_name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(4).max(40),
  secondary_phone: z.string().trim().max(40).nullable().optional(),
  address_line: z.string().trim().max(400).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  governorate: z.string().trim().max(120).nullable().optional(),
  product_details: z.string().trim().max(500).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(1000).optional(),
  unit_price_tnd: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  delivery_fee_tnd: z.coerce.number().min(0).max(10_000).nullable().optional(),
  total_amount_tnd: z.coerce.number().positive().max(1_000_000).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  auto_queue_call: z.boolean().optional(),
});

async function authenticateOrdersApiKey(request: Request, requiredScope: "orders:read" | "orders:write") {
  const token = bearerToken(request.headers.get("authorization"));
  if (!token) {
    return { error: NextResponse.json({ error: { code: "unauthorized", message: "Bearer API key is required." } }, { status: 401 }) };
  }
  const db = getWorkerDatabase().db;
  const resolved = await resolveApiKey({ db }, token);
  if (!resolved) {
    return { error: NextResponse.json({ error: { code: "unauthorized", message: "Invalid or revoked API key." } }, { status: 401 }) };
  }
  if (!resolved.scopes.includes(requiredScope)) {
    return {
      error: NextResponse.json(
        { error: { code: "insufficient_scope", message: `API key requires '${requiredScope}' scope.` } },
        { status: 403 },
      ),
    };
  }
  runAfterResponse(() => touchApiKeyLastUsed({ db }, { businessId: resolved.businessId, apiKeyId: resolved.apiKeyId }));
  return { db, resolved };
}

export async function GET(request: Request) {
  const auth = await authenticateOrdersApiKey(request, "orders:read");
  if ("error" in auth) return auth.error;

  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? undefined;
  const search = url.searchParams.get("search") ?? undefined;
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? "50") || 50, 1), 200);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? "0") || 0, 0);

  const data = await withBusinessTransaction(auth.db, { businessId: auth.resolved.businessId, actorType: "worker" }, (tx) =>
    listOrders(tx, auth.resolved.businessId, { status, search, limit, offset }),
  );
  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const auth = await authenticateOrdersApiKey(request, "orders:write");
  if ("error" in auth) return auth.error;

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "invalid_json", message: "Invalid JSON body." } }, { status: 400 });
  }

  const parsed = v1CreateOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: parsed.error.issues[0]?.message ?? "Invalid order payload." } },
      { status: 400 },
    );
  }

  const d = parsed.data;
  try {
    const result = await withBusinessTransaction(auth.db, { businessId: auth.resolved.businessId, actorType: "worker" }, (tx) =>
      createOrder(tx, auth.resolved.businessId, {
        externalRef: d.external_ref,
        storeSource: "api",
        customerName: d.customer_name,
        phone: d.phone,
        secondaryPhone: d.secondary_phone,
        addressLine: d.address_line,
        city: d.city,
        governorate: d.governorate,
        productDetails: d.product_details,
        quantity: d.quantity,
        unitPriceTnd: d.unit_price_tnd,
        deliveryFeeTnd: d.delivery_fee_tnd,
        totalAmountTnd: d.total_amount_tnd,
        notes: d.notes,
        autoQueueCall: d.auto_queue_call,
      }),
    );
    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: error instanceof Error ? error.message : "Failed to create order." } },
      { status: 400 },
    );
  }
}
