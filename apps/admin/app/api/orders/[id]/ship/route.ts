import { NextResponse } from "next/server";

import { enqueueShipmentBookingInTransaction, getOrderDetail } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

export const POST = operatorRoute<{ id: string }>(async ({ businessId, transaction }, params) => {
  if (!params?.id || !isUuid(params.id)) {
    throw jsonError("Invalid order ID.", 400, "invalid_request");
  }

  const queued = await transaction(
    async (tx) => {
      const detail = await getOrderDetail(tx, businessId, params.id);
      if (!detail) {
        throw jsonError("Order not found.", 404, "not_found");
      }
      if (detail.order.status !== "confirmed") {
        throw jsonError("Only confirmed orders can be shipped.", 409, "conflict");
      }
      const ok = await enqueueShipmentBookingInTransaction(tx, businessId, params.id);
      if (!ok) {
        throw jsonError("No enabled courier connection configured. Add one in COD Settings first.", 409, "conflict");
      }
      return true;
    },
    { minimumRole: "scheduler" },
  );

  return NextResponse.json({ queued });
});
