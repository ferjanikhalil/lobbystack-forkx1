"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActiveBusiness } from "@/hooks/use-active-business";
import { requestJson } from "@/lib/request-json";
import { formatTnd, useCodLocale } from "./cod-shared";

type VoiceSettingsDto = {
  enabled: boolean;
  dograhAgentUuid: string | null;
  storeNameArabic: string | null;
  defaultDeliveryFeeTnd: string;
  timezone: string;
  maxAttempts: number;
  retryDelayMinutes: number;
  concurrencyPerBusiness: number;
  autoShipOnConfirm: boolean;
};

type CodAnalyticsDto = {
  days: number;
  totalOrders: number;
  confirmedOrders: number;
  declinedOrders: number;
  cancelledOrders: number;
  needsReviewOrders: number;
  pendingOrders: number;
  unreachableOrders: number;
  invalidNumberOrders: number;
  shippedOrders: number;
  totalCallAttempts: number;
  answeredCallAttempts: number;
  answerRatePct: number;
  confirmationRatePct: number;
  cancellationRatePct: number;
  confirmedToShippedRatePct: number;
  confirmedCodTotalTnd: number;
  totalCallCostUsd: number;
};

export function OrdersSettingsSurface() {
  const { pick } = useCodLocale();
  const { business } = useActiveBusiness();
  const businessId = business?.businessId;
  const queryClient = useQueryClient();

  const [days, setDays] = useState(30);
  const [enabled, setEnabled] = useState(false);
  const [storeNameArabic, setStoreNameArabic] = useState("");
  const [dograhAgentUuid, setDograhAgentUuid] = useState("tunisian-cod-confirmation");
  const [defaultDeliveryFeeTnd, setDefaultDeliveryFeeTnd] = useState("7");
  const [maxAttempts, setMaxAttempts] = useState("3");
  const [retryDelayMinutes, setRetryDelayMinutes] = useState("60");
  const [concurrencyPerBusiness, setConcurrencyPerBusiness] = useState("5");
  const [feedback, setFeedback] = useState<string | null>(null);

  const settingsQuery = useQuery({
    queryKey: ["orders", "settings", businessId],
    enabled: Boolean(businessId),
    queryFn: () =>
      requestJson<{ settings: VoiceSettingsDto }>(
        `/api/orders/settings?businessId=${encodeURIComponent(businessId!)}`,
      ),
  });

  const analyticsQuery = useQuery({
    queryKey: ["orders", "analytics", businessId, days],
    enabled: Boolean(businessId),
    queryFn: () =>
      requestJson<{ analytics: CodAnalyticsDto }>(
        `/api/orders/analytics?businessId=${encodeURIComponent(businessId!)}&days=${days}`,
      ),
  });

  useEffect(() => {
    const s = settingsQuery.data?.settings;
    if (!s) return;
    setEnabled(s.enabled);
    setStoreNameArabic(s.storeNameArabic ?? "");
    setDograhAgentUuid(s.dograhAgentUuid ?? "tunisian-cod-confirmation");
    setDefaultDeliveryFeeTnd(String(Number(s.defaultDeliveryFeeTnd)));
    setMaxAttempts(String(s.maxAttempts));
    setRetryDelayMinutes(String(s.retryDelayMinutes));
    setConcurrencyPerBusiness(String(s.concurrencyPerBusiness));
  }, [settingsQuery.data?.settings]);

  const saveMutation = useMutation({
    mutationFn: () =>
      requestJson<{ settings: VoiceSettingsDto }>(
        `/api/orders/settings?businessId=${encodeURIComponent(businessId!)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enabled,
            storeNameArabic: storeNameArabic || null,
            dograhAgentUuid: dograhAgentUuid || null,
            defaultDeliveryFeeTnd: Number(defaultDeliveryFeeTnd) || 0,
            maxAttempts: Number(maxAttempts) || 3,
            retryDelayMinutes: Number(retryDelayMinutes) || 60,
            concurrencyPerBusiness: Number(concurrencyPerBusiness) || 5,
          }),
        },
      ),
    onSuccess: () => {
      setFeedback(pick("COD voice settings saved.", "Paramètres vocaux COD enregistrés."));
      void queryClient.invalidateQueries({ queryKey: ["orders", "settings"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Save failed.", "Échec de l'enregistrement.")),
  });

  const stats = analyticsQuery.data?.analytics;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={pick("COD Settings & Analytics", "Paramètres COD & Statistiques")}
        description={pick(
          "Configure your Tunisian Derja voice confirmation rules and monitor confirmation ROI.",
          "Configurez vos règles d'appel vocal en Derja tunisienne et suivez votre taux de confirmation.",
        )}
        actions={
          <div className="flex items-center gap-1.5">
            {[7, 30, 90].map((d) => (
              <Button key={d} variant={days === d ? "default" : "outline"} size="sm" onClick={() => setDays(d)}>
                {d}d
              </Button>
            ))}
          </div>
        }
      />

      {/* Analytics KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border p-4">
          <div className="text-xs text-muted-foreground">{pick("Orders Processed", "Commandes traitées")}</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{stats?.totalOrders ?? 0}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {stats?.confirmedOrders ?? 0} {pick("confirmed", "confirmées")} · {stats?.needsReviewOrders ?? 0} {pick("review", "à vérifier")}
          </div>
        </div>

        <div className="rounded-xl border p-4">
          <div className="text-xs text-muted-foreground">{pick("Confirmation Rate", "Taux de confirmation")}</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-600 tabular-nums">{stats?.confirmationRatePct ?? 0}%</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {pick("Cancellation", "Annulation")}: {stats?.cancellationRatePct ?? 0}%
          </div>
        </div>

        <div className="rounded-xl border p-4">
          <div className="text-xs text-muted-foreground">{pick("Answer Rate", "Taux de réponse")}</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{stats?.answerRatePct ?? 0}%</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {stats?.answeredCallAttempts ?? 0} / {stats?.totalCallAttempts ?? 0} {pick("calls", "appels")}
          </div>
        </div>

        <div className="rounded-xl border p-4">
          <div className="text-xs text-muted-foreground">{pick("Confirmed COD Volume", "Volume COD confirmé")}</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{formatTnd(stats?.confirmedCodTotalTnd ?? 0)}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {pick("Shipped", "Expédiées")}: {stats?.confirmedToShippedRatePct ?? 0}%
          </div>
        </div>
      </div>

      {/* Voice Settings Form */}
      <div className="flex flex-col gap-5 rounded-xl border p-5">
        <div className="flex items-center justify-between gap-4 border-b pb-4">
          <div>
            <h2 className="font-semibold">{pick("Automated AI Calling Rules", "Règles d'appel IA automatique")}</h2>
            <p className="text-xs text-muted-foreground">
              {pick(
                "Default Tunisia calling window: Mon–Sat 09:00–20:00 (Africa/Tunis).",
                "Plage d'appel Tunisie par défaut : Lun–Sam 09:00–20:00 (Africa/Tunis).",
              )}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="size-4 rounded border-input"
            />
            {pick("Calling Enabled", "Appels activés")}
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium">{pick("Store Name (Arabic / Derja)", "Nom de la boutique (Arabe)")}</label>
            <Input
              dir="rtl"
              value={storeNameArabic}
              onChange={(e) => setStoreNameArabic(e.target.value)}
              placeholder="متجر الأمانة"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium">{pick("Default Delivery Fee (TND)", "Frais de livraison par défaut (TND)")}</label>
            <Input
              type="number"
              min="0"
              step="0.5"
              value={defaultDeliveryFeeTnd}
              onChange={(e) => setDefaultDeliveryFeeTnd(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium">{pick("Dograh Agent Trigger", "Identifiant Agent Dograh")}</label>
            <Input value={dograhAgentUuid} onChange={(e) => setDograhAgentUuid(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium">{pick("Max Retry Attempts", "Nombre max de tentatives")}</label>
            <Input type="number" min="1" max="10" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium">{pick("Retry Delay (Minutes)", "Délai entre tentatives (min)")}</label>
            <Input type="number" min="5" max="1440" value={retryDelayMinutes} onChange={(e) => setRetryDelayMinutes(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium">{pick("Max Concurrent Calls", "Appels simultanés max")}</label>
            <Input type="number" min="1" max="50" value={concurrencyPerBusiness} onChange={(e) => setConcurrencyPerBusiness(e.target.value)} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button disabled={!businessId || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            <Save className="mr-1.5 size-4" />
            {saveMutation.isPending ? pick("Saving...", "Enregistrement...") : pick("Save Settings", "Enregistrer")}
          </Button>
          {feedback ? <span className="text-sm text-muted-foreground">{feedback}</span> : null}
        </div>
      </div>
    </div>
  );
}
