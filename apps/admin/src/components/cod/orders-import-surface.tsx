"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileSpreadsheet, PlusCircle, Upload, AlertTriangle } from "lucide-react";

import { normalizeTunisianPhone, parseCodOrdersCsv } from "@lobbystack/shared";
import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCard, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useActiveBusiness } from "@/hooks/use-active-business";
import { requestJson } from "@/lib/request-json";
import { formatTnd, useCodLocale } from "./cod-shared";

export function OrdersImportSurface() {
  const { pick } = useCodLocale();
  const { business } = useActiveBusiness();
  const businessId = business?.businessId;
  const queryClient = useQueryClient();

  // Single order form state
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [productDetails, setProductDetails] = useState("");
  const [unitPriceTnd, setUnitPriceTnd] = useState("");
  const [deliveryFeeTnd, setDeliveryFeeTnd] = useState("7");
  const [quantity, setQuantity] = useState("1");
  const [autoQueueSingle, setAutoQueueSingle] = useState(true);
  const [singleMsg, setSingleMsg] = useState<string | null>(null);

  // CSV upload state
  const [csvFileName, setCsvFileName] = useState("");
  const [csvText, setCsvText] = useState("");
  const [autoQueueCsv, setAutoQueueCsv] = useState(true);
  const [csvResult, setCsvResult] = useState<{
    importId: string;
    totalRows: number;
    importedCount: number;
    errorCount: number;
  } | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);

  const phonePreview = useMemo(() => (phone.trim() ? normalizeTunisianPhone(phone) : null), [phone]);
  const csvPreview = useMemo(() => (csvText.trim() ? parseCodOrdersCsv(csvText, { defaultDeliveryFeeTnd: 7 }) : null), [csvText]);

  const createSingleMutation = useMutation({
    mutationFn: () => {
      const qty = Math.max(1, Number(quantity) || 1);
      const unit = Number(unitPriceTnd) || 0;
      const fee = Number(deliveryFeeTnd) || 0;
      const total = Math.round((unit * qty + fee) * 1000) / 1000;
      return requestJson<{ order: { id: string; externalRef: string; status: string }; queuedCall: boolean }>(
        `/api/orders?businessId=${encodeURIComponent(businessId!)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName,
            phone,
            addressLine: addressLine || null,
            city: city || null,
            productDetails: productDetails || null,
            quantity: qty,
            unitPriceTnd: unit > 0 ? unit : null,
            deliveryFeeTnd: fee >= 0 ? fee : null,
            totalAmountTnd: total,
            autoQueueCall: autoQueueSingle,
          }),
        },
      );
    },
    onSuccess: (res) => {
      setSingleMsg(
        res.queuedCall
          ? pick(`Order ${res.order.externalRef} created and AI call queued.`, `Commande ${res.order.externalRef} créée et appel IA mis en file.`)
          : pick(`Order ${res.order.externalRef} created (${res.order.status}).`, `Commande ${res.order.externalRef} créée (${res.order.status}).`),
      );
      setCustomerName("");
      setPhone("");
      setAddressLine("");
      setCity("");
      setProductDetails("");
      setUnitPriceTnd("");
      setQuantity("1");
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setSingleMsg(err instanceof Error ? err.message : pick("Failed to create order.", "Échec de création.")),
  });

  const importCsvMutation = useMutation({
    mutationFn: () =>
      requestJson<{ importId: string; totalRows: number; importedCount: number; errorCount: number }>(
        `/api/orders/import?businessId=${encodeURIComponent(businessId!)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: csvFileName || "orders.csv",
            csvText,
            autoQueueCalls: autoQueueCsv,
          }),
        },
      ),
    onSuccess: (res) => {
      setCsvResult(res);
      setCsvError(null);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => setCsvError(err instanceof Error ? err.message : pick("CSV import failed.", "Échec de l'import CSV.")),
  });

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setCsvFileName(file.name);
    setCsvResult(null);
    setCsvError(null);
    const text = await file.text();
    setCsvText(text);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={pick("Add Orders & CSV Import", "Ajouter des commandes & Import CSV")}
        description={pick(
          "Create a single COD order or upload a CSV spreadsheet with instant Tunisian (+216) phone validation.",
          "Créez une commande COD ou importez un fichier CSV avec validation instantanée des numéros tunisiens (+216).",
        )}
        actions={
          <Link href="/orders" className={buttonVariants({ variant: "outline", size: "sm" })}>
            {pick("View Orders", "Voir les commandes")}
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Single Order Form */}
        <div className="flex flex-col gap-4 rounded-xl border p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <PlusCircle className="size-4 text-primary" />
            <h2 className="font-semibold">{pick("New Single Order", "Nouvelle commande")}</h2>
          </div>

          <div className="grid gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium">{pick("Customer Name *", "Nom du client *")}</label>
              <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Amine Ben Ali" />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium">{pick("Tunisian Phone *", "Téléphone tunisien *")}</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="20 123 456 ou +21620123456" />
              {phonePreview ? (
                <span className={`text-xs ${phonePreview.ok ? "text-emerald-600" : "text-destructive"}`}>
                  {phonePreview.ok ? `✓ ${phonePreview.e164}` : `✗ ${phonePreview.message}`}
                </span>
              ) : null}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("City", "Ville")}</label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Tunis / Sousse / Sfax" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Product", "Produit")}</label>
                <Input value={productDetails} onChange={(e) => setProductDetails(e.target.value)} placeholder="Montre Sport" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium">{pick("Address", "Adresse")}</label>
              <Input value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="12 Rue de la Liberté" />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Unit Price (TND)", "Prix unit. (TND)")}</label>
                <Input type="number" min="0" step="0.5" value={unitPriceTnd} onChange={(e) => setUnitPriceTnd(e.target.value)} placeholder="89" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Qty", "Qté")}</label>
                <Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium">{pick("Delivery (TND)", "Livraison (TND)")}</label>
                <Input type="number" min="0" step="0.5" value={deliveryFeeTnd} onChange={(e) => setDeliveryFeeTnd(e.target.value)} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={autoQueueSingle}
                onChange={(e) => setAutoQueueSingle(e.target.checked)}
                className="rounded border-input"
              />
              {pick("Automatically queue AI confirmation call", "Lancer automatiquement l'appel de confirmation IA")}
            </label>

            <Button
              disabled={!businessId || !customerName.trim() || !phone.trim() || !unitPriceTnd || createSingleMutation.isPending}
              onClick={() => createSingleMutation.mutate()}
            >
              {createSingleMutation.isPending ? pick("Creating...", "Création...") : pick("Create Order", "Créer la commande")}
            </Button>

            {singleMsg ? <p className="text-xs text-muted-foreground">{singleMsg}</p> : null}
          </div>
        </div>

        {/* CSV Upload & Live Preview */}
        <div className="flex flex-col gap-4 rounded-xl border p-5 lg:col-span-7">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="size-4 text-primary" />
            <h2 className="font-semibold">{pick("Bulk CSV Import", "Import CSV en masse")}</h2>
          </div>

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileChange(e.dataTransfer.files?.[0] ?? null);
            }}
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/20 p-6 text-center transition-colors hover:border-primary/60"
          >
            <Upload className="size-6 text-muted-foreground" />
            <div className="text-sm font-medium">
              {csvFileName || pick("Drop a CSV file here or click to browse", "Glissez un fichier CSV ici ou cliquez pour choisir")}
            </div>
            <div className="text-xs text-muted-foreground">
              {pick(
                "Supports comma (,) or semicolon (;) columns: ref, name, phone, address, city, product, qty, unit_price, delivery_fee, total",
                "Accepte virgule (,) ou point-virgule (;) : ref, nom, telephone, adresse, ville, produit, qte, prix_unitaire, livraison, total",
              )}
            </div>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
            />
          </label>

          {csvPreview ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                    <CheckCircle2 className="size-3.5" />
                    {csvPreview.validCount} {pick("valid", "valides")}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-amber-600">
                    <AlertTriangle className="size-3.5" />
                    {csvPreview.invalidCount} {pick("invalid", "invalides")}
                  </span>
                </div>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={autoQueueCsv}
                    onChange={(e) => setAutoQueueCsv(e.target.checked)}
                    className="rounded border-input"
                  />
                  {pick("Auto-queue AI calls for valid rows", "Lancer les appels IA pour les lignes valides")}
                </label>
              </div>

              <TableCard>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>{pick("Customer", "Client")}</TableHead>
                      <TableHead>{pick("Phone", "Téléphone")}</TableHead>
                      <TableHead>{pick("Total", "Total")}</TableHead>
                      <TableHead>{pick("Check", "Validation")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {csvPreview.rows.slice(0, 15).map((row) => (
                      <TableRow key={row.rowNumber}>
                        <TableCell className="text-xs tabular-nums">{row.rowNumber}</TableCell>
                        <TableCell className="text-xs font-medium">{row.customerName || "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{row.normalizedPhone ?? row.rawPhone}</TableCell>
                        <TableCell className="text-xs tabular-nums">{formatTnd(row.totalAmountTnd)}</TableCell>
                        <TableCell className="text-xs">
                          {row.errors.length === 0 ? (
                            <span className="text-emerald-600">✓ OK</span>
                          ) : (
                            <span className="text-destructive">{row.errors.join("; ")}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableCard>

              {csvPreview.rows.length > 15 ? (
                <p className="text-xs text-muted-foreground">
                  {pick(`Showing first 15 of ${csvPreview.rows.length} rows.`, `Affichage des 15 premières lignes sur ${csvPreview.rows.length}.`)}
                </p>
              ) : null}

              <Button
                disabled={!businessId || csvPreview.validCount === 0 || importCsvMutation.isPending}
                onClick={() => importCsvMutation.mutate()}
              >
                {importCsvMutation.isPending
                  ? pick("Importing...", "Import en cours...")
                  : pick(`Import ${csvPreview.validCount} Valid Orders`, `Importer ${csvPreview.validCount} commandes valides`)}
              </Button>
            </div>
          ) : null}

          {csvResult ? (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50/60 p-3 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
              {pick(
                `Imported ${csvResult.importedCount} of ${csvResult.totalRows} rows (${csvResult.errorCount} skipped).`,
                `${csvResult.importedCount} lignes importées sur ${csvResult.totalRows} (${csvResult.errorCount} ignorées).`,
              )}
            </div>
          ) : null}
          {csvError ? <div className="text-sm text-destructive">{csvError}</div> : null}
        </div>
      </div>
    </div>
  );
}
