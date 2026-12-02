"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, Trash2, Truck } from "lucide-react";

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
  const [autoShipOnConfirm, setAutoShipOnConfirm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Courier connection form state
  const [courierCode, setCourierCode] = useState<"first_delivery" | "aramex" | "custom_webhook">("first_delivery");
  const [courierLabel, setCourierLabel] = useState("First Delivery Tunisia");
  const [courierApiKey, setCourierApiKey] = useState("");
  const [courierEndpointUrl, setCourierEndpointUrl] = useState("");
  const [aramexUsername, setAramexUsername] = useState("");
  const [aramexPassword, setAramexPassword] = useState("");
  const [aramexAccountNumber, setAramexAccountNumber] = useState("");
  const [aramexAccountPin, setAramexAccountPin] = useState("");
  const [courierMsg, setCourierMsg] = useState<string | null>(null);

  const couriersQuery = useQuery({
    queryKey: ["orders", "couriers", businessId],
    enabled: Boolean(businessId),
    queryFn: () =>
      requestJson<{
        connections: Array<{
          id: string;
          courierCode: string;
          label: string;
          isDefault: boolean;
          enabled: boolean;
          lastError: string | null;
        }>;
      }>(`/api/orders/couriers?businessId=${encodeURIComponent(businessId!)}`),
  });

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
    setAutoShipOnConfirm(Boolean(s.autoShipOnConfirm));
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
            autoShipOnConfirm,
          }),
        },
      ),
    onSuccess: () => {
      setFeedback(pick("COD voice settings saved.", "Paramètres vocaux COD enregistrés."));
      void queryClient.invalidateQueries({ queryKey: ["orders", "settings"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : pick("Save failed.", "Échec de l'enregistrement.")),
  });

  const addCourierMutation = useMutation({
    mutationFn: () => {
      const credentials =
        courierCode === "first_delivery"
          ? { apiKey: courierApiKey }
          : courierCode === "aramex"
            ? {
                username: aramexUsername,
                password: aramexPassword,
                accountNumber: aramexAccountNumber,
                accountPin: aramexAccountPin,
              }
            : { endpointUrl: courierEndpointUrl, authToken: courierApiKey || undefined };

      return requestJson<{ connection: { id: string } }>(`/api/orders/couriers?businessId=${encodeURIComponent(businessId!)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courierCode,
          label: courierLabel,
          credentials,
          isDefault: true,
          enabled: true,
        }),
      });
    },
    onSuccess: () => {
      setCourierMsg(pick("Courier connected and encrypted.", "Transporteur connecté et chiffré."));
      setCourierApiKey("");
      setAramexPassword("");
      void queryClient.invalidateQueries({ queryKey: ["orders", "couriers"] });
    },
    onError: (err) => setCourierMsg(err instanceof Error ? err.message : pick("Failed to connect courier.", "Échec de connexion.")),
  });

  const deleteCourierMutation = useMutation({
    mutationFn: (id: string) =>
      requestJson<{ deleted: boolean }>(
        `/api/orders/couriers?businessId=${encodeURIComponent(businessId!)}&id=${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["orders", "couriers"] });
    },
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={autoShipOnConfirm}
              onChange={(e) => setAutoShipOnConfirm(e.target.checked)}
              className="size-4 rounded border-input"
            />
            {pick("Automatically book courier shipment when an order is confirmed", "Créer automatiquement le colis chez le transporteur dès confirmation")}
          </label>
        </div>

        <div className="flex items-center gap-3">
          <Button disabled={!businessId || saveMutation.isPending} onClick={() => saveMutation.mutate()}>
            <Save className="mr-1.5 size-4" />
            {saveMutation.isPending ? pick("Saving...", "Enregistrement...") : pick("Save Settings", "Enregistrer")}
          </Button>
          {feedback ? <span className="text-sm text-muted-foreground">{feedback}</span> : null}
        </div>
      </div>

      {/* Tunisian Courier Connections */}
      <div className="flex flex-col gap-5 rounded-xl border p-5">
        <div className="flex items-center gap-2 border-b pb-3">
          <Truck className="size-4 text-primary" />
          <h2 className="font-semibold">{pick("Tunisian Courier Connections", "Transporteurs Tunisiens")}</h2>
        </div>

        {couriersQuery.data?.connections?.length ? (
          <div className="flex flex-col gap-2">
            {couriersQuery.data.connections.map((conn) => (
              <div key={conn.id} className="flex items-center justify-between rounded-lg border bg-muted/30 px-3.5 py-2.5 text-sm">
                <div>
                  <div className="font-medium">
                    {conn.label} <span className="ml-1.5 font-mono text-xs text-muted-foreground">({conn.courierCode})</span>
                    {conn.isDefault ? (
                      <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] text-emerald-800">
                        {pick("Default", "Par défaut")}
                      </span>
                    ) : null}
                  </div>
                  {conn.lastError ? <div className="text-xs text-destructive">{conn.lastError}</div> : null}
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteCourierMutation.mutate(conn.id)}>
                  <Trash2 className="size-4 text-muted-foreground hover:text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {pick(
              "No courier connected yet. Connect First Delivery Group, Aramex Tunisia, or a Custom Webhook (Droppex / Intigo / Jax via n8n/Make).",
              "Aucun transporteur connecté. Connectez First Delivery Group, Aramex Tunisie, ou un Webhook personnalisé (Droppex / Intigo / Jax).",
            )}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium">{pick("Courier Provider", "Transporteur")}</label>
            <select
              value={courierCode}
              onChange={(e) => {
                const v = e.target.value as "first_delivery" | "aramex" | "custom_webhook";
                setCourierCode(v);
                setCourierLabel(
                  v === "first_delivery" ? "First Delivery Tunisia" : v === "aramex" ? "Aramex Tunisia" : "Custom Courier Webhook",
                );
              }}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="first_delivery">First Delivery Group (Tunisia)</option>
              <option value="aramex">Aramex Tunisia (JSON API)</option>
              <option value="custom_webhook">Custom Webhook (Droppex / Intigo / Jax)</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium">{pick("Label", "Nom")}</label>
            <Input value={courierLabel} onChange={(e) => setCourierLabel(e.target.value)} />
          </div>

          {courierCode === "first_delivery" ? (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium">{pick("First Delivery Bearer API Key", "Clé API Bearer First Delivery")}</label>
              <Input type="password" value={courierApiKey} onChange={(e) => setCourierApiKey(e.target.value)} placeholder="Bearer token..." />
            </div>
          ) : courierCode === "custom_webhook" ? (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Webhook Endpoint URL", "URL Webhook")}</label>
                <Input value={courierEndpointUrl} onChange={(e) => setCourierEndpointUrl(e.target.value)} placeholder="https://..." />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Bearer Token (optional)", "Token Bearer (optionnel)")}</label>
                <Input type="password" value={courierApiKey} onChange={(e) => setCourierApiKey(e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Aramex Username</label>
                <Input value={aramexUsername} onChange={(e) => setAramexUsername(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Aramex Password</label>
                <Input type="password" value={aramexPassword} onChange={(e) => setAramexPassword(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Account Number</label>
                <Input value={aramexAccountNumber} onChange={(e) => setAramexAccountNumber(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">Account PIN</label>
                <Input type="password" value={aramexAccountPin} onChange={(e) => setAramexAccountPin(e.target.value)} />
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" disabled={!businessId || addCourierMutation.isPending} onClick={() => addCourierMutation.mutate()}>
            {addCourierMutation.isPending ? pick("Connecting...", "Connexion...") : pick("Connect Courier", "Connecter le transporteur")}
          </Button>
          {courierMsg ? <span className="text-xs text-muted-foreground">{courierMsg}</span> : null}
        </div>
      </div>

      {/* Store Webhook Endpoints */}
      {businessId ? (
        <div className="flex flex-col gap-2 rounded-xl border bg-muted/20 p-5 text-xs">
          <h3 className="text-sm font-semibold">{pick("Store Webhook Endpoints", "Webhooks Boutique (Shopify / WooCommerce)")}</h3>
          <div>
            <span className="font-medium">Shopify (`orders/create`): </span>
            <code className="rounded bg-muted px-1.5 py-0.5">/api/webhooks/shopify?businessId={businessId}</code>
          </div>
          <div>
            <span className="font-medium">WooCommerce (`order.created`): </span>
            <code className="rounded bg-muted px-1.5 py-0.5">/api/webhooks/woocommerce?businessId={businessId}</code>
          </div>
          <div>
            <span className="font-medium">REST API v1 (`orders:read`, `orders:write`): </span>
            <code className="rounded bg-muted px-1.5 py-0.5">/api/v1/orders</code>
          </div>
        </div>
      ) : null}
    </div>
  );
}
