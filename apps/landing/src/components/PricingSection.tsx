import { Button, buttonVariants } from "@/components/ui/button"
import { appSignupUrl } from "@/lib/app-links"
import type { Locale } from "@/i18n"
import { cn } from "@/lib/utils"
import type { ComparisonGroup, ComparisonValue } from "@lobbystack/shared/plan-comparison"
import { Check, Minus, ArrowRight } from "lucide-react"
import { Fragment, useLayoutEffect, useRef, useState } from "react"

/* ─────────────────────────── Data ─────────────────────────── */

type Tier = {
  name: string
  price: {
    monthly: string
    annual: string
  }
  period: string
  description: {
    monthly: string
    annual: string
  }
  cta: {
    monthly: string
    annual: string
  }
  ctaHref?: string
  // Carried to signup, so the dashboard offers this plan first.
  plan?: "starter" | "pro"
  ctaVariant: "default" | "outline"
  highlight: boolean
  highlights: Array<
    | string
    | {
        label: string
        sublabel: string
      }
  >
}

type BillingInterval = "monthly" | "annual"

const enterpriseContactHref =
  "mailto:support@lobbystack.com?subject=LobbyStack%20COD%20enterprise%20inquiry"

function tiersFor(locale: Locale): Tier[] {
  if (locale === "fr") {
    return [
      {
        name: "Essai Gratuit",
        price: { monthly: "0 DT", annual: "0 DT" },
        period: "",
        description: {
          monthly: "Testez l'agent vocal IA en derja pendant 14 jours",
          annual: "Testez l'agent vocal IA en derja pendant 14 jours",
        },
        cta: { monthly: "Tester gratuitement", annual: "Tester gratuitement" },
        ctaVariant: "outline",
        highlight: false,
        highlights: [
          "20 confirmations gratuites incluses",
          "0 DT pour les appels annulés ou sans réponse",
          "Appels instantanés 24/7 en derja tunisienne",
          "Support communautaire",
        ],
      },
      {
        name: "Pack Start",
        price: { monthly: "149 DT", annual: "119 DT" },
        period: "/mois",
        description: {
          monthly: "Idéal pour les boutiques e-commerce COD (moins de 50 % du coût d'une agence)",
          annual: "Par mois, facturé annuellement (économisez 20 %)",
        },
        cta: { monthly: "Choisir Pack Start", annual: "Choisir Pack Start" },
        plan: "starter",
        ctaVariant: "default",
        highlight: true,
        highlights: [
          { label: "200 commandes confirmées incluses", sublabel: "Puis 0,550 DT / commande confirmée" },
          "0 DT pour les commandes annulées ou sans réponse",
          "Appels sortants instantanés 24/7 (nuits & week-ends)",
          "Sync Shopify, WooCommerce & Google Sheets",
        ],
      },
      {
        name: "À la Commande",
        price: { monthly: "0,750 DT", annual: "0,750 DT" },
        period: "/confirmée",
        description: {
          monthly: "0 DT d'abonnement fixe — payez uniquement par commande confirmée",
          annual: "0 DT d'abonnement fixe — payez uniquement par commande confirmée",
        },
        cta: { monthly: "Démarrer sans abonnement", annual: "Démarrer sans abonnement" },
        plan: "pro",
        ctaVariant: "outline",
        highlight: false,
        highlights: [
          { label: "0 DT d'abonnement mensuel", sublabel: "Facturation uniquement sur confirmation" },
          "0 DT pour les appels sans réponse ou annulés",
          "Numéro tunisien +216 dédié",
          "Support prioritaire",
        ],
      },
      {
        name: "Enterprise",
        price: { monthly: "Sur mesure", annual: "Sur mesure" },
        period: "",
        description: {
          monthly: "Pour les gros volumes (1 500+ commandes / mois)",
          annual: "Pour les gros volumes (1 500+ commandes / mois)",
        },
        cta: { monthly: "Nous contacter", annual: "Nous contacter" },
        ctaHref: enterpriseContactHref,
        ctaVariant: "outline",
        highlight: false,
        highlights: [
          { label: "À partir de 0,500 DT / confirmée", sublabel: "Tarifs dégressifs selon le volume" },
          "Plusieurs lignes +216 dédiées",
          "Webhooks & intégrations CRM sur mesure",
          "Accompagnement dédié à l’implémentation",
        ],
      },
    ]
  }

  return [
    {
      name: "Free Trial",
      price: { monthly: "0 DT", annual: "0 DT" },
      period: "",
      description: {
        monthly: "Test our Tunisian Derja AI confirmation agent for 14 days",
        annual: "Test our Tunisian Derja AI confirmation agent for 14 days",
      },
      cta: { monthly: "Start free", annual: "Start free" },
      ctaVariant: "outline",
      highlight: false,
      highlights: [
        "20 free confirmed orders included",
        "0 DT for cancelled or unanswered calls",
        "24/7 instant calling in Tunisian Derja",
        "Community support",
      ],
    },
    {
      name: "Pack Start",
      price: { monthly: "149 DT", annual: "119 DT" },
      period: "/mo",
      description: {
        monthly: "Best for Tunisian COD stores (over 50% cheaper than human agencies)",
        annual: "Per month, billed annually (save 20%)",
      },
      cta: { monthly: "Get Pack Start", annual: "Get Pack Start" },
      plan: "starter",
      ctaVariant: "default",
      highlight: true,
      highlights: [
        { label: "200 confirmed orders included", sublabel: "Then 0.550 DT per extra confirmed order" },
        "0 DT for cancelled or unanswered calls",
        "24/7 instant outbound calling (nights & weekends)",
        "Shopify, WooCommerce & Google Sheets sync",
      ],
    },
    {
      name: "Pay-Per-Order",
      price: { monthly: "0.750 DT", annual: "0.750 DT" },
      period: "/confirmed",
      description: {
        monthly: "0 DT monthly fee — pay only when an order is confirmed",
        annual: "0 DT monthly fee — pay only when an order is confirmed",
      },
      cta: { monthly: "Start Pay-Per-Order", annual: "Start Pay-Per-Order" },
      plan: "pro",
      ctaVariant: "outline",
      highlight: false,
      highlights: [
        { label: "0 DT monthly subscription", sublabel: "Zero risk on slow months" },
        "0 DT for unanswered or cancelled calls",
        "Dedicated Tunisian +216 caller ID",
        "Priority support",
      ],
    },
    {
      name: "Enterprise",
      price: { monthly: "Custom", annual: "Custom" },
      period: "",
      description: {
        monthly: "For high-volume brands (1,500+ orders/month)",
        annual: "For high-volume brands (1,500+ orders/month)",
      },
      cta: { monthly: "Contact us", annual: "Contact us" },
      ctaHref: enterpriseContactHref,
      ctaVariant: "outline",
      highlight: false,
      highlights: [
        { label: "Starting from 0.500 DT / order", sublabel: "Volume discounts available" },
        "Multiple dedicated +216 lines",
        "Custom CRM & webhook integrations",
        "Dedicated implementation support",
      ],
    },
  ]
}

