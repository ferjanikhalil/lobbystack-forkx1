import { exportConfirmedOrdersRows } from "@lobbystack/domain";
import { formatConfirmedOrdersCsv } from "@lobbystack/shared";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

function parseDateParam(raw: string | null): Date | undefined {
  if (!raw?.trim()) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export const GET = operatorRoute(async ({ request, businessId, transaction }) => {
  const url = new URL(request.url);
  const from = parseDateParam(url.searchParams.get("from"));
  const to = parseDateParam(url.searchParams.get("to"));

  const rows = await transaction((tx) => exportConfirmedOrdersRows(tx, businessId, { from, to }));
  const csv = formatConfirmedOrdersCsv(rows);
  const dateTag = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="confirmed-orders-${dateTag}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
