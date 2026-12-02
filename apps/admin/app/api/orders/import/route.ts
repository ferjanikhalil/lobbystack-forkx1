import { NextResponse } from "next/server";
import { z } from "zod";

import { importOrdersFromCsv } from "@lobbystack/domain";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

const importSchema = z.object({
  fileName: z.string().trim().min(1).max(200).default("orders.csv"),
  csvText: z.string().min(1, "CSV content is required.").max(5_000_000, "CSV file is too large (max 5 MB)."),
  autoQueueCalls: z.boolean().optional(),
});

export const POST = operatorRoute(async ({ businessId, userId, body, transaction }) => {
  const parsed = importSchema.safeParse(body);
  if (!parsed.success) {
    throw jsonError(parsed.error.issues[0]?.message ?? "Invalid CSV import payload.", 400, "invalid_request");
  }

  const result = await transaction(
    (tx) =>
      importOrdersFromCsv(tx, businessId, {
        fileName: parsed.data.fileName,
        csvText: parsed.data.csvText,
        uploadedByUserId: userId,
        autoQueueCalls: parsed.data.autoQueueCalls,
      }),
    { minimumRole: "scheduler" },
  );

  return NextResponse.json(result, { status: 201 });
});