/* ─── Comparison table data ─── */

function comparisonGroupsFor(locale: Locale): ComparisonGroup[] {
  if (locale === "fr") {
    return [
      {
        category: "Tarification & Volumes COD",
        rows: [
          { feature: "Abonnement mensuel", free: "0 DT", starter: "149 DT/mois", pro: "0 DT/mois", enterprise: "Sur mesure" },
          { feature: "Commandes confirmées incluses", free: "20 incluses", starter: { included: "200 incluses", then: "puis 0,550 DT/cmd" }, pro: "Facturé à l'acte", enterprise: "Dès 0,500 DT/cmd" },
          { feature: "Appels annulés ou sans réponse", free: "0 DT", starter: "0 DT", pro: "0 DT", enterprise: "0 DT" },
          { feature: "Numéro tunisien (+216)", free: "Essai 14 jours", starter: "1 dédié", pro: "1 dédié", enterprise: "Plusieurs" },
        ],
      },
      {
        category: "Confirmation IA & Horaires",
        rows: [
          { feature: "Appels instantanés 24/7 (nuits & week-ends)", free: true, starter: true, pro: true, enterprise: true },
          { feature: "Derja tunisienne & français naturels", free: true, starter: true, pro: true, enterprise: true },
          { feature: "Vérification adresse, gouvernorat & prix total", free: true, starter: true, pro: true, enterprise: true },
          { feature: "Relances automatiques en cas d'absence", free: true, starter: true, pro: true, enterprise: true },
          { feature: "Appels simultanés illimités", free: true, starter: true, pro: true, enterprise: true },
        ],
      },
      {
        category: "Intégrations & Suivi",
        rows: [
          { feature: "Enregistrements & transcriptions d'appels", free: true, starter: true, pro: true, enterprise: true },
          { feature: "Sync Google Sheets / Shopify / WooCommerce", free: true, starter: true, pro: true, enterprise: true },
          { feature: "Webhooks & CRM sur mesure", free: false, starter: true, pro: true, enterprise: true },
          { feature: "Support", free: "Communauté", starter: "Courriel", pro: "Prioritaire", enterprise: "Dédié" },
        ],
      },
    ]
  }

  return [
    {
      category: "COD Pricing & Allowances",
      rows: [
        { feature: "Monthly base fee", free: "0 DT", starter: "149 DT/mo", pro: "0 DT/mo", enterprise: "Custom" },
        { feature: "Confirmed orders included", free: "20 included", starter: { included: "200 included", then: "then 0.550 DT/order" }, pro: "0.750 DT/order", enterprise: "From 0.500 DT/order" },
        { feature: "Cancelled or unanswered calls", free: "0 DT", starter: "0 DT", pro: "0 DT", enterprise: "0 DT" },
        { feature: "Tunisian (+216) caller ID", free: "14-day trial", starter: "1 dedicated", pro: "1 dedicated", enterprise: "Multiple" },
      ],
    },
    {
      category: "AI Confirmation & Availability",
      rows: [
        { feature: "24/7 instant calling (nights & weekends)", free: true, starter: true, pro: true, enterprise: true },
        { feature: "Natural Tunisian Derja & French", free: true, starter: true, pro: true, enterprise: true },
        { feature: "Address, governorate & total price check", free: true, starter: true, pro: true, enterprise: true },
        { feature: "Automatic retry on no-answer", free: true, starter: true, pro: true, enterprise: true },
        { feature: "Parallel simultaneous calls", free: true, starter: true, pro: true, enterprise: true },
      ],
    },
    {
      category: "Integrations & Dashboard",
      rows: [
        { feature: "Call recordings & transcripts", free: true, starter: true, pro: true, enterprise: true },
        { feature: "Google Sheets / Shopify / WooCommerce sync", free: true, starter: true, pro: true, enterprise: true },
        { feature: "Custom webhooks & CRM export", free: false, starter: true, pro: true, enterprise: true },
        { feature: "Support", free: "Community", starter: "Email", pro: "Priority", enterprise: "Dedicated" },
      ],
    },
  ]
}

