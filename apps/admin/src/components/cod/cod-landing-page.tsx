"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Headphones,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import { BrandMark } from "@/components/brand-mark";

type LandingLocale = "fr" | "en";

type DemoScenario = {
  id: string;
  tab: string;
  orderRef: string;
  customer: string;
  phone: string;
  product: string;
  totalTnd: string;
  badgeText: string;
  badgeClass: string;
  transcript: Array<{ speaker: "ai" | "customer"; text: string }>;
  extracted: {
    address: string;
    finalCod: string;
    nextAction: string;
  };
};

const COPY: Record<
  LandingLocale,
  {
    nav: {
      howItWorks: string;
      features: string;
      roi: string;
      faq: string;
      login: string;
      cta: string;
    };
    hero: {
      eyebrow: string;
      h1Start: string;
      h1Emphasis: string;
      h1End: string;
      body: string;
      primaryCta: string;
      secondaryCta: string;
      subnote: string;
      demoTitle: string;
      demoLive: string;
      extractedLabel: string;
      addressLabel: string;
      codLabel: string;
      actionLabel: string;
    };
    scenarios: DemoScenario[];
    integrationsBar: string;
    how: {
      eyebrow: string;
      title: string;
      subtitle: string;
      steps: Array<{ num: string; title: string; body: string }>;
    };
    features: {
      eyebrow: string;
      title: string;
      subtitle: string;
      items: Array<{ title: string; body: string }>;
    };
    roi: {
      eyebrow: string;
      title: string;
      subtitle: string;
      ordersLabel: string;
      returnRateLabel: string;
      shippingCostLabel: string;
      savedMonthLabel: string;
      savedYearLabel: string;
      returnsAvoidedLabel: string;
      disclaimer: string;
    };
    faq: {
      title: string;
      items: Array<{ q: string; a: string }>;
    };
    cta: {
      title: string;
      body: string;
      primary: string;
      secondary: string;
    };
    footer: {
      tagline: string;
      rights: string;
    };
  }
