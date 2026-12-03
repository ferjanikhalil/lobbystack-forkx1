import type { Metadata } from "next";
import { CodLandingPage } from "@/components/cod/cod-landing-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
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
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const appLocale = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  return <CodLandingPage locale={appLocale} />;
}
