import type { Metadata } from "next";
import { CodLandingPage } from "@/components/cod/cod-landing-page";

export const metadata: Metadata = {
  title: "LobbyStack COD — Confirmation vocale IA en Derja pour l'e-commerce en Tunisie",
  description:
    "Confirmez automatiquement vos commandes Cash-on-Delivery en Derja tunisienne, réduisez vos retours (RTO) et expédiez avec First Delivery & Aramex.",
};

export default async function CodLandingRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolved = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  return <CodLandingPage locale={resolved} />;
}