/* ─────────────────────────── Components ─────────────────────────── */

function ComparisonCell({
  includedLabel,
  notIncludedLabel,
  value,
}: {
  includedLabel: string
  notIncludedLabel: string
  value: ComparisonValue
}) {
  if (typeof value === "boolean") {
    return value ? (
      <span className="inline-flex items-center justify-center">
        <Check
          className="mx-auto size-4 text-foreground/60"
          aria-hidden="true"
        />
        <span className="sr-only">{includedLabel}</span>
      </span>
    ) : (
      <span className="inline-flex items-center justify-center">
        <Minus
          className="mx-auto size-4 text-muted-foreground/30"
          aria-hidden="true"
        />
        <span className="sr-only">{notIncludedLabel}</span>
      </span>
    )
  }

  if (typeof value === "string") {
    return (
      <span
        className={
          value === "-" ? "text-muted-foreground/40" : "text-muted-foreground"
        }
      >
        {value}
      </span>
    )
  }

  return (
    <span className="inline-flex flex-col gap-0.5 leading-tight">
      <span className="font-medium text-foreground">{value.included}</span>
      {value.then && (
        <span className="text-xs text-muted-foreground">{value.then}</span>
      )}
    </span>
  )
}

type PricingSectionProps = {
  locale?: Locale
}

