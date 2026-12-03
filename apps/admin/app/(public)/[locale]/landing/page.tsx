import type { Metadata } from "next";
import { CodLandingPage } from "@/components/cod/cod-landing-page";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const { lang } = await searchParams;
  if (lang?.toLowerCase() === "tn") {
    return {
      title: "LobbyStack COD — تأكيد كوموندات الـ COD بالدارجة التونسية بالذكاء الاصطناعي",
      description:
        "أكّد كوموندات الكاش عند التسليم أوتوماتيك بالدارجة التونسية، نقّص الروتورات وابعث ديريكت مع First Delivery و Aramex.",
    };
  }
  const isFr = locale.toLowerCase().startsWith("fr");
  return isFr
    ? {
        title: "LobbyStack COD — Confirmation vocale IA en Derja pour l'e-commerce en Tunisie",
        description:
          "Confirmez automatiquement vos commandes Cash-on-Delivery en Derja tunisienne, réduisez vos retours (RTO) et expédiez avec First Delivery & Aramex.",
      }
    : {
        title: "LobbyStack COD — AI Tunisian Derja Voice Confirmation for E-Commerce",
        description:
          "Confirm Cash-on-Delivery orders automatically in natural Tunisian Derja, slash Return-to-Origin (RTO) losses, and ship with First Delivery & Aramex.",
      };
}

export default async function CodLandingRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { locale } = await params;
  const { lang } = await searchParams;
  const appLocale = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  const initialLang = lang?.toLowerCase() === "tn" ? "tn" : appLocale;
  return <CodLandingPage locale={appLocale} initialLang={initialLang} />;
}
