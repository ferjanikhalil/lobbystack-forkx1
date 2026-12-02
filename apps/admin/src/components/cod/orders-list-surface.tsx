"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, PhoneCall, Plus, RefreshCw, Search, XCircle } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCard, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useActiveBusiness } from "@/hooks/use-active-business";
import { subscribeRealtimeQuery } from "@/lib/realtime-query";
import { requestJson } from "@/lib/request-json";
import {
  formatShortDate,
  formatTnd,
  OrderStatusBadge,
  useCodLocale,
  type CodOrderCounts,
  type CodOrderRecord,
} from "./cod-shared";

type OrdersListResponse = {
  orders: CodOrderRecord[];
  total: number;
  counts: CodOrderCounts;
};

export function OrdersListSurface() {
  const { isFr, pick } = useCodLocale();
  const { business } = useActiveBusiness();
  const businessId = business?.businessId;
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(id);
  }, [search]);

  useEffect(() => {
    if (!businessId) return;
    return subscribeRealtimeQuery(queryClient, businessId, ["orders"], ["order.updated"]);
  }, [businessId, queryClient]);

  const query = useQuery({
    queryKey: ["orders", "list", businessId, statusFilter, debouncedSearch],
    enabled: Boolean(businessId),
    queryFn: () => {
      const params = new URLSearchParams({
        businessId: businessId!,
        status: statusFilter,
        limit: "100",
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      return requestJson<OrdersListResponse>(`/api/orders?${params.toString()}`);
    },
  });

  const callNowMutation = useMutation({
    mutationFn: (orderId: string) =>
      requestJson<{ queued: boolean }>(`/api/orders/${encodeURIComponent(orderId)}/call?businessId=${encodeURIComponent(businessId!)}`, {
        method: "POST",
      }),
    onSuccess: () => {
      setFeedback(pick("Call queued for Dograh AI voice agent.", "Appel mis en file pour l'agent vocal Dograh."));
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Failed to queue call.", "Impossible de lancer l'appel.")),
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId: string) =>
      requestJson<{ order: CodOrderRecord }>(`/api/orders/${encodeURIComponent(orderId)}?businessId=${encodeURIComponent(businessId!)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      }),
    onSuccess: () => {
      setFeedback(pick("Order cancelled.", "Commande annulée."));
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Failed to cancel order.", "Impossible d'annuler la commande.")),
  });

  const counts = query.data?.counts ?? {
    total: 0,
    pending: 0,
    calling: 0,
    confirmed: 0,
    needsReview: 0,
    declined: 0,
    cancelled: 0,
    unreachable: 0,
    invalidNumber: 0,
  };

  const tabs = [
    { key: "all", label: pick("All", "Toutes"), count: counts.total },
    { key: "pending_group", label: pick("Pending", "En attente"), count: counts.pending },
    { key: "calling", label: pick("Calling", "En cours"), count: counts.calling },
    { key: "confirmed", label: pick("Confirmed", "Confirmées"), count: counts.confirmed },
    { key: "needs_review_queue", label: pick("Needs Review", "À vérifier"), count: counts.needsReview },
    { key: "declined", label: pick("Declined", "Refusées"), count: counts.declined },
    { key: "unreachable", label: pick("Unreachable", "Injoignables"), count: counts.unreachable },
    { key: "invalid_number", label: pick("Invalid Phone", "Numéro invalide"), count: counts.invalidNumber },
  ];

  const exportUrl = businessId ? `/api/orders/export?businessId=${encodeURIComponent(businessId)}` : "#";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={pick("COD Orders", "Commandes COD")}
        description={pick(
          "Manage Cash-on-Delivery orders, trigger AI Derja confirmation calls, and export confirmed orders for shipping.",
          "Gérez vos commandes COD, lancez les appels de confirmation IA en Derja et exportez les commandes confirmées.",
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={exportUrl}
              aria-disabled={!businessId}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Download className="mr-1.5 size-4" />
              {pick("Export Confirmed CSV", "Exporter Confirmées CSV")}
            </a>
            <Link href="/orders/import" className={buttonVariants({ size: "sm" })}>
              <Plus className="mr-1.5 size-4" />
              {pick("Add / Import CSV", "Ajouter / Importer CSV")}
            </Link>
          </div>
        }
      />

      {feedback ? (
        <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-4 py-2.5 text-sm">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs text-muted-foreground hover:text-foreground">
            {pick("Dismiss", "Fermer")}
          </button>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === tab.key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted"
              }`}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums opacity-80">{tab.count}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pick("Search name, phone, ref, city...", "Nom, téléphone, réf, ville...")}
              className="pl-8"
            />
          </div>
          <Button variant="outline" size="icon" onClick={() => void query.refetch()} title={pick("Refresh", "Actualiser")}>
            <RefreshCw className={`size-4 ${query.isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <TableCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{pick("Ref", "Réf")}</TableHead>
              <TableHead>{pick("Customer", "Client")}</TableHead>
              <TableHead>{pick("Phone", "Téléphone")}</TableHead>
              <TableHead>{pick("City / Address", "Ville / Adresse")}</TableHead>
              <TableHead>{pick("COD Total", "Total COD")}</TableHead>
              <TableHead>{pick("Status", "Statut")}</TableHead>
              <TableHead>{pick("Attempts", "Appels")}</TableHead>
              <TableHead>{pick("Created", "Créée")}</TableHead>
              <TableHead className="text-right">{pick("Actions", "Actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.isLoading ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                  {pick("Loading orders...", "Chargement des commandes...")}
                </TableCell>
              </TableRow>
            ) : !query.data?.orders.length ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                  {pick("No orders match this filter yet.", "Aucune commande ne correspond à ce filtre.")}
                </TableCell>
              </TableRow>
            ) : (
              query.data.orders.map((order) => {
                const canCall = !["confirmed", "cancelled", "calling", "invalid_number"].includes(order.status);
                const canCancel = !["cancelled"].includes(order.status);
                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs">
                      <Link href={`/orders/${order.id}`} className="font-medium text-primary hover:underline">
                        {order.externalRef}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link href={`/orders/${order.id}`} className="font-medium hover:underline">
                        {order.customerName}
                      </Link>
                      {order.productDetails ? (
                        <div className="max-w-[200px] truncate text-xs text-muted-foreground">{order.productDetails}</div>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs whitespace-nowrap">{order.phone}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-xs text-muted-foreground">
                      {[order.city, order.confirmedAddress ?? order.addressLine].filter(Boolean).join(" — ") || "—"}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap tabular-nums">
                      {formatTnd(order.finalCodAmount ?? order.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-center text-xs tabular-nums">{order.attemptCount}</TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatShortDate(order.createdAt, isFr)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {canCall ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={callNowMutation.isPending}
                            onClick={() => callNowMutation.mutate(order.id)}
                          >
                            <PhoneCall className="mr-1 size-3.5" />
                            {pick("Call", "Appeler")}
                          </Button>
                        ) : null}
                        {canCancel ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            title={pick("Cancel order", "Annuler")}
                            disabled={cancelMutation.isPending}
                            onClick={() => cancelMutation.mutate(order.id)}
                          >
                            <XCircle className="size-4 text-muted-foreground hover:text-destructive" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableCard>
    </div>
  );
}