const pricingSectionCopy = {
  en: {
    heading: "Simple pricing for Tunisian COD confirmation",
    intro:
      "Start with 20 free confirmations, then choose Pack Start (149 DT/mo) or Pay-Per-Order (0.750 DT/confirmed). Pay 0 DT for cancelled or unanswered calls.",
    monthly: "Monthly",
    annual: "Annual",
    save: "Save 20%",
    compareHeading: "Compare plans in detail",
    compareIntro:
      "Over 50% cheaper than traditional confirmation agencies, with instant 24/7 calling in Tunisian Derja and zero line fees.",
    billingLabel: "Billing interval",
    tableLabel: "Plan comparison table",
    caption:
      "Feature comparison across Free Trial, Pack Start, Pay-Per-Order, and Enterprise plans.",
    feature: "Feature",
    included: "Included",
    notIncluded: "Not included",
  },
  fr: {
    heading: "Des tarifs simples pour la confirmation COD en Tunisie",
    intro:
      "Commencez avec 20 confirmations gratuites, puis choisissez Pack Start (149 DT/mois) ou À la Commande (0,750 DT/confirmée). 0 DT pour les appels annulés ou sans réponse.",
    monthly: "Mensuel",
    annual: "Annuel",
    save: "Économisez 20 %",
    compareHeading: "Comparer les forfaits en détail",
    compareIntro:
      "Plus de 50 % moins cher que les agences traditionnelles, avec des appels instantanés 24/7 en derja tunisienne et sans frais de ligne.",
    billingLabel: "Intervalle de facturation",
    tableLabel: "Tableau de comparaison des forfaits",
    caption:
      "Comparaison des fonctionnalités entre Essai Gratuit, Pack Start, À la Commande et Enterprise.",
    feature: "Fonctionnalité",
    included: "Inclus",
    notIncluded: "Non inclus",
  },
  es: {
    heading: "Simple pricing for Tunisian COD confirmation",
    intro:
      "Start with 20 free confirmations, then choose Pack Start (149 DT/mo) or Pay-Per-Order (0.750 DT/confirmed). Pay 0 DT for cancelled or unanswered calls.",
    monthly: "Mensual",
    annual: "Anual",
    save: "Ahorre 20%",
    compareHeading: "Compare plans in detail",
    compareIntro:
      "Over 50% cheaper than traditional confirmation agencies, with instant 24/7 calling in Tunisian Derja and zero line fees.",
    billingLabel: "Periodo de facturación",
    tableLabel: "Tabla comparativa de planes",
    caption:
      "Feature comparison across Free Trial, Pack Start, Pay-Per-Order, and Enterprise plans.",
    feature: "Función",
    included: "Incluido",
    notIncluded: "No incluido",
  },
  sr: {
    heading: "Simple pricing for Tunisian COD confirmation",
    intro:
      "Start with 20 free confirmations, then choose Pack Start (149 DT/mo) or Pay-Per-Order (0.750 DT/confirmed). Pay 0 DT for cancelled or unanswered calls.",
    monthly: "Mesečno",
    annual: "Godišnje",
    save: "Uštedite 20%",
    compareHeading: "Compare plans in detail",
    compareIntro:
      "Over 50% cheaper than traditional confirmation agencies, with instant 24/7 calling in Tunisian Derja and zero line fees.",
    billingLabel: "Period naplate",
    tableLabel: "Tabela poređenja paketa",
    caption: "Feature comparison across Free Trial, Pack Start, Pay-Per-Order, and Enterprise plans.",
    feature: "Funkcija",
    included: "Uključeno",
    notIncluded: "Nije uključeno",
  },
} satisfies Record<Locale, Record<string, string>>

