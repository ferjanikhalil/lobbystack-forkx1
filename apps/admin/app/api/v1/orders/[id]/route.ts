import { NextResponse } from "next/server";
import { z } from "zod";

import { withBusinessTransaction } from "@lobbystack/db";
import { applyManualOrderAction, bearerToken, getOrderDetail, resolveApiKey, touchApiKeyLastUsed } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { getWorkerDatabase } from "@/lib/api-helpers";
import { runAfterResponse } from "@/lib/after-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const v1PatchOrderSchema = z.object({
  action: z.enum(["confirm", "decline", "cancel", "recall", "update"]),
  confirmed_address: z.string().trim().max(400).nullable().optional(),
  final_cod_amount: z.union([z.number(), z.string()]).nullable().optional(),
  courier_notes: z.string().trim().max(1000).nullable().optional(),
  tracking_number: z.string().trim().max(120).nullable().optional(),
  shipment_status: z.enum(["not_shipped", "booked", "in_transit", "delivered", "returned"]).nullable().optional(),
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

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authenticateOrdersApiKey(request, "orders:read");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: { code: "invalid_request", message: "Invalid order ID." } }, { status: 400 });
  }

  const detail = await withBusinessTransaction(auth.db, { businessId: auth.resolved.businessId, actorType: "worker" }, (tx) =>
    getOrderDetail(tx, auth.resolved.businessId, id),
  );
  if (!detail) {
    return NextResponse.json({ error: { code: "not_found", message: "Order not found." } }, { status: 404 });
  }
  return NextResponse.json({ data: detail });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authenticateOrdersApiKey(request, "orders:write");
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: { code: "invalid_request", message: "Invalid order ID." } }, { status: 400 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: { code: "invalid_json", message: "Invalid JSON body." } }, { status: 400 });
  }

  const parsed = v1PatchOrderSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: parsed.error.issues[0]?.message ?? "Invalid payload." } },
      { status: 400 },
    );
  }

  const d = parsed.data;
  try {
    const order = await withBusinessTransaction(auth.db, { businessId: auth.resolved.businessId, actorType: "worker" }, (tx) =>
      applyManualOrderAction(tx, auth.resolved.businessId, id, {
        action: d.action,
        confirmedAddress: d.confirmed_address,
        finalCodAmount: d.final_cod_amount,
        courierNotes: d.courier_notes,
        trackingNumber: d.tracking_number,
        shipmentStatus: d.shipment_status,
      }),
    );
    if (!order) {
      return NextResponse.json({ error: { code: "not_found", message: "Order not found." } }, { status: 404 });
    }
    return NextResponse.json({ data: { order } });
  } catch (error) {
    return NextResponse.json(
      { error: { code: "invalid_request", message: error instanceof Error ? error.message : "Update failed." } },
      { status: 400 },
    );
  }
}
