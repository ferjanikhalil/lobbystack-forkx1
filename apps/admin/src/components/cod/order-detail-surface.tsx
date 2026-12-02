"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ExternalLink, PhoneCall, Save, Truck, XCircle } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActiveBusiness } from "@/hooks/use-active-business";
import { requestJson } from "@/lib/request-json";
import {
  formatShortDate,
  formatTnd,
  OrderStatusBadge,
  useCodLocale,
  type CodOrderAttemptRecord,
  type CodOrderRecord,
} from "./cod-shared";

type OrderDetailResponse = {
  order: CodOrderRecord;
  attempts: CodOrderAttemptRecord[];
};

export function OrderDetailSurface({ orderId }: { orderId: string }) {
  const { isFr, pick } = useCodLocale();
  const { business } = useActiveBusiness();
  const businessId = business?.businessId;
  const queryClient = useQueryClient();

  const [confirmedAddress, setConfirmedAddress] = useState("");
  const [finalCodAmount, setFinalCodAmount] = useState("");
  const [courierNotes, setCourierNotes] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["orders", "detail", businessId, orderId],
    enabled: Boolean(businessId && orderId),
    queryFn: () =>
      requestJson<OrderDetailResponse>(
        `/api/orders/${encodeURIComponent(orderId)}?businessId=${encodeURIComponent(businessId!)}`,
      ),
  });

  const order = query.data?.order ?? null;
  const attempts = query.data?.attempts ?? [];

  useEffect(() => {
    if (!order) return;
    setConfirmedAddress(order.confirmedAddress ?? order.addressLine ?? "");
    setFinalCodAmount(order.finalCodAmount ?? order.totalAmount ?? "");
    setCourierNotes(order.courierNotes ?? "");
    setTrackingNumber(order.trackingNumber ?? "");
  }, [order?.id, order?.updatedAt]);

  const mutateOrder = useMutation({
    mutationFn: (action: "confirm" | "decline" | "cancel" | "recall" | "update") =>
      requestJson<{ order: CodOrderRecord }>(
        `/api/orders/${encodeURIComponent(orderId)}?businessId=${encodeURIComponent(businessId!)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            confirmedAddress,
            finalCodAmount,
            courierNotes,
            trackingNumber,
          }),
        },
      ),
    onSuccess: (_data, action) => {
      setFeedback(
        action === "confirm"
          ? pick("Order confirmed.", "Commande confirmée.")
          : action === "decline"
            ? pick("Order declined.", "Commande refusée.")
            : action === "cancel"
              ? pick("Order cancelled.", "Commande annulée.")
              : action === "recall"
                ? pick("Call queued.", "Appel mis en file.")
                : pick("Order saved.", "Commande enregistrée."),
      );
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Update failed.", "Échec de la mise à jour.")),
  });

  const shipOrder = useMutation({
    mutationFn: () =>
      requestJson<{ queued: boolean }>(
        `/api/orders/${encodeURIComponent(orderId)}/ship?businessId=${encodeURIComponent(businessId!)}`,
        { method: "POST" },
      ),
    onSuccess: () => {
      setFeedback(pick("Shipment booking queued with your default courier.", "Création du colis mise en file chez votre transporteur."));
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Shipment failed.", "Échec de l'expédition.")),
  });

  if (query.isLoading) {
    return <div className="py-12 text-center text-sm text-muted-foreground">{pick("Loading order...", "Chargement...")}</div>;
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center gap-4 py-12">
        <p className="text-sm text-muted-foreground">{pick("Order not found.", "Commande introuvable.")}</p>
        <Link href="/orders" className={buttonVariants({ variant: "outline", size: "sm" })}>
          <ArrowLeft className="mr-1.5 size-4" />
          {pick("Back to Orders", "Retour aux commandes")}
        </Link>
      </div>
    );
  }

  const canCall = !["confirmed", "cancelled", "calling", "invalid_number"].includes(order.status);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2">
        <Link href="/orders" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          <ArrowLeft className="mr-1.5 size-4" />
          {pick("Orders", "Commandes")}
        </Link>
      </div>

      <PageHeader
        title={`${order.externalRef} — ${order.customerName}`}
        description={`${order.phone}${order.secondaryPhone ? ` / ${order.secondaryPhone}` : ""} · ${order.storeSource.toUpperCase()} · ${formatShortDate(order.createdAt, isFr)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            {canCall ? (
              <Button variant="outline" size="sm" disabled={mutateOrder.isPending} onClick={() => mutateOrder.mutate("recall")}>
                <PhoneCall className="mr-1.5 size-4" />
                {pick("Call Now", "Appeler")}
              </Button>
            ) : null}
            <Button size="sm" disabled={mutateOrder.isPending} onClick={() => mutateOrder.mutate("confirm")}>
              <CheckCircle2 className="mr-1.5 size-4" />
              {pick("Confirm", "Confirmer")}
            </Button>
            {order.status === "confirmed" && !order.trackingNumber ? (
              <Button variant="outline" size="sm" disabled={shipOrder.isPending} onClick={() => shipOrder.mutate()}>
                <Truck className="mr-1.5 size-4" />
                {pick("Book Shipment", "Expédier")}
              </Button>
            ) : null}
            <Button variant="destructive" size="sm" disabled={mutateOrder.isPending} onClick={() => mutateOrder.mutate("decline")}>
              <XCircle className="mr-1.5 size-4" />
              {pick("Decline", "Refuser")}
            </Button>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 rounded-xl border p-5 lg:col-span-6">
          <h3 className="font-semibold">{pick("Order & Delivery Details", "Détails de commande & livraison")}</h3>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">{pick("Product", "Produit")}</dt>
              <dd className="font-medium">{order.productDetails ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{pick("Original Total", "Total initial")}</dt>
              <dd className="font-medium tabular-nums">{formatTnd(order.totalAmount)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{pick("City / Governorate", "Ville / Gouvernorat")}</dt>
              <dd>{[order.city, order.governorate].filter(Boolean).join(", ") || "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{pick("Shipment Status", "Statut livraison")}</dt>
              <dd className="capitalize">{order.shipmentStatus.replace(/_/g, " ")}</dd>
            </div>
          </dl>

          {order.modificationsSummary ? (
            <div className="rounded-lg border border-orange-300 bg-orange-50/70 p-3 text-sm dark:border-orange-900 dark:bg-orange-950/40">
              <span className="text-xs font-semibold uppercase">{pick("AI Extracted Modifications", "Modifications extraites par l'IA")}: </span>
              {order.modificationsSummary}
            </div>
          ) : null}

          <div className="grid gap-3 pt-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium">{pick("Confirmed Address", "Adresse confirmée")}</label>
              <Input value={confirmedAddress} onChange={(e) => setConfirmedAddress(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Final COD Amount (TND)", "Montant COD final (TND)")}</label>
                <Input value={finalCodAmount} onChange={(e) => setFinalCodAmount(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Tracking Number", "Numéro de suivi")}</label>
                <Input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="TN-..." />
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium">{pick("Courier Notes", "Notes livreur")}</label>
              <Input value={courierNotes} onChange={(e) => setCourierNotes(e.target.value)} />
            </div>
            <div>
              <Button variant="outline" size="sm" disabled={mutateOrder.isPending} onClick={() => mutateOrder.mutate("update")}>
                <Save className="mr-1.5 size-4" />
                {pick("Save Changes", "Enregistrer")}
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border p-5 lg:col-span-6">
          <h3 className="font-semibold">
            {pick("AI Call Attempts", "Historique des appels IA")} ({attempts.length})
          </h3>
          {attempts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {pick("No calls have been placed for this order yet.", "Aucun appel n'a encore été passé pour cette commande.")}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {attempts.map((attempt) => (
                <div key={attempt.id} className="flex flex-col gap-2 rounded-lg border bg-muted/20 p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {pick("Attempt", "Tentative")} #{attempt.attemptNumber}
                      {attempt.dograhRunId ? <span className="ml-2 font-mono text-xs text-muted-foreground">Run #{attempt.dograhRunId}</span> : null}
                    </span>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">{attempt.outcome ?? attempt.status}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>{formatShortDate(attempt.placedAt ?? attempt.createdAt, isFr)}</span>
                    {attempt.durationSeconds !== null ? <span>{attempt.durationSeconds}s</span> : null}
                    {attempt.costUsd ? <span>${Number(attempt.costUsd).toFixed(4)}</span> : null}
                  </div>
                  {attempt.errorText ? <div className="text-xs text-destructive">{attempt.errorText}</div> : null}
                  {attempt.recordingUrl ? <audio controls src={attempt.recordingUrl} className="mt-1 w-full" /> : null}
                  {attempt.transcriptUrl ? (
                    <a
                      href={attempt.transcriptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      {pick("View Full Transcript", "Voir la transcription")}
                      <ExternalLink className="size-3" />
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
