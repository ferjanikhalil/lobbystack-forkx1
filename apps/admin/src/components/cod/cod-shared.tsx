"use client";

import { useTranslation } from "react-i18next";

export type CodOrderRecord = {
  id: string;
  businessId: string;
  externalRef: string;
  storeSource: string;
  customerName: string;
  phone: string;
  secondaryPhone: string | null;
  addressLine: string | null;
  confirmedAddress: string | null;
  city: string | null;
  governorate: string | null;
  productDetails: string | null;
  unitPriceTnd: string | null;
  deliveryFeeTnd: string | null;
  totalAmount: string;
  finalCodAmount: string | null;
  currency: string;
  status: string;
  shipmentStatus: string;
  courierCode: string | null;
  trackingNumber: string | null;
  courierNotes: string | null;
  modificationsSummary: string | null;
  suppressCalls: boolean;
  nextRetryAt: string | null;
  attemptCount: number;
  confirmedAt: string | null;
  shippedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CodOrderAttemptRecord = {
  id: string;
  orderId: string;
  attemptNumber: number;
  dograhRunId: number | null;
  dograhWorkflowRunName: string | null;
  status: string;
  outcome: string | null;
  durationSeconds: number | null;
  costUsd: string | null;
  recordingUrl: string | null;
  transcriptUrl: string | null;
  extractedJson: Record<string, unknown> | null;
  errorText: string | null;
  placedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
};

export type CodOrderCounts = {
  total: number;
  pending: number;
  calling: number;
  confirmed: number;
  needsReview: number;
  declined: number;
  cancelled: number;
  unreachable: number;
  invalidNumber: number;
};

export function useCodLocale() {
  const { i18n } = useTranslation();
  const isFr = i18n.language?.toLowerCase().startsWith("fr") ?? false;
  return {
    isFr,
    pick: <T,>(en: T, fr: T): T => (isFr ? fr : en),
  };
}

const STATUS_STYLES: Record<string, { bg: string; en: string; fr: string }> = {
  pending: { bg: "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200", en: "Pending", fr: "En attente" },
  queued: { bg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200", en: "Queued", fr: "En file" },
  calling: { bg: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200", en: "Calling", fr: "Appel en cours" },
  confirmed: { bg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200", en: "Confirmed", fr: "Confirmée" },
  needs_review: { bg: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200", en: "Needs Review", fr: "À vérifier" },
  needs_change: { bg: "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200", en: "Needs Change", fr: "Modifiée" },
  declined: { bg: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200", en: "Declined", fr: "Refusée" },
  cancelled: { bg: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300", en: "Cancelled", fr: "Annulée" },
  unreachable: { bg: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200", en: "Unreachable", fr: "Injoignable" },
  invalid_number: { bg: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200", en: "Invalid Phone", fr: "Numéro invalide" },
};

export function OrderStatusBadge({ status }: { status: string }) {
  const { isFr } = useCodLocale();
  const cfg = STATUS_STYLES[status] ?? {
    bg: "bg-muted text-muted-foreground",
    en: status,
    fr: status,
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.bg}`}>
      {isFr ? cfg.fr : cfg.en}
    </span>
  );
}

export function formatTnd(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return `${value} TND`;
  return `${num.toFixed(num % 1 === 0 ? 0 : 2)} TND`;
}

export function formatShortDate(iso: string | null | undefined, isFr: boolean): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(isFr ? "fr-TN" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
