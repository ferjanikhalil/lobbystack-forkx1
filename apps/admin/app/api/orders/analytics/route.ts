import { NextResponse } from "next/server";

import { getCodAnalytics } from "@lobbystack/domain";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

export const GET = operatorRoute(async ({ request, businessId, transaction }) => {
  const url = new URL(request.url);
  const daysRaw = Number(url.searchParams.get("days") ?? "30");
  const days = Number.isFinite(daysRaw) ? daysRaw : 30;
  const analytics = await transaction((tx) => getCodAnalytics(tx, businessId, days));
  return NextResponse.json({ analytics });
});
