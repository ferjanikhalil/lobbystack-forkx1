"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ExternalLink, PhoneCall, XCircle } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActiveBusiness } from "@/hooks/use-active-business";
import { subscribeRealtimeQuery } from "@/lib/realtime-query";
import { requestJson } from "@/lib/request-json";
import {
  formatShortDate,
  formatTnd,
  OrderStatusBadge,
  useCodLocale,
  type CodOrderAttemptRecord,
  type CodOrderRecord,
} from "./cod-shared";

type OrdersListResponse = {
  orders: CodOrderRecord[];
  total: number;
};

type OrderDetailResponse = {
  order: CodOrderRecord;
  attempts: CodOrderAttemptRecord[];
};

export function OrdersReviewSurface() {
  const { isFr, pick } = useCodLocale();
  const { business } = useActiveBusiness();
  const businessId = business?.businessId;
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addressDraft, setAddressDraft] = useState("");
  const [codDraft, setCodDraft] = useState("");
  const [courierNotesDraft, setCourierNotesDraft] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) return;
    return subscribeRealtimeQuery(queryClient, businessId, ["orders"], ["order.updated"]);
  }, [businessId, queryClient]);

  const queueQuery = useQuery({
    queryKey: ["orders", "review-queue", businessId],
    enabled: Boolean(businessId),
    queryFn: () =>
      requestJson<OrdersListResponse>(
        `/api/orders?businessId=${encodeURIComponent(businessId!)}&status=needs_review_queue&limit=100`,
      ),
  });

  const queueOrders = queueQuery.data?.orders ?? [];
  const activeOrderId = selectedId && queueOrders.some((o) => o.id === selectedId) ? selectedId : (queueOrders[0]?.id ?? null);

  const detailQuery = useQuery({
    queryKey: ["orders", "detail", businessId, activeOrderId],
    enabled: Boolean(businessId && activeOrderId),
    queryFn: () =>
      requestJson<OrderDetailResponse>(
        `/api/orders/${encodeURIComponent(activeOrderId!)}?businessId=${encodeURIComponent(businessId!)}`,
      ),
  });

  const activeOrder = detailQuery.data?.order ?? null;
  const attempts = detailQuery.data?.attempts ?? [];

  useEffect(() => {
    if (!activeOrder) return;
    setAddressDraft(activeOrder.confirmedAddress ?? activeOrder.addressLine ?? "");
    setCodDraft(activeOrder.finalCodAmount ?? activeOrder.totalAmount ?? "");
    setCourierNotesDraft(activeOrder.courierNotes ?? "");
  }, [activeOrder?.id]);

  const actionMutation = useMutation({
    mutationFn: (payload: { action: "confirm" | "decline" | "recall" }) =>
      requestJson<{ order: CodOrderRecord }>(
        `/api/orders/${encodeURIComponent(activeOrderId!)}?businessId=${encodeURIComponent(businessId!)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: payload.action,
            confirmedAddress: addressDraft,
            finalCodAmount: codDraft,
            courierNotes: courierNotesDraft,
          }),
        },
      ),
    onSuccess: (_data, variables) => {
      const msg =
        variables.action === "confirm"
          ? pick("Order confirmed.", "Commande confirmée.")
          : variables.action === "decline"
            ? pick("Order declined.", "Commande refusée.")
            : pick("Re-call queued.", "Nouvel appel mis en file.");
      setFeedback(msg);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Action failed.", "Échec de l'action.")),
  });

  const latestAttempt = attempts[0] ?? null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={pick("Needs Review Queue", "File de vérification")}
        description={pick(
          "Orders flagged by Dograh AI for modification, callback request, or human review. Listen to the call and approve or decline.",
          "Commandes signalées par l'IA Dograh (modification, rappel demandé ou vérification humaine). Écoutez l'appel et validez.",
        )}
      />

      {feedback ? (
        <div className="flex items-center justify-between rounded-lg border bg-muted/50 px-4 py-2.5 text-sm">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs text-muted-foreground hover:text-foreground">
            {pick("Dismiss", "Fermer")}
          </button>
        </div>
      ) : null}

      {queueQuery.isLoading ? (
        <div className="rounded-xl border p-10 text-center text-sm text-muted-foreground">
          {pick("Loading review queue...", "Chargement de la file...")}
        </div>
      ) : queueOrders.length === 0 ? (
        <div className="rounded-xl border p-10 text-center">
          <p className="text-base font-medium">{pick("All caught up!", "Tout est vérifié !")}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {pick("No orders currently need human review.", "Aucune commande ne nécessite de vérification humaine.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col gap-2 lg:col-span-4">
            {queueOrders.map((item) => {
              const isSelected = item.id === activeOrderId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex flex-col gap-1.5 rounded-xl border p-3.5 text-left transition-colors ${
                    isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium">{item.externalRef}</span>
                    <OrderStatusBadge status={item.status} />
                  </div>
                  <div className="font-medium">{item.customerName}</div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono">{item.phone}</span>
                    <span className="font-medium text-foreground tabular-nums">{formatTnd(item.finalCodAmount ?? item.totalAmount)}</span>
                  </div>
                  {item.modificationsSummary ? (
                    <div className="mt-1 rounded bg-orange-50 px-2 py-1 text-xs text-orange-900 dark:bg-orange-950/50 dark:text-orange-200">
                      {item.modificationsSummary}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border p-5 lg:col-span-8">
            {!activeOrder ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                {pick("Select an order to review.", "Sélectionnez une commande.")}
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold">{activeOrder.customerName}</h2>
                      <OrderStatusBadge status={activeOrder.status} />
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {activeOrder.externalRef} · {activeOrder.phone}
                      {activeOrder.secondaryPhone ? ` / ${activeOrder.secondaryPhone}` : ""}
                    </p>
                  </div>
                  <Link href={`/orders/${activeOrder.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    {pick("Full Details", "Détails complets")}
                    <ExternalLink className="ml-1.5 size-3.5" />
                  </Link>
                </div>

                {activeOrder.modificationsSummary ? (
                  <div className="rounded-lg border border-orange-300 bg-orange-50/70 p-3 text-sm text-orange-950 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-100">
                    <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
                      {pick("Requested Modification", "Modification demandée")}
                    </div>
                    <div className="mt-1">{activeOrder.modificationsSummary}</div>
                  </div>
                ) : null}

                {latestAttempt ? (
                  <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3.5">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {pick("Latest Call Attempt", "Dernier appel")} #{latestAttempt.attemptNumber} · {latestAttempt.outcome ?? latestAttempt.status}
                      </span>
                      <span>{formatShortDate(latestAttempt.finishedAt ?? latestAttempt.placedAt, isFr)}</span>
                    </div>
                    {latestAttempt.recordingUrl ? (
                      <audio controls src={latestAttempt.recordingUrl} className="mt-1 w-full" />
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {pick("No recording URL attached to this attempt.", "Aucun enregistrement audio pour cet appel.")}
                      </p>
                    )}
                    {latestAttempt.transcriptUrl ? (
                      <a
                        href={latestAttempt.transcriptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        {pick("Open Transcript", "Ouvrir la transcription")}
                        <ExternalLink className="size-3" />
                      </a>
                    ) : null}
                  </div>
                ) : null}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium">{pick("Confirmed Delivery Address", "Adresse confirmée")}</label>
                    <Input value={addressDraft} onChange={(e) => setAddressDraft(e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium">{pick("Final COD Amount (TND)", "Montant COD final (TND)")}</label>
                    <Input value={codDraft} onChange={(e) => setCodDraft(e.target.value)} />
                  </div>
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="text-xs font-medium">{pick("Courier Delivery Notes", "Notes pour le livreur")}</label>
                    <Input value={courierNotesDraft} onChange={(e) => setCourierNotesDraft(e.target.value)} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                  <Button
                    disabled={actionMutation.isPending}
                    onClick={() => actionMutation.mutate({ action: "confirm" })}
                  >
                    <CheckCircle2 className="mr-1.5 size-4" />
                    {pick("Confirm Order", "Confirmer la commande")}
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={actionMutation.isPending}
                    onClick={() => actionMutation.mutate({ action: "decline" })}
                  >
                    <XCircle className="mr-1.5 size-4" />
                    {pick("Decline", "Refuser")}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={actionMutation.isPending}
                    onClick={() => actionMutation.mutate({ action: "recall" })}
                  >
                    <PhoneCall className="mr-1.5 size-4" />
                    {pick("Re-call Customer", "Rappeler le client")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
