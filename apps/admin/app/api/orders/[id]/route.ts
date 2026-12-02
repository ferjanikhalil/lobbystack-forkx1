import { NextResponse } from "next/server";
import { z } from "zod";

import { applyManualOrderAction, getOrderDetail } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

const patchOrderSchema = z.object({
  action: z.enum(["confirm", "decline", "cancel", "recall", "update"]),
  confirmedAddress: z.string().trim().max(400).nullable().optional(),
  finalCodAmount: z.union([z.number(), z.string()]).nullable().optional(),
  courierNotes: z.string().trim().max(1000).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  trackingNumber: z.string().trim().max(120).nullable().optional(),
  shipmentStatus: z.enum(["not_shipped", "booked", "in_transit", "delivered", "returned"]).nullable().optional(),
});

export const GET = operatorRoute<{ id: string }>(async ({ businessId, transaction }, params) => {
  if (!params?.id || !isUuid(params.id)) {
    throw jsonError("Invalid order ID.", 400, "invalid_request");
  }
  const detail = await transaction((tx) => getOrderDetail(tx, businessId, params.id));
  if (!detail) {
    throw jsonError("Order not found.", 404, "not_found");
  }
  return NextResponse.json(detail);
});

export const PATCH = operatorRoute<{ id: string }>(async ({ businessId, body, transaction }, params) => {
  if (!params?.id || !isUuid(params.id)) {
    throw jsonError("Invalid order ID.", 400, "invalid_request");
  }
  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    throw jsonError(parsed.error.issues[0]?.message ?? "Invalid order update.", 400, "invalid_request");
  }

  try {
    const order = await transaction(
      (tx) => applyManualOrderAction(tx, businessId, params.id, parsed.data),
      { minimumRole: "scheduler" },
    );
    if (!order) {
      throw jsonError("Order not found.", 404, "not_found");
    }
    return NextResponse.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "Order not found.") {
      throw jsonError("Order not found.", 404, "not_found");
    }
    throw jsonError(error instanceof Error ? error.message : "Failed to update order.", 400, "invalid_request");
  }
});
