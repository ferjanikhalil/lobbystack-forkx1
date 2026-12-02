import { NextResponse } from "next/server";

import { triggerOrderCallNow } from "@lobbystack/domain";
import { isUuid } from "@lobbystack/shared";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

export const POST = operatorRoute<{ id: string }>(async ({ businessId, transaction }, params) => {
  if (!params?.id || !isUuid(params.id)) {
    throw jsonError("Invalid order ID.", 400, "invalid_request");
  }

  const result = await transaction(
    (tx) => triggerOrderCallNow(tx, businessId, params.id),
    { minimumRole: "scheduler" },
  );

  if (!result.queued) {
    const status = result.reason === "Order not found." ? 404 : 409;
    throw jsonError(result.reason ?? "Unable to queue call.", status, status === 404 ? "not_found" : "conflict");
  }

  return NextResponse.json(result);
});
