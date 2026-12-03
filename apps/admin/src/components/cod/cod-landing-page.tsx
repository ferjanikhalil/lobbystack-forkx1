"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Phone,
  PhoneOff,
  RotateCcw,
  Truck,
  AlertCircle,
} from "lucide-react";

type LandingLocale = "fr" | "en";
type CallPhase = "idle" | "active" | "confirmed" | "review";

function formatInt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const COPY: Record<
  LandingLocale,
  {
    nav: {
      how: string;
      roi: string;
      pricing: string;
      login: string;
      cta: string;
    };
    hero: {
      h1Start: string;
      h1Emphasis: string;
      h1End: string;
      sub: string;
      cta: string;
      note: string;
    };
    phone: {
      incoming: string;
      caller: string;
      orderLine: string;
      answer: string;
      tapHint: string;
      speaking: string;
      derjaLine: string;
      confirmBtn: string;
      changeBtn: string;
      hangup: string;
      confirmedTitle: string;
      confirmedSub: string;
      reviewTitle: string;
      reviewSub: string;
      replay: string;
    };
    steps: Array<{ num: string; title: string; line: string }>;
    roi: {
      title: string;
      ordersLabel: string;
      savedLabel: string;
      returnsLabel: string;
    };
    pricing: {
      title: string;
      cta: string;
      tiers: Array<{
        name: string;
        price: string;
        period: string;
        highlighted?: boolean;
        perks: string[];
      }>;
    };
    cta: {
      title: string;
      button: string;
    };
  }
> = {
  fr: {
    nav: {
      how: "Fonctionnement",
      roi: "ROI",
      pricing: "Tarifs",
      login: "Connexion",
      cta: "Essayer gratuit",
    },
    hero: {
      h1Start: "Confirmez vos commandes",
      h1Emphasis: "COD en Derja",
      h1End: "automatiquement.",
      sub: "Notre IA appelle chaque client tunisien en quelques secondes, confirme l'adresse et le montant en TND, puis expédie directement chez votre livreur.",
      cta: "Essayer gratuitement",
      note: "30 appels gratuits · Sans carte bancaire · Shopify, WooCommerce & CSV",
    },
    phone: {
      incoming: "Appel IA entrant · +216",
      caller: "Votre Boutique (IA Derja)",
      orderLine: "#CMD-1042 · Montre Sport · 96 TND",
      answer: "Tester l'appel maintenant",
      tapHint: "Cliquez pour entendre la vraie voix tunisienne",
      speaking: "Appel en cours · Derja tunisienne",
      derjaLine: "عسلامة سي أمين، نكلمك من متجر الأمانة بخصوص الكوموند متاعك بـ 96 دينار بالتوصيل. نأكدولك العنوان في تونس؟",
      confirmBtn: "Confirmer",
      changeBtn: "Modifier",
      hangup: "Raccrocher",
      confirmedTitle: "Commande confirmée",
      confirmedSub: "Colis créé automatiquement · First Delivery #FD-998877",
      reviewTitle: "Envoyée en révision",
      reviewSub: "Audio + modification prêts dans votre file « À vérifier »",
      replay: "Rejouer la démo",
    },
    steps: [
      { num: "01", title: "Commande reçue", line: "Shopify, WooCommerce ou import CSV. Numéros +216 validés." },
      { num: "02", title: "Appel IA en Derja", line: "Confirmation adresse & total TND. Rappels auto si occupé." },
      { num: "03", title: "Expédition auto", line: "First Delivery, Aramex, Webhook ou export CSV en 1 clic." },
    ],
    roi: {
      title: "Combien économisez-vous en retours évités ?",
      ordersLabel: "Commandes COD / mois",
      savedLabel: "Économie estimée / mois",
      returnsLabel: "retours évités / mois",
    },
    pricing: {
      title: "Tarifs simples en TND.",
      cta: "Commencer",
      tiers: [
        {
          name: "Pilote",
          price: "0 TND",
          period: "/ mois",
          perks: ["30 appels IA / mois", "CSV + validation +216", "Export confirmées"],
        },
        {
          name: "Croissance",
          price: "149 TND",
          period: "/ mois",
          highlighted: true,
          perks: ["500 appels IA / mois", "Shopify & WooCommerce", "First Delivery & Aramex"],
        },
        {
          name: "Scale",
          price: "399 TND",
          period: "/ mois",
          perks: ["2 000 appels IA / mois", "API REST v1 + équipe", "Expédition automatique"],
        },
      ],
    },
    cta: {
      title: "Prêt à réduire vos retours COD ?",
      button: "Créer mon compte gratuit",
    },
  },
  en: {
    nav: {
      how: "How it works",
      roi: "ROI",
      pricing: "Pricing",
      login: "Log in",
      cta: "Try free",
    },
    hero: {
      h1Start: "Confirm every",
      h1Emphasis: "COD order",
      h1End: "in Tunisian Derja.",
      sub: "Our AI calls your customer seconds after checkout, confirms their address and TND total in natural Derja, and books your courier automatically.",
      cta: "Try for free",
      note: "30 free calls · No credit card · Shopify, WooCommerce & CSV",
    },
    phone: {
      incoming: "Incoming AI Call · +216",
      caller: "Your Store (Derja AI)",
      orderLine: "#CMD-1042 · Sport Watch · 96 TND",
      answer: "Test live AI call",
      tapHint: "Click to hear our real Tunisian Derja voice",
      speaking: "On call · Tunisian Derja",
      derjaLine: "عسلامة سي أمين، نكلمك من متجر الأمانة بخصوص الكوموند متاعك بـ 96 دينار بالتوصيل. نأكدولك العنوان في تونس؟",
      confirmBtn: "Confirm",
      changeBtn: "Modify",
      hangup: "Hang up",
      confirmedTitle: "Order Confirmed",
      confirmedSub: "Auto-booked with First Delivery · #FD-998877",
      reviewTitle: "Routed to Review",
      reviewSub: "Audio + requested change saved in Needs Review",
      replay: "Replay demo",
    },
    steps: [
      { num: "01", title: "Order arrives", line: "Shopify, WooCommerce, or CSV. +216 numbers auto-checked." },
      { num: "02", title: "AI calls in Derja", line: "Confirms address & TND total. Auto-retries on no answer." },
      { num: "03", title: "Courier ships", line: "First Delivery, Aramex, Webhook, or 1-click CSV export." },
    ],
    roi: {
      title: "How much do failed COD deliveries cost you?",
      ordersLabel: "Monthly COD orders",
      savedLabel: "Estimated savings / month",
      returnsLabel: "failed deliveries avoided / mo",
    },
    pricing: {
      title: "Simple pricing in TND.",
      cta: "Get started",
      tiers: [
        {
          name: "Pilot",
          price: "0 TND",
          period: "/ mo",
          perks: ["30 AI calls / month", "CSV + +216 phone guard", "Confirmed CSV export"],
        },
        {
          name: "Growth",
          price: "149 TND",
          period: "/ mo",
          highlighted: true,
          perks: ["500 AI calls / month", "Shopify & WooCommerce", "First Delivery & Aramex"],
        },
        {
          name: "Scale",
          price: "399 TND",
          period: "/ mo",
          perks: ["2 000 AI calls / month", "REST API v1 + team", "Auto-ship on confirm"],
        },
      ],
    },
    cta: {
      title: "Ready to cut your COD returns?",
      button: "Start free now",
    },
  },
};