export function PricingSection({ locale = "en" }: PricingSectionProps) {
  const [billingInterval, setBillingInterval] =
    useState<BillingInterval>("annual")
  const tabRefs = useRef<Record<BillingInterval, HTMLButtonElement | null>>({
    monthly: null,
    annual: null,
  })
  // Measured position of the selected tab. Until hydration measures it, the
  // selected tab paints its own background so the server HTML still shows state.
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(
    null
  )

  useLayoutEffect(() => {
    const tab = tabRefs.current[billingInterval]
    if (!tab) return

    const measure = () =>
      setThumb({ x: tab.offsetLeft, width: tab.offsetWidth })
    measure()

    // Watch every tab: a late font swap can resize the one before this tab
    // and shift it without changing its own size.
    const observer = new ResizeObserver(measure)
    Object.values(tabRefs.current).forEach((node) => node && observer.observe(node))
    return () => observer.disconnect()
  }, [billingInterval])
  const copy = pricingSectionCopy[locale]
  const localizedTiers = tiersFor(locale)
  const localizedComparisonGroups = comparisonGroupsFor(locale)

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-4xl px-6 pt-16 pb-8 text-center md:pt-20 md:pb-10 lg:pb-12">
          <h1 className="animate-fade-up display-heading-compact stagger-1">
            {copy.heading}
          </h1>
          <p className="animate-fade-up body-copy mx-auto mt-5 max-w-[60ch] stagger-2 md:text-lg">
            {copy.intro}
          </p>
        </div>
      </section>

      {/* ── Tier cards ── */}
      <section className="mx-auto max-w-7xl px-6 pt-8 pb-8 md:pt-10 md:pb-10 lg:pt-12 lg:pb-12">
        <div className="animate-fade-up mb-8 flex justify-center stagger-3">
          <div
            aria-label={copy.billingLabel}
            className="relative inline-flex rounded-full border border-border bg-input/30 p-1"
            role="tablist"
          >
            {thumb && (
              <span
                aria-hidden="true"
                className="absolute top-1 bottom-1 left-0 rounded-full bg-background shadow-sm transition-[translate,width] duration-250 ease-(--ease-out) motion-reduce:transition-none"
                style={{ translate: `${thumb.x}px 0`, width: thumb.width }}
              />
            )}
            {(["monthly", "annual"] as const).map((interval) => (
              <Button
                aria-selected={billingInterval === interval}
                className={cn(
                  "relative h-9 rounded-full border-transparent bg-transparent px-4 hover:bg-transparent",
                  billingInterval === interval
                    ? cn(
                        "text-foreground",
                        !thumb && "bg-background shadow-sm hover:bg-background"
                      )
                    : "text-muted-foreground hover:text-foreground"
                )}
                key={interval}
                ref={(node) => {
                  tabRefs.current[interval] = node
                }}
                onClick={() => setBillingInterval(interval)}
                role="tab"
                size="sm"
                type="button"
                variant="outline"
              >
                {interval === "monthly" ? copy.monthly : copy.annual}
                {interval === "annual" ? (
                  <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    {copy.save}
                  </span>
                ) : null}
              </Button>
            ))}
          </div>
        </div>

        <div className="animate-fade-up grid gap-6 stagger-3 md:grid-cols-2 xl:grid-cols-4">
          {localizedTiers.map((tier) => (
            <div
              key={tier.name}
              className={`relative flex min-w-0 flex-col rounded-2xl border bg-background p-6 ${
                tier.highlight
                  ? "border-foreground/20 ring-1 ring-foreground/10"
                  : "border-border/60"
              }`}
            >
              {/* Tier header */}
              <div className="mb-6">
                <h2 className="font-heading text-lg font-medium tracking-[-0.03em]">
                  {tier.name}
                </h2>
                <div className="mt-3 flex items-baseline gap-1">
                  <span
                    key={tier.price[billingInterval]}
                    className="swap-in font-heading text-4xl font-medium tracking-[-0.05em] tabular-nums"
                  >
                    {tier.price[billingInterval]}
                  </span>
                  {tier.period && (
                    <span className="text-sm text-muted-foreground">
                      {tier.period}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {tier.description[billingInterval]}
                </p>
              </div>

              {/* Action */}
              <a
                href={tier.ctaHref ?? appSignupUrl(locale, tier.plan ? { plan: tier.plan } : undefined)}
                className={cn(
                  buttonVariants({ variant: tier.ctaVariant }),
                  "mb-6 h-11 w-full min-w-0 rounded-full px-4 text-[0.8125rem] sm:text-sm"
                )}
                data-ph-signup-cta={tier.ctaHref ? undefined : true}
                data-ph-capture-attribute-section="pricing_plan"
                data-ph-capture-attribute-action="pricing_cta"
                data-ph-capture-attribute-destination={
                  tier.ctaHref ?? appSignupUrl(locale, tier.plan ? { plan: tier.plan } : undefined)
                }
                data-ph-capture-attribute-plan={tier.name}
                data-ph-capture-attribute-billing-interval={billingInterval}
                data-ph-capture-attribute-label={tier.cta[billingInterval]}
              >
                <span className="min-w-0">{tier.cta[billingInterval]}</span>
                <ArrowRight className="size-4 shrink-0 transition-transform duration-200 ease-(--ease-out) group-hover/button:translate-x-0.5" />
              </a>

              {/* Key highlights only */}
              <div className="flex-1 border-t border-border/50 pt-5">
                <ul className="flex flex-col gap-2.5">
                  {tier.highlights.map((item) => {
                    const label = typeof item === "string" ? item : item.label
                    const sublabel =
                      typeof item === "string" ? null : item.sublabel
                    return (
                      <li
                        key={label}
                        className="flex items-start gap-2.5 text-sm"
                      >
                        <Check
                          className="mt-0.5 size-3.5 shrink-0 text-foreground/60"
                          aria-hidden="true"
                        />
                        <span>
                          {label}
                          {sublabel ? (
                            <span className="block text-muted-foreground">
                              {sublabel}
                            </span>
                          ) : null}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Feature comparison table ── */}
      <section className="bg-background" id="compare">
        <div className="mx-auto max-w-5xl px-6 pt-10 pb-12 md:pt-12 md:pb-14 lg:pt-14 lg:pb-16">
          <h2 className="mb-4 text-center font-heading text-2xl leading-tight font-medium tracking-[-0.04em] md:text-3xl">
            {copy.compareHeading}
          </h2>
          <p className="mx-auto mb-12 max-w-lg text-center text-sm leading-relaxed text-muted-foreground">
            {copy.compareIntro}
          </p>

          <div
            className="overflow-x-auto"
            role="region"
            aria-label={copy.tableLabel}
            tabIndex={0}
          >
            <table className="w-full min-w-[860px] text-sm">
              <caption className="sr-only">{copy.caption}</caption>
              {/* Sticky header */}
              <thead>
                <tr className="border-b border-border/60">
                  <th
                    scope="col"
                    className="py-4 pr-8 text-left text-xs font-medium text-muted-foreground"
                  >
                    {copy.feature}
                  </th>
                  <th
                    scope="col"
                    className="w-[150px] px-4 py-4 text-center font-heading text-base font-medium tracking-[-0.03em] text-foreground"
                  >
                    {localizedTiers[0]?.name}
                  </th>
                  <th
                    scope="col"
                    className="w-[150px] rounded-t-xl bg-muted/60 px-4 py-4 text-center font-heading text-base font-medium tracking-[-0.03em] text-foreground"
                  >
                    {localizedTiers[1]?.name}
                  </th>
                  <th
                    scope="col"
                    className="w-[150px] px-4 py-4 text-center font-heading text-base font-medium tracking-[-0.03em] text-foreground"
                  >
                    {localizedTiers[2]?.name}
                  </th>
                  <th
                    scope="col"
                    className="w-[150px] px-4 py-4 text-center font-heading text-base font-medium tracking-[-0.03em] text-foreground"
                  >
                    {localizedTiers[3]?.name}
                  </th>
                </tr>
              </thead>

              <tbody>
                {localizedComparisonGroups.map((group) => (
                  <Fragment key={group.category}>
                    {/* Category header row */}
                    <tr>
                      <td
                        colSpan={5}
                        className="pt-8 pb-3 text-xs font-medium tracking-wide text-muted-foreground"
                      >
                        {group.category}
                      </td>
                    </tr>

                    {/* Feature rows */}
                    {group.rows.map((row) => (
                      <tr
                        key={row.feature}
                        className="border-b border-border/40 last:border-0"
                      >
                        <th
                          scope="row"
                          className="py-3 pr-8 text-left font-medium text-foreground"
                        >
                          {row.feature}
                        </th>
                        {(
                          [
                            row.free,
                            row.starter ?? row.pro,
                            row.pro,
                            row.enterprise,
                          ] as ComparisonValue[]
                        ).map((value, i) => (
                          <td
                            key={i}
                            className={cn(
                              "px-4 py-3 text-center",
                              i === 1 && "bg-muted/60"
                            )}
                          >
                            <ComparisonCell
                              includedLabel={copy.included}
                              notIncludedLabel={copy.notIncluded}
                              value={value}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  )
}