> = {
  fr: {
    nav: {
      howItWorks: "Comment ça marche",
      features: "Fonctionnalités",
      roi: "Calculateur ROI",
      faq: "FAQ",
      login: "Connexion",
      cta: "Essayer gratuitement",
    },
    hero: {
      eyebrow: "Confirmation COD IA pour l'e-commerce en Tunisie",
      h1Start: "Confirmez vos commandes",
      h1Emphasis: "COD en Derja",
      h1End: "avant d'expédier.",
      body: "Notre agent vocal IA appelle chaque client en Derja tunisienne naturelle dès qu'une commande arrive, vérifie l'adresse et le total en TND, bloque les faux numéros et envoie les commandes confirmées directement à votre transporteur.",
      primaryCta: "Créer mon compte",
      secondaryCta: "Se connecter",
      subnote: "Compatible Shopify, WooCommerce, CSV Instagram/Facebook · First Delivery & Aramex prêts.",
      demoTitle: "Aperçu d'un appel IA en Derja",
      demoLive: "Workflow #2 · Tunisie (+216)",
      extractedLabel: "Résultat synchronisé automatiquement dans votre tableau de bord",
      addressLabel: "Adresse confirmée",
      codLabel: "Montant COD final",
      actionLabel: "Action automatique",
    },
    scenarios: [
      {
        id: "confirmed",
        tab: "Confirmée (96 TND)",
        orderRef: "#CMD-1042",
        customer: "Amine Ben Ali",
        phone: "+216 20 123 456",
        product: "Montre Sport",
        totalTnd: "96 TND",
        badgeText: "Confirmée",
        badgeClass: "bg-emerald-100 text-emerald-800",
        transcript: [
          {
            speaker: "ai",
            text: "عسلامة سي أمين، نكلمك من متجر الأمانة بخصوص الكوموند متاعك Montre Sport، المجموع ستة وتسعين دينار بالتوصيل. نأكدولك العنوان 12 شارع الحرية تونس؟",
          },
          {
            speaker: "customer",
            text: "أيه صحيح، العنوان هذاكا بالضبط، ابعثولي غدوة.",
          },
          {
            speaker: "ai",
            text: "يعطيك الصحة سي أمين، الكوموند تأكدت وتوصلك في 48 ساعة. نهارك زين!",
          },
        ],
        extracted: {
          address: "12 Rue de la Liberté, Tunis",
          finalCod: "96.000 TND",
          nextAction: "Colis créé automatiquement (First Delivery)",
        },
      },
      {
        id: "modified",
        tab: "Modifiée → À vérifier",
        orderRef: "#CMD-2088",
        customer: "Salma Gharbi",
        phone: "+216 55 987 654",
        product: "Sérum Vitamine C (x1 → x2)",
        totalTnd: "97 TND",
        badgeText: "À vérifier",
        badgeClass: "bg-amber-100 text-amber-900",
        transcript: [
          {
            speaker: "ai",
            text: "عسلامة مدام سلمى، نكلمك على الكوموند متاعك Sérum Vitamine C باثنين وخمسين دينار.",
          },
          {
            speaker: "customer",
            text: "بربي زيدني كعبة أخرى، نحب زوز كعبات، والتوصيل بعد الخمسة متاع العشية.",
          },
          {
            speaker: "ai",
            text: "واضح مدام سلمى، زوز كعبات يطلعو سبعة وتسعين دينار بالتوصيل. نعديها للفريق يأكدولك.",
          },
        ],
        extracted: {
          address: "Rue des Jasmins, Sousse (Après 17h)",
          finalCod: "97.000 TND (2 pièces)",
          nextAction: "Envoyée dans la file « À vérifier » avec audio",
        },
      },
      {
        id: "blocked",
        tab: "Faux numéro bloqué",
        orderRef: "#CMD-3019",
        customer: "Test Client",
        phone: "12345 (invalide)",
        product: "Casque Bluetooth",
        totalTnd: "127 TND",
        badgeText: "Numéro invalide",
        badgeClass: "bg-rose-100 text-rose-800",
        transcript: [
          {
            speaker: "ai",
            text: "Vérification automatique +216 : format tunisien invalide détecté avant la numérotation. Aucun crédit d'appel consommé.",
          },
        ],
        extracted: {
          address: "En attente de correction",
          finalCod: "0 TND gaspillé",
          nextAction: "Expédition bloquée — 7 TND de frais de retour économisés",
        },
      },
    ],
    integrationsBar: "Conçu pour l'écosystème e-commerce tunisien",
    how: {
      eyebrow: "Automatisation complète",
      title: "De la commande au bordereau d'expédition, sans appel manuel.",
      subtitle: "Tout fonctionne en arrière-plan dès qu'une commande COD entre dans votre boutique.",
      steps: [
        {
          num: "01",
          title: "Vos commandes entrent automatiquement",
          body: "Connectez Shopify, WooCommerce, notre API REST v1, ou glissez simplement un fichier CSV (même au format Excel français « ; ») pour vos ventes Instagram et Facebook.",
        },
        {
          num: "02",
          title: "L'agent IA appelle en Derja tunisienne",
          body: "Validation +216 instantanée, appel automatique dans vos horaires Tunisie (Lun–Sam 9h–20h), prononciation claire des prix en TND et rappels programmés si le client ne répond pas.",
        },
        {
          num: "03",
          title: "Confirmation & expédition en 1 clic",
          body: "Les commandes confirmées passent en vert en temps réel et peuvent être expédiées automatiquement via First Delivery, Aramex, Webhook personnalisé ou export CSV.",
        },
      ],
    },
    features: {
      eyebrow: "Tout ce qu'il faut pour réduire vos retours",
      title: "Construit spécialement pour le Cash-on-Delivery en Tunisie.",
      subtitle: "Pas un outil générique traduit — chaque détail est pensé pour vos commandes TND, vos horaires et vos livreurs.",
      items: [
        {
          title: "Derja tunisienne naturelle & dynamique",
          body: "84 clips studio combinés à notre moteur vocal tunisien. Fonctionne pour n'importe quelle boutique, produit, quantité et frais de livraison sans rien coder.",
        },
        {
          title: "Zéro double appel & contrôle +216",
          body: "Nettoie automatiquement les numéros tunisiens (20..., 00216..., chiffres arabes), bloque les numéros invalides et empêche tout double appel sur la même tentative.",
        },
        {
          title: "File « À vérifier » avec audio & notes",
          body: "Si un client change de quantité, d'adresse ou demande un humain, la commande arrive dans votre boîte de révision avec l'enregistrement audio pour valider en 1 clic.",
        },
        {
          title: "Import CSV pensé pour Instagram & Facebook",
          body: "Glissez votre fichier CSV : aperçu instantané ligne par ligne des numéros valides et invalides avant de lancer les appels.",
        },
        {
          title: "Connecteurs Transporteurs Tunisiens",
          body: "Intégration native First Delivery Group et Aramex Tunisie, Webhook universel (Droppex, Intigo, Jax via n8n/Make) et export CSV confirmé prêt dès le premier jour.",
        },
        {
          title: "Suivi ROI & Statistiques en temps réel",
          body: "Mesurez votre taux de réponse, taux de confirmation, taux d'annulation et volume TND confirmé sur 7, 30 ou 90 jours.",
        },
      ],
    },
    roi: {
      eyebrow: "Estimez vos économies",
      title: "Combien les retours COD vous coûtent-ils chaque mois ?",
      subtitle: "En confirmant chaque commande avant l'envoi, vous évitez de payer les frais de livraison aller-retour sur les colis refusés ou injoignables.",
      ordersLabel: "Commandes COD par mois",
      returnRateLabel: "Taux de retour actuel (%)",
      shippingCostLabel: "Coût moyen d'un retour (TND)",
      savedMonthLabel: "Économie estimée / mois",
      savedYearLabel: "Économie estimée / an",
      returnsAvoidedLabel: "Retours évités / mois",
      disclaimer: "Estimation basée sur une réduction prudente de 45 % des retours évitables grâce à la confirmation vocale préalable.",
    },
    faq: {
      title: "Questions fréquentes",
      items: [
        {
          q: "L'agent parle-t-il vraiment en Derja tunisienne ?",
          a: "Oui. Notre workflow vocal est spécialement conçu pour la Tunisie, combinant 84 clips studio enregistrés en Derja avec une synthèse vocale tunisienne pour lire dynamiquement le nom de votre boutique, les produits, l'adresse et le montant exact en dinars (TND).",
        },
        {
          q: "Je vends sur Instagram / Facebook sans site Shopify. Puis-je l'utiliser ?",
          a: "Absolument. Vous pouvez ajouter une commande en 10 secondes via le formulaire ou importer votre feuille Excel / CSV par glisser-déposer avec validation automatique des numéros +216.",
        },
        {
          q: "Que se passe-t-il si le client ne répond pas au premier appel ?",
          a: "Le système planifie automatiquement des rappels selon vos réglages (par exemple 3 tentatives espacées de 60 minutes) uniquement pendant vos horaires d'appel autorisés en Tunisie.",
        },
        {
          q: "Que se passe-t-il si le client veut modifier sa commande ou son adresse ?",
          a: "L'IA enregistre la modification demandée et place la commande dans la file « À vérifier » (statut Modifiée) au lieu de l'expédier aveuglément. Vous écoutez l'audio et validez en un clic.",
        },
        {
          q: "Quels transporteurs tunisiens sont supportés ?",
          a: "First Delivery Group et Aramex Tunisie sont intégrés nativement. Pour Droppex, Intigo, Jax Delivery ou tout autre transporteur, vous disposez d'un connecteur Webhook universel et de l'export CSV en un clic des commandes confirmées.",
        },
        {
          q: "Les données de mes clients sont-elles sécurisées ?",
          a: "Oui. Chaque boutique est isolée au niveau de la base de données (PostgreSQL Row-Level Security) et les clés API de vos transporteurs sont chiffrées en AES-256-GCM.",
        },
      ],
    },
    cta: {
      title: "Arrêtez de payer pour des colis qui reviennent.",
      body: "Lancez votre première campagne de confirmation COD en Derja tunisienne en quelques minutes.",
      primary: "Créer mon compte gratuitement",
      secondary: "Se connecter",
    },
    footer: {
      tagline: "Confirmation vocale COD par IA pour les boutiques e-commerce en Tunisie.",
      rights: "Tous droits réservés.",
    },
  },
  en: {
    nav: {
      howItWorks: "How it works",
      features: "Features",
      roi: "ROI Calculator",
      faq: "FAQ",
      login: "Log in",
      cta: "Try for free",
    },
    hero: {
      eyebrow: "AI COD Confirmation for Tunisian E-Commerce",
      h1Start: "Turn unconfirmed",
      h1Emphasis: "COD orders",
      h1End: "into delivered revenue.",
      body: "Our AI voice agent calls every customer in natural Tunisian Derja as soon as an order arrives, confirms their address and TND total, blocks invalid +216 numbers, and pushes confirmed orders straight to your courier.",
      primaryCta: "Create free account",
      secondaryCta: "Log in",
      subnote: "Works with Shopify, WooCommerce & CSV · First Delivery & Aramex built in.",
      demoTitle: "Live Tunisian Derja AI Call Preview",
      demoLive: "Workflow #2 · Tunisia (+216)",
      extractedLabel: "Automatically synced back to your merchant dashboard",
      addressLabel: "Confirmed address",
      codLabel: "Final COD amount",
      actionLabel: "Automated action",
    },
    scenarios: [
      {
        id: "confirmed",
        tab: "Confirmed (96 TND)",
        orderRef: "#CMD-1042",
        customer: "Amine Ben Ali",
        phone: "+216 20 123 456",
        product: "Sport Watch",
        totalTnd: "96 TND",
        badgeText: "Confirmed",
        badgeClass: "bg-emerald-100 text-emerald-800",
        transcript: [
          {
            speaker: "ai",
            text: "عسلامة سي أمين، نكلمك من متجر الأمانة بخصوص الكوموند متاعك Montre Sport، المجموع ستة وتسعين دينار بالتوصيل. نأكدولك العنوان 12 شارع الحرية تونس؟",
          },
          {
            speaker: "customer",
            text: "أيه صحيح، العنوان هذاكا بالضبط، ابعثولي غدوة.",
          },
          {
            speaker: "ai",
            text: "يعطيك الصحة سي أمين، الكوموند تأكدت وتوصلك في 48 ساعة. نهارك زين!",
          },
        ],
        extracted: {
          address: "12 Rue de la Liberté, Tunis",
          finalCod: "96.000 TND",
          nextAction: "Shipment auto-booked (First Delivery)",
        },
      },
      {
        id: "modified",
        tab: "Modified → Review",
        orderRef: "#CMD-2088",
        customer: "Salma Gharbi",
        phone: "+216 55 987 654",
        product: "Vitamin C Serum (x1 → x2)",
        totalTnd: "97 TND",
        badgeText: "Needs Change",
        badgeClass: "bg-amber-100 text-amber-900",
        transcript: [
          {
            speaker: "ai",
            text: "عسلامة مدام سلمى، نكلمك على الكوموند متاعك Sérum Vitamine C باثنين وخمسين دينار.",
          },
          {
            speaker: "customer",
            text: "بربي زيدني كعبة أخرى، نحب زوز كعبات، والتوصيل بعد الخمسة متاع العشية.",
          },
          {
            speaker: "ai",
            text: "واضح مدام سلمى، زوز كعبات يطلعو سبعة وتسعين دينار بالتوصيل. نعديها للفريق يأكدولك.",
          },
        ],
        extracted: {
          address: "Rue des Jasmins, Sousse (After 17:00)",
          finalCod: "97.000 TND (2 units)",
          nextAction: "Routed to Needs Review queue with audio",
        },
      },
      {
        id: "blocked",
        tab: "Invalid Phone Blocked",
        orderRef: "#CMD-3019",
        customer: "Test Customer",
        phone: "12345 (invalid)",
        product: "Bluetooth Headphones",
        totalTnd: "127 TND",
        badgeText: "Invalid Phone",
        badgeClass: "bg-rose-100 text-rose-800",
        transcript: [
          {
            speaker: "ai",
            text: "Automatic +216 phone validation caught an invalid Tunisian number before dialing. Zero call credit wasted.",
          },
        ],
        extracted: {
          address: "Waiting for correction",
          finalCod: "0 TND wasted",
          nextAction: "Shipment blocked — 7 TND return shipping saved",
        },
      },
    ],
    integrationsBar: "Built for the Tunisian e-commerce stack",
    how: {
      eyebrow: "End-to-end automation",
      title: "From incoming order to courier label, with zero manual calling.",
      subtitle: "Everything runs automatically the moment a Cash-on-Delivery order lands in your store.",
      steps: [
        {
          num: "01",
          title: "Orders flow in automatically",
          body: "Connect Shopify, WooCommerce, our REST API v1, or drag-and-drop a CSV spreadsheet (comma or French semicolon) for Instagram and Facebook orders.",
        },
        {
          num: "02",
          title: "AI calls in natural Tunisian Derja",
          body: "Instant +216 validation, Tunisia calling hours enforcement (Mon–Sat 9 AM–8 PM), clear Arabic TND price pronunciation, and automatic retries on no-answer.",
        },
        {
          num: "03",
          title: "Confirmed & booked with your courier",
          body: "Confirmed orders update live on your dashboard and can auto-book shipments with First Delivery, Aramex, Custom Webhook, or 1-click CSV export.",
        },
      ],
    },
    features: {
      eyebrow: "Built to slash Return-to-Origin (RTO)",
      title: "Purpose-built for Tunisian Cash-on-Delivery.",
      subtitle: "Not a generic translated tool — every rule is tailored for TND pricing, Tunisian calling hours, and local couriers.",
      items: [
        {
          title: "Natural, dynamic Tunisian Derja",
          body: "84 studio voice clips paired with our Tunisian voice engine. Dynamically reads any store name, product, quantity, and TND total with zero hardcoding.",
        },
        {
          title: "No double-dial & +216 phone guard",
          body: "Normalizes local formats (20..., 00216..., Arabic digits), blocks fake numbers before wasting a call, and guarantees no customer is double-dialed.",
        },
        {
          title: "Needs Review inbox with audio & transcript",
          body: "When a customer requests a quantity/address change or a human callback, it lands in a focused queue so your team can listen and approve in one click.",
        },
        {
          title: "CSV uploader for Instagram & Facebook sellers",
          body: "Drop any spreadsheet and preview row-by-row Tunisian phone validation before importing and launching confirmation calls.",
        },
        {
          title: "Tunisian Courier Connectors",
          body: "Native First Delivery Group and Aramex Tunisia adapters, a universal Webhook connector (Droppex, Intigo, Jax via n8n/Make), plus 1-click confirmed CSV export.",
        },
        {
          title: "Real-time ROI & Confirmation Analytics",
          body: "Track answer rate, confirmation rate, cancellation rate, and confirmed TND revenue across 7, 30, or 90 days.",
        },
      ],
    },
    roi: {
      eyebrow: "Estimate your savings",
      title: "How much are failed COD deliveries costing you every month?",
      subtitle: "Confirming every order before dispatch stops you from paying round-trip shipping on refused or unreachable parcels.",
      ordersLabel: "Monthly COD orders",
      returnRateLabel: "Current return rate (%)",
      shippingCostLabel: "Avg. cost per failed delivery (TND)",
      savedMonthLabel: "Estimated savings / month",
      savedYearLabel: "Estimated savings / year",
      returnsAvoidedLabel: "Failed deliveries avoided / mo",
      disclaimer: "Conservative estimate assuming 45% of avoidable returns are caught before shipping via voice confirmation.",
    },
    faq: {
      title: "Common questions",
      items: [
        {
          q: "Does the AI really speak natural Tunisian Derja?",
          a: "Yes. Our voice workflow is built specifically for Tunisia, combining 84 studio Derja clips with Tunisian voice synthesis to dynamically confirm your store name, items, address, and exact TND total.",
        },
        {
          q: "I sell on Instagram / Facebook without Shopify. Can I still use it?",
          a: "Yes. Add single orders in seconds or drag-and-drop your Excel/CSV file with instant row-by-row +216 phone validation.",
        },
        {
          q: "What happens if a customer doesn't answer the first call?",
          a: "The platform automatically retries according to your schedule (e.g., up to 3 attempts, 60 minutes apart) strictly inside your Tunisia calling hours.",
        },
        {
          q: "What if the customer wants to change their address or quantity?",
          a: "The AI captures the modification and flags the order in your Needs Review queue instead of shipping blindly, so you can listen to the recording and confirm in one click.",
        },
        {
          q: "Which Tunisian delivery companies are supported?",
          a: "First Delivery Group and Aramex Tunisia are built in natively. For Droppex, Intigo, Jax Delivery, or any custom courier, you can use our universal Webhook connector or 1-click confirmed CSV export.",
        },
        {
          q: "Is my store and customer data isolated?",
          a: "Yes. Every merchant is strictly isolated with PostgreSQL Row-Level Security (RLS), and courier API keys are encrypted at rest with AES-256-GCM.",
        },
      ],
    },
    cta: {
      title: "Stop paying to ship orders that come right back.",
      body: "Launch automated Tunisian Derja COD confirmation for your store in minutes.",
      primary: "Create your free account",
      secondary: "Log in",
    },
    footer: {
      tagline: "AI Cash-on-Delivery voice confirmation for Tunisian e-commerce stores.",
      rights: "All rights reserved.",
    },
  },
};