export function CodLandingPage({ locale }: { locale: LandingLocale }) {
  const c = COPY[locale];
  const otherLocale: LandingLocale = locale === "fr" ? "en" : "fr";

  const [phase, setPhase] = useState<CallPhase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [monthlyOrders, setMonthlyOrders] = useState(600);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (phase !== "active") return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  const startDemoCall = async () => {
    setSeconds(0);
    setPhase("active");
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.currentTime = 0;
        await audio.play();
      } catch {
        // Ignore autoplay restrictions
      }
    }
  };

  const stopAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
  };

  const finishWith = (next: "confirmed" | "review" | "idle") => {
    stopAudio();
    setPhase(next);
  };

  const avoidedReturns = Math.round(monthlyOrders * 0.28 * 0.45);
  const savedMonthlyTnd = avoidedReturns * 8;
  const formattedTime = `00:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-white text-[#171717] antialiased selection:bg-[#171717] selection:text-white">
      <audio ref={audioRef} src="/audio/derja-cod-sample.wav" preload="none" />

      {/* Ultra-Clean Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={`/${locale}/landing`} className="flex shrink-0 items-center gap-2 text-[#171717]">
            <img src="/brand/logo-icon.svg" alt="" aria-hidden="true" className="size-6 shrink-0" />
            <span className="text-base font-semibold tracking-tight whitespace-nowrap">LobbyStack</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-neutral-600 md:flex">
            <a href="#how" className="hover:text-[#171717]">{c.nav.how}</a>
            <a href="#roi" className="hover:text-[#171717]">{c.nav.roi}</a>
            <a href="#pricing" className="hover:text-[#171717]">{c.nav.pricing}</a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/${otherLocale}/landing`}
              className="rounded-full border border-neutral-200 px-2.5 py-1 font-mono text-xs font-medium whitespace-nowrap text-neutral-600 uppercase hover:border-neutral-400 hover:text-[#171717]"
            >
              {otherLocale}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="hidden rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap text-neutral-700 hover:bg-neutral-100 sm:inline-flex"
            >
              {c.nav.login}
            </Link>
            <Link
              href={`/${locale}/signup`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-4 text-xs font-medium whitespace-nowrap text-white hover:bg-neutral-800 sm:text-sm"
            >
              <span>{c.nav.cta}</span>
              <ArrowRight className="size-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* HERO — Minimal copy on left, Interactive iPhone on right */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-12 lg:py-12">
          {/* Left: Instant 3-second pitch */}
          <div className="lg:col-span-6">
            <h1 className="text-4xl font-semibold tracking-tight text-[#171717] sm:text-5xl lg:text-[3.6rem] lg:leading-[1.06]">
              {c.hero.h1Start}{" "}
              <span className="underline decoration-2 underline-offset-4">{c.hero.h1Emphasis}</span>{" "}
              {c.hero.h1End}
            </h1>

            <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-neutral-600 sm:text-lg">
              {c.hero.sub}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={`/${locale}/signup`}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#171717] px-8 text-sm font-medium whitespace-nowrap text-white transition-all hover:bg-neutral-800"
              >
                <span>{c.hero.cta}</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>

            <p className="mt-4 text-xs text-neutral-500">{c.hero.note}</p>
          </div>

          {/* Right: Interactive iPhone Mockup */}
          <div className="flex justify-center lg:col-span-6 lg:justify-end">
            <div className="w-full max-w-[330px] rounded-[44px] border-[8px] border-[#171717] bg-[#0b0b0d] p-4 text-white shadow-2xl">
              {/* Dynamic Island */}
              <div className="mx-auto mb-5 h-5 w-24 rounded-full bg-black" />

              {phase === "idle" ? (
                <div className="flex min-h-[430px] flex-col items-center justify-between py-4 text-center">
                  <div>
                    <div className="font-mono text-[11px] text-emerald-400">{c.phone.incoming}</div>
                    <div className="mt-2 text-lg font-semibold">{c.phone.caller}</div>
                    <div className="mt-2 inline-block rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px] text-neutral-200">
                      {c.phone.orderLine}
                    </div>
                  </div>

                  {/* Pulsing Phone Orb */}
                  <div className="relative my-6 flex items-center justify-center">
                    <span className="absolute size-32 animate-ping rounded-full bg-emerald-500/20" />
                    <span className="absolute size-24 rounded-full bg-emerald-500/25" />
                    <button
                      type="button"
                      onClick={() => void startDemoCall()}
                      aria-label={c.phone.answer}
                      className="relative inline-flex size-20 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/40 transition-transform hover:scale-105 active:scale-95"
                    >
                      <Phone className="size-8" />
                    </button>
                  </div>

                  <div className="w-full">
                    <button
                      type="button"
                      onClick={() => void startDemoCall()}
                      className="w-full cursor-pointer rounded-full bg-white py-3 text-sm font-semibold text-[#171717] transition-colors hover:bg-neutral-200"
                    >
                      {c.phone.answer}
                    </button>
                    <p className="mt-2.5 text-[11px] text-neutral-400">{c.phone.tapHint}</p>
                  </div>
                </div>
              ) : phase === "active" ? (
                <div className="flex min-h-[430px] flex-col justify-between py-3">
                  <div className="text-center">
                    <div className="font-mono text-[11px] text-emerald-400">{c.phone.speaking}</div>
                    <div className="mt-1 text-base font-semibold">{c.phone.caller}</div>
                    <div className="mt-0.5 font-mono text-xs text-neutral-400">{formattedTime}</div>
                  </div>

                  {/* Live Waveform + Arabic Derja Subtitle */}
                  <div className="my-4 flex flex-col items-center gap-4">
                    <div className="flex h-10 items-center gap-1.5" aria-hidden="true">
                      {[16, 30, 22, 36, 18, 32, 24, 14].map((h, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${h}px` }}
                          className="w-1.5 animate-pulse rounded-full bg-emerald-400"
                        />
                      ))}
                    </div>
                    <div className="w-full rounded-2xl border border-white/10 bg-white/10 p-3.5 text-xs leading-relaxed text-white">
                      <p dir="rtl" className="text-right">
                        {c.phone.derjaLine}
                      </p>
                    </div>
                  </div>

                  {/* Instant Customer Action Buttons */}
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => finishWith("confirmed")}
                        className="cursor-pointer rounded-full bg-emerald-500 py-2.5 text-xs font-semibold text-white hover:bg-emerald-400"
                      >
                        ✓ {c.phone.confirmBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => finishWith("review")}
                        className="cursor-pointer rounded-full border border-white/20 bg-white/10 py-2.5 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        {c.phone.changeBtn}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => finishWith("idle")}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-rose-600 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      <PhoneOff className="size-3.5" />
                      <span>{c.phone.hangup}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-[430px] flex-col items-center justify-between py-6 text-center">
                  <div className="mt-8 flex flex-col items-center">
                    {phase === "confirmed" ? (
                      <div className="inline-flex size-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                        <CheckCircle2 className="size-9" />
                      </div>
                    ) : (
                      <div className="inline-flex size-16 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                        <AlertCircle className="size-9" />
                      </div>
                    )}
                    <h3 className="mt-4 text-lg font-semibold">
                      {phase === "confirmed" ? c.phone.confirmedTitle : c.phone.reviewTitle}
                    </h3>
                    <p className="mt-2 max-w-[24ch] text-xs leading-relaxed text-neutral-300">
                      {phase === "confirmed" ? c.phone.confirmedSub : c.phone.reviewSub}
                    </p>
                    {phase === "confirmed" ? (
                      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                        <Truck className="size-3.5" />
                        <span>96.000 TND · Tunis</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex w-full flex-col gap-2">
                    <Link
                      href={`/${locale}/signup`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white py-3 text-xs font-semibold text-[#171717] hover:bg-neutral-200"
                    >
                      <span>{c.hero.cta}</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => finishWith("idle")}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-xs text-neutral-400 hover:text-white"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>{c.phone.replay}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3-Step Visual Strip — understood in 3 seconds */}
        <section id="how" className="border-y border-neutral-200 bg-neutral-50/60 py-14">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
            {c.steps.map((s) => (
              <div key={s.num} className="flex items-start gap-4">
                <span className="font-mono text-sm font-semibold text-neutral-400">{s.num}</span>
                <div>
                  <h2 className="text-base font-semibold text-[#171717]">{s.title}</h2>
                  <p className="mt-1 text-sm text-neutral-600">{s.line}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal 1-Slider ROI Calculator */}
        <section id="roi" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-10">
            <h2 className="text-center text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              {c.roi.title}
            </h2>

            <div className="mt-8 grid items-center gap-8 sm:grid-cols-2">
              <div>
                <div className="flex justify-between text-sm font-medium">
                  <span>{c.roi.ordersLabel}</span>
                  <span className="font-mono font-semibold tabular-nums">{formatInt(monthlyOrders)}</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={5000}
                  step={50}
                  value={monthlyOrders}
                  onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                  className="mt-3 w-full accent-[#171717]"
                />
                <div className="mt-2 flex justify-between font-mono text-[11px] text-neutral-400">
                  <span>100</span>
                  <span>2 500</span>
                  <span>5 000</span>
                </div>
              </div>

              <div className="rounded-2xl bg-neutral-50 p-6 text-center">
                <div className="text-xs font-medium text-neutral-500">{c.roi.savedLabel}</div>
                <div className="mt-1 font-mono text-4xl font-bold text-emerald-700 tabular-nums">
                  {formatInt(savedMonthlyTnd)} TND
                </div>
                <div className="mt-1 text-xs text-neutral-500">
                  ~{formatInt(avoidedReturns)} {c.roi.returnsLabel}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Simple 3-Tier Pricing */}
        <section id="pricing" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-[#171717]">{c.pricing.title}</h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {c.pricing.tiers.map((tier) => (
              <div
                key={tier.name}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  tier.highlighted
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-neutral-200 bg-white text-[#171717]"
                }`}
              >
                <div>
                  <div className="text-sm font-medium opacity-80">{tier.name}</div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold">{tier.price}</span>
                    <span className="text-xs opacity-60">{tier.period}</span>
                  </div>
                  <ul className="mt-6 flex flex-col gap-2.5 text-sm">
                    {tier.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2">
                        <Check className={`size-4 shrink-0 ${tier.highlighted ? "text-emerald-400" : "text-emerald-600"}`} />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/${locale}/signup`}
                  className={`mt-8 inline-flex h-10 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                    tier.highlighted
                      ? "bg-white text-[#171717] hover:bg-neutral-200"
                      : "border border-neutral-300 text-[#171717] hover:bg-neutral-50"
                  }`}
                >
                  {c.pricing.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal Dark CTA */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[#171717] px-8 py-12 text-center text-white sm:flex-row sm:text-left">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{c.cta.title}</h2>
            <Link
              href={`/${locale}/signup`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold whitespace-nowrap text-[#171717] hover:bg-neutral-200"
            >
              <span>{c.cta.button}</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-neutral-200 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-neutral-500 sm:px-6">
          <div className="flex items-center gap-2 text-[#171717]">
            <img src="/brand/logo-icon.svg" alt="" aria-hidden="true" className="size-5 shrink-0" />
            <span className="font-semibold">LobbyStack COD</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href={`/${otherLocale}/landing`} className="hover:text-[#171717]">
              {otherLocale === "fr" ? "Français" : "English"}
            </Link>
            <Link href={`/${locale}/login`} className="hover:text-[#171717]">{c.nav.login}</Link>
            <Link href={`/${locale}/signup`} className="hover:text-[#171717]">{c.nav.cta}</Link>
            <span>© 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
