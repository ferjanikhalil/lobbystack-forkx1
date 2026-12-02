import { NextResponse } from "next/server";
import { z } from "zod";

import { deleteCourierConnection, listCourierConnections, upsertCourierConnection } from "@lobbystack/domain";
import { COURIER_CODES } from "@lobbystack/providers";
import { isUuid } from "@lobbystack/shared";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

const upsertCourierSchema = z.object({
  courierCode: z.enum(COURIER_CODES),
  label: z.string().trim().min(1, "Label is required.").max(120),
  credentials: z.record(z.string(), z.unknown()),
  configJson: z.record(z.string(), z.unknown()).optional(),
  isDefault: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

export const GET = operatorRoute(async ({ businessId, transaction }) => {
  const connections = await transaction((tx) => listCourierConnections(tx, businessId));
  return NextResponse.json({ connections });
});

export const POST = operatorRoute(async ({ businessId, userId, body, transaction }) => {
  const parsed = upsertCourierSchema.safeParse(body);
  if (!parsed.success) {
    throw jsonError(parsed.error.issues[0]?.message ?? "Invalid courier connection payload.", 400, "invalid_request");
  }

  const connection = await transaction(
    (tx) =>
      upsertCourierConnection(tx, businessId, {
        ...parsed.data,
        connectedByUserId: userId,
      }),
    { minimumRole: "business_admin" },
  );

  return NextResponse.json({ connection }, { status: 201 });
});

export const DELETE = operatorRoute(async ({ request, businessId, transaction }) => {
  const connectionId = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!isUuid(connectionId)) {
    throw jsonError("Valid courier connection id is required.", 400, "invalid_request");
  }

  const deleted = await transaction(
    (tx) => deleteCourierConnection(tx, businessId, connectionId),
    { minimumRole: "business_admin" },
  );
  if (!deleted) {
    throw jsonError("Courier connection not found.", 404, "not_found");
  }
  return NextResponse.json({ deleted: true });
});