const FEATURE_ICONS = [PhoneCall, ShieldCheck, Headphones, FileSpreadsheet, Truck, BarChart3];

export function CodLandingPage({ locale }: { locale: LandingLocale }) {
  const c = COPY[locale];
  const otherLocale: LandingLocale = locale === "fr" ? "en" : "fr";
  const [activeScenarioId, setActiveScenarioId] = useState(c.scenarios[0]!.id);
  const [monthlyOrders, setMonthlyOrders] = useState(600);
  const [returnRate, setReturnRate] = useState(28);
  const [shippingCost, setShippingCost] = useState(8);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeScenario = c.scenarios.find((s) => s.id === activeScenarioId) ?? c.scenarios[0]!;
  const avoidedReturns = Math.round(monthlyOrders * (returnRate / 100) * 0.45);
  const savedMonthlyTnd = avoidedReturns * shippingCost;
  const savedYearlyTnd = savedMonthlyTnd * 12;

  return (
    <div className="min-h-screen bg-white text-[#171717] antialiased selection:bg-[#171717] selection:text-white">
      {/* Top Navbar — exact LobbyStack.com monochrome glass header */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href={`/${locale}/landing`} className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#171717]">
            <BrandMark className="size-6" />
            <span>LobbyStack</span>
            <span className="rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-medium text-neutral-700">
              COD TN
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-neutral-600 md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-[#171717]">
              {c.nav.howItWorks}
            </a>
            <a href="#features" className="transition-colors hover:text-[#171717]">
              {c.nav.features}
            </a>
            <a href="#roi" className="transition-colors hover:text-[#171717]">
              {c.nav.roi}
            </a>
            <a href="#faq" className="transition-colors hover:text-[#171717]">
              {c.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href={`/${otherLocale}/landing`}
              className="rounded-full border border-neutral-200 px-2.5 py-1 font-mono text-xs font-medium text-neutral-600 uppercase transition-colors hover:border-neutral-400 hover:text-[#171717]"
            >
              {otherLocale}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-100 sm:inline-flex"
            >
              {c.nav.login}
            </Link>
            <Link
              href={`/${locale}/signup`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-4 text-sm font-medium text-white transition-all hover:bg-neutral-800"
            >
              <span>{c.nav.cta}</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section — LobbyStack.com 2-column editorial layout */}
        <section className="relative overflow-hidden border-b border-neutral-200/80">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 pt-14 pb-16 lg:grid-cols-12 lg:gap-14 lg:pt-20 lg:pb-24">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700">
                <Sparkles className="size-3.5 text-[#171717]" />
                <span>{c.hero.eyebrow}</span>
              </div>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-[#171717] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                {c.hero.h1Start}{" "}
                <span className="underline decoration-neutral-900 decoration-2 underline-offset-4">
                  {c.hero.h1Emphasis}
                </span>{" "}
                {c.hero.h1End}
              </h1>

              <p className="mt-6 max-w-[58ch] text-base leading-relaxed text-neutral-600 sm:text-lg">
                {c.hero.body}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={`/${locale}/signup`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#171717] px-8 text-sm font-medium text-white transition-all hover:bg-neutral-800"
                >
                  <span>{c.hero.primaryCta}</span>
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href={`/${locale}/login`}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-6 text-sm font-medium text-[#171717] transition-colors hover:bg-neutral-50"
                >
                  {c.hero.secondaryCta}
                </Link>
              </div>

              <p className="mt-4 text-xs text-neutral-500">{c.hero.subnote}</p>
            </div>

            {/* Right Interactive COD Call Demo Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <span className="text-sm font-semibold text-[#171717]">{c.hero.demoTitle}</span>
                  </div>
                  <span className="font-mono text-[11px] text-neutral-500">{c.hero.demoLive}</span>
                </div>

                {/* Scenario Switcher Pills */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {c.scenarios.map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => setActiveScenarioId(scenario.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        activeScenario.id === scenario.id
                          ? "bg-[#171717] text-white"
                          : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
                      }`}
                    >
                      {scenario.tab}
                    </button>
                  ))}
                </div>

                {/* Order Header */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#171717]">
                      {activeScenario.customer}{" "}
                      <span className="font-mono font-normal text-neutral-500">{activeScenario.orderRef}</span>
                    </div>
                    <div className="mt-0.5 text-neutral-500">
                      {activeScenario.product} · <span className="font-mono">{activeScenario.phone}</span>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${activeScenario.badgeClass}`}>
                    {activeScenario.badgeText}
                  </span>
                </div>

                {/* Derja Transcript */}
                <div className="mt-3 flex flex-col gap-2.5">
                  {activeScenario.transcript.map((turn, idx) => (
                    <div
                      key={idx}
                      dir="auto"
                      className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                        turn.speaker === "ai"
                          ? "self-start border border-neutral-200 bg-white text-[#171717]"
                          : "self-end bg-[#171717] text-white"
                      }`}
                    >
                      <div className="mb-1 font-mono text-[10px] tracking-wide uppercase opacity-60">
                        {turn.speaker === "ai" ? "AI Agent (Derja)" : activeScenario.customer}
                      </div>
                      {turn.text}
                    </div>
                  ))}
                </div>

                {/* Extracted Result Box */}
                <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-3.5">
                  <div className="text-[11px] font-medium text-neutral-500">{c.hero.extractedLabel}</div>
                  <div className="mt-2.5 grid gap-2 text-xs sm:grid-cols-3">
                    <div className="rounded-lg bg-neutral-50 p-2.5">
                      <div className="text-[10px] text-neutral-500">{c.hero.addressLabel}</div>
                      <div className="mt-0.5 font-medium text-[#171717]">{activeScenario.extracted.address}</div>
                    </div>
                    <div className="rounded-lg bg-neutral-50 p-2.5">
                      <div className="text-[10px] text-neutral-500">{c.hero.codLabel}</div>
                      <div className="mt-0.5 font-mono font-semibold text-[#171717]">{activeScenario.extracted.finalCod}</div>
                    </div>
                    <div className="rounded-lg bg-neutral-50 p-2.5">
                      <div className="text-[10px] text-neutral-500">{c.hero.actionLabel}</div>
                      <div className="mt-0.5 font-medium text-emerald-700">{activeScenario.extracted.nextAction}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ecosystem Strip */}
        <section className="border-b border-neutral-200/80 bg-neutral-50/60 py-7">
          <div className="mx-auto max-w-7xl px-6">
            <p className="text-center text-xs font-medium tracking-wide text-neutral-500 uppercase">
              {c.integrationsBar}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-mono text-xs font-medium text-neutral-700 sm:text-sm">
              <span>Shopify</span>
              <span className="text-neutral-300">·</span>
              <span>WooCommerce</span>
              <span className="text-neutral-300">·</span>
              <span>Excel / CSV (Instagram)</span>
              <span className="text-neutral-300">·</span>
              <span>First Delivery Group</span>
              <span className="text-neutral-300">·</span>
              <span>Aramex Tunisia</span>
              <span className="text-neutral-300">·</span>
              <span>REST API v1 & Webhooks</span>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.how.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">{c.how.title}</h2>
            <p className="mt-3 text-base text-neutral-600">{c.how.subtitle}</p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {c.how.steps.map((step) => (
              <div key={step.num} className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6">
                <span className="font-mono text-xs font-semibold text-neutral-400">{step.num}</span>
                <h3 className="mt-3 text-lg font-semibold text-[#171717]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="border-y border-neutral-200/80 bg-neutral-50/50 py-20 lg:py-24">
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">
                {c.features.eyebrow}
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">
                {c.features.title}
              </h2>
              <p className="mt-3 text-base text-neutral-600">{c.features.subtitle}</p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {c.features.items.map((item, index) => {
                const Icon = FEATURE_ICONS[index] ?? CheckCircle2;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-neutral-200 bg-white p-6 transition-shadow hover:shadow-sm"
                  >
                    <div className="inline-flex size-10 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-[#171717]">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#171717]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interactive COD ROI Calculator */}
        <section id="roi" className="mx-auto max-w-7xl px-6 py-20 lg:py-24">
          <div className="grid items-center gap-10 rounded-3xl border border-neutral-200 bg-white p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.roi.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">{c.roi.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">{c.roi.subtitle}</p>

              <div className="mt-7 flex flex-col gap-5">
                <div>
                  <div className="flex justify-between text-sm font-medium">
                    <span>{c.roi.ordersLabel}</span>
                    <span className="font-mono tabular-nums">{monthlyOrders}</span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={5000}
                    step={50}
                    value={monthlyOrders}
                    onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                    className="mt-2 w-full accent-[#171717]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm font-medium">
                    <span>{c.roi.returnRateLabel}</span>
                    <span className="font-mono tabular-nums">{returnRate}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={1}
                    value={returnRate}
                    onChange={(e) => setReturnRate(Number(e.target.value))}
                    className="mt-2 w-full accent-[#171717]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm font-medium">
                    <span>{c.roi.shippingCostLabel}</span>
                    <span className="font-mono tabular-nums">{shippingCost} TND</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={20}
                    step={1}
                    value={shippingCost}
                    onChange={(e) => setShippingCost(Number(e.target.value))}
                    className="mt-2 w-full accent-[#171717]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 lg:col-span-6">
              <div className="rounded-xl border border-neutral-200 bg-white p-5">
                <div className="text-xs font-medium text-neutral-500">{c.roi.savedMonthLabel}</div>
                <div className="mt-1 font-mono text-4xl font-bold tracking-tight text-emerald-700 tabular-nums">
                  {savedMonthlyTnd.toLocaleString()} TND
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="text-xs text-neutral-500">{c.roi.savedYearLabel}</div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[#171717] tabular-nums">
                    {savedYearlyTnd.toLocaleString()} TND
                  </div>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-white p-4">
                  <div className="text-xs text-neutral-500">{c.roi.returnsAvoidedLabel}</div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[#171717] tabular-nums">
                    {avoidedReturns}
                  </div>
                </div>
              </div>
              <p className="text-xs text-neutral-500">{c.roi.disclaimer}</p>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="mx-auto max-w-4xl px-6 py-16 lg:py-20">
          <h2 className="text-center text-3xl font-semibold tracking-tight text-[#171717]">{c.faq.title}</h2>
          <div className="mt-10 divide-y divide-neutral-200 border-y border-neutral-200">
            {c.faq.items.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#171717] sm:text-base"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`size-4 shrink-0 text-neutral-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen ? <p className="mt-3 text-sm leading-relaxed text-neutral-600">{item.a}</p> : null}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final Dark CTA Banner — classic LobbyStack.com monochrome contrast */}
        <section className="mx-auto max-w-7xl px-6 pt-6 pb-20">
          <div className="rounded-3xl bg-[#171717] px-8 py-14 text-center text-white sm:px-14">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">{c.cta.title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-neutral-300 sm:text-base">{c.cta.body}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/${locale}/signup`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-8 text-sm font-semibold text-[#171717] transition-colors hover:bg-neutral-200"
              >
                <span>{c.cta.primary}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href={`/${locale}/login`}
                className="inline-flex h-11 items-center rounded-full border border-neutral-700 px-6 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
              >
                {c.cta.secondary}
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-neutral-400">
              <span className="inline-flex items-center gap-1">
                <Check className="size-3.5 text-emerald-400" /> Derja (+216)
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="size-3.5 text-emerald-400" /> Shopify · WooCommerce · CSV
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="size-3.5 text-emerald-400" /> First Delivery · Aramex
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-neutral-200 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 text-xs text-neutral-500 sm:flex-row">
          <div className="flex items-center gap-2 text-[#171717]">
            <BrandMark className="size-5" />
            <span className="font-semibold">LobbyStack COD</span>
            <span className="text-neutral-400">— {c.footer.tagline}</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href={`/${otherLocale}/landing`} className="hover:text-[#171717]">
              {otherLocale === "fr" ? "Français" : "English"}
            </Link>
            <Link href={`/${locale}/login`} className="hover:text-[#171717]">
              {c.nav.login}
            </Link>
            <Link href={`/${locale}/signup`} className="hover:text-[#171717]">
              {c.nav.cta}
            </Link>
            <span>© {new Date().getFullYear()} {c.footer.rights}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
