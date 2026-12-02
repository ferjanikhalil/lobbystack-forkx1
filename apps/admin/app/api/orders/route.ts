import { NextResponse } from "next/server";
import { z } from "zod";

import { createOrder, listOrders } from "@lobbystack/domain";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  externalRef: z.string().trim().max(120).optional(),
  customerName: z.string().trim().min(1, "Customer name is required.").max(160),
  phone: z.string().trim().min(4, "Phone number is required.").max(40),
  secondaryPhone: z.string().trim().max(40).nullable().optional(),
  addressLine: z.string().trim().max(400).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  governorate: z.string().trim().max(120).nullable().optional(),
  productDetails: z.string().trim().max(500).nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(1000).optional(),
  unitPriceTnd: z.coerce.number().min(0).max(1_000_000).nullable().optional(),
  deliveryFeeTnd: z.coerce.number().min(0).max(10_000).nullable().optional(),
  totalAmountTnd: z.coerce.number().positive().max(1_000_000).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
  autoQueueCall: z.boolean().optional(),
});

function parseDateParam(raw: string | null): Date | undefined {
  if (!raw?.trim()) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export const GET = operatorRoute(async ({ request, businessId, transaction }) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? undefined;
  const search = url.searchParams.get("search") ?? undefined;
  const from = parseDateParam(url.searchParams.get("from"));
  const to = parseDateParam(url.searchParams.get("to"));
  const limitRaw = Number(url.searchParams.get("limit") ?? "50");
  const offsetRaw = Number(url.searchParams.get("offset") ?? "0");
  const limit = Number.isFinite(limitRaw) ? limitRaw : 50;
  const offset = Number.isFinite(offsetRaw) ? offsetRaw : 0;

  const data = await transaction((tx) =>
    listOrders(tx, businessId, { status, search, from, to, limit, offset }),
  );
  return NextResponse.json(data);
});

export const POST = operatorRoute(async ({ businessId, body, transaction }) => {
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    throw jsonError(parsed.error.issues[0]?.message ?? "Invalid order payload.", 400, "invalid_request");
  }

  try {
    const result = await transaction(
      (tx) => createOrder(tx, businessId, parsed.data),
      { minimumRole: "scheduler" },
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    throw jsonError(error instanceof Error ? error.message : "Failed to create order.", 400, "invalid_request");
  }
});
