"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  FileSpreadsheet,
  Headphones,
  Pause,
  PhoneCall,
  Play,
  ShieldCheck,
  Sparkles,
  Truck,
  Volume2,
} from "lucide-react";

type LandingLocale = "fr" | "en";

type DemoScenario = {
  id: string;
  tab: string;
  orderRef: string;
  customer: string;
  phone: string;
  product: string;
  badgeText: string;
  badgeClass: string;
  transcript: Array<{ speaker: "ai" | "customer"; rtl?: boolean; text: string }>;
  extracted: {
    address: string;
    finalCod: string;
    nextAction: string;
  };
};

function formatInt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const COPY: Record<
  LandingLocale,
  {
    nav: {
      howItWorks: string;
      features: string;
      pricing: string;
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
      audioLabel: string;
      audioPlaying: string;
      audioSub: string;
      extractedLabel: string;
      addressLabel: string;
      codLabel: string;
      actionLabel: string;
    };
    metrics: Array<{ value: string; label: string }>;
    scenarios: DemoScenario[];
    integrationsBar: string;
    how: {
      eyebrow: string;
      title: string;
      subtitle: string;
      steps: Array<{ num: string; title: string; body: string }>;
    };
    bento: {
      eyebrow: string;
      title: string;
      subtitle: string;
      ordersTitle: string;
      ordersDesc: string;
      reviewTitle: string;
      reviewDesc: string;
      phoneTitle: string;
      phoneDesc: string;
      courierTitle: string;
      courierDesc: string;
    };
    features: {
      eyebrow: string;
      title: string;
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
    pricing: {
      eyebrow: string;
      title: string;
      subtitle: string;
      cta: string;
      tiers: Array<{
        name: string;
        price: string;
        period: string;
        desc: string;
        badge?: string;
        highlighted?: boolean;
        perks: string[];
      }>;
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
      product: string;
      integrations: string;
      contact: string;
      rights: string;
    };
  }
> = {
  fr: {
    nav: {
      howItWorks: "Comment ça marche",
      features: "Produit",
      pricing: "Tarifs",
      roi: "Calculateur ROI",
      faq: "FAQ",
      login: "Connexion",
      cta: "Essayer",
    },
    hero: {
      eyebrow: "Confirmation COD IA pour l'e-commerce en Tunisie",
      h1Start: "Confirmez vos commandes",
      h1Emphasis: "COD en Derja",
      h1End: "avant d'expédier.",
      body: "Notre agent vocal IA appelle chaque client en Derja tunisienne naturelle dès qu'une commande arrive, vérifie l'adresse et le total en TND, bloque les faux numéros +216 et envoie les colis confirmés directement à votre transporteur.",
      primaryCta: "Créer un compte gratuit",
      secondaryCta: "Se connecter",
      subnote: "30 appels gratuits inclus · Sans carte bancaire · Shopify, WooCommerce & CSV.",
      demoTitle: "Appel IA en Derja tunisienne",
      demoLive: "Workflow #2 · +216",
      audioLabel: "Écouter un extrait studio en Derja",
      audioPlaying: "Lecture de l'extrait studio...",
      audioSub: "Voix tunisienne réelle (84 clips studio + IA)",
      extractedLabel: "Synchronisé automatiquement dans votre tableau de bord",
      addressLabel: "Adresse confirmée",
      codLabel: "Montant COD final",
      actionLabel: "Action automatique",
    },
    metrics: [
      { value: "< 60s", label: "Délai d'appel après commande" },
      { value: "-45%", label: "Réduction moyenne des retours" },
      { value: "100%", label: "Validation numéros +216" },
      { value: "0", label: "Double appel garanti" },
    ],
    scenarios: [
      {
        id: "confirmed",
        tab: "Confirmée (96 TND)",
        orderRef: "#CMD-1042",
        customer: "Amine Ben Ali",
        phone: "+216 20 123 456",
        product: "Montre Sport",
        badgeText: "Confirmée",
        badgeClass: "bg-emerald-100 text-emerald-800",
        transcript: [
          {
            speaker: "ai",
            rtl: true,
            text: "عسلامة سي أمين، نكلمك من متجر الأمانة بخصوص الكوموند متاعك ساعة سبور، المجموع ستة وتسعين دينار بالتوصيل. نأكدولك العنوان 12 شارع الحرية تونس؟",
          },
          {
            speaker: "customer",
            rtl: true,
            text: "أيه صحيح، العنوان هذاكا بالضبط، ابعثولي غدوة.",
          },
          {
            speaker: "ai",
            rtl: true,
            text: "يعطيك الصحة سي أمين، الكوموند تأكدت وتوصلك في 48 ساعة. نهارك زين!",
          },
        ],
        extracted: {
          address: "12 Rue de la Liberté, Tunis",
          finalCod: "96.000 TND",
          nextAction: "Colis créé (First Delivery)",
        },
      },
      {
        id: "modified",
        tab: "Modifiée → À vérifier",
        orderRef: "#CMD-2088",
        customer: "Salma Gharbi",
        phone: "+216 55 987 654",
        product: "Sérum Vitamine C (x1 → x2)",
        badgeText: "À vérifier",
        badgeClass: "bg-amber-100 text-amber-900",
        transcript: [
          {
            speaker: "ai",
            rtl: true,
            text: "عسلامة مدام سلمى، نكلمك على الكوموند متاعك سيروم فيتامين سي باثنين وخمسين دينار.",
          },
          {
            speaker: "customer",
            rtl: true,
            text: "بربي زيدني كعبة أخرى، نحب زوز كعبات، والتوصيل بعد الخمسة متاع العشية.",
          },
          {
            speaker: "ai",
            rtl: true,
            text: "واضح مدام سلمى، زوز كعبات يطلعو سبعة وتسعين دينار بالتوصيل. نعديها للفريق يأكدولك.",
          },
        ],
        extracted: {
          address: "Rue des Jasmins, Sousse (Après 17h)",
          finalCod: "97.000 TND (2 pièces)",
          nextAction: "File « À vérifier » + audio",
        },
      },
      {
        id: "blocked",
        tab: "Faux numéro bloqué",
        orderRef: "#CMD-3019",
        customer: "Test Client",
        phone: "12345 (invalide)",
        product: "Casque Bluetooth",
        badgeText: "Numéro invalide",
        badgeClass: "bg-rose-100 text-rose-800",
        transcript: [
          {
            speaker: "ai",
            rtl: false,
            text: "Vérification automatique +216 : format tunisien invalide détecté avant la numérotation. Aucun crédit d'appel consommé.",
          },
        ],
        extracted: {
          address: "En attente de correction",
          finalCod: "0 TND gaspillé",
          nextAction: "Expédition bloquée (7 TND sauvés)",
        },
      },
    ],
    integrationsBar: "Intégré à tout l'écosystème e-commerce tunisien",
    how: {
      eyebrow: "Automatisation complète",
      title: "De la commande au bordereau d'expédition, sans appel manuel.",
      subtitle: "Tout fonctionne en arrière-plan dès qu'une commande COD arrive.",
      steps: [
        {
          num: "01",
          title: "Vos commandes entrent automatiquement",
          body: "Connectez Shopify, WooCommerce, notre API REST v1, ou glissez un fichier CSV (Excel « ; » ou « , ») pour vos ventes Instagram et Facebook.",
        },
        {
          num: "02",
          title: "L'agent IA appelle en Derja tunisienne",
          body: "Validation +216 instantanée, respect de vos horaires Tunisie (Lun–Sam 9h–20h), prononciation claire en TND et rappels automatiques sur non-réponse.",
        },
        {
          num: "03",
          title: "Confirmée & expédiée en 1 clic",
          body: "Votre tableau de bord se met à jour en direct et crée le colis automatiquement chez First Delivery, Aramex, Webhook ou export CSV.",
        },
      ],
    },
    bento: {
      eyebrow: "Aperçu du tableau de bord",
      title: "Une interface conçue pour la vitesse opérationnelle.",
      subtitle: "Tout ce dont votre équipe a besoin pour traiter des centaines de commandes COD par jour.",
      ordersTitle: "Suivi des commandes en temps réel",
      ordersDesc: "Filtrez par statut, recherchez par téléphone et exportez vos confirmées en 1 clic.",
      reviewTitle: "File « À vérifier » avec audio",
      reviewDesc: "Les modifications client ne partent jamais par erreur : écoutez et validez.",
      phoneTitle: "Nettoyeur de numéros tunisiens +216",
      phoneDesc: "Normalise automatiquement les formats locaux et bloque les faux numéros.",
      courierTitle: "Expédition automatique vers vos livreurs",
      courierDesc: "Crée le bordereau et récupère le numéro de suivi dès la confirmation.",
    },
    features: {
      eyebrow: "Conçu pour le marché tunisien",
      title: "Chaque détail pensé pour le Cash-on-Delivery.",
      items: [
        {
          title: "Derja tunisienne naturelle & dynamique",
          body: "84 clips studio combinés à notre synthèse tunisienne. Lit n'importe quel produit, quantité et total en TND sans rien coder.",
        },
        {
          title: "Zéro double appel garanti",
          body: "Protection stricte en base de données et file d'attente : aucun client ne reçoit deux appels simultanés pour la même commande.",
        },
        {
          title: "Import CSV pour Instagram & Facebook",
          body: "Aperçu instantané ligne par ligne des numéros tunisiens valides et invalides avant de lancer les appels.",
        },
        {
          title: "Transporteurs tunisiens chiffrés",
          body: "Clés API chiffrées AES-256-GCM pour First Delivery, Aramex et Webhook universel (Droppex, Intigo, Jax via n8n/Make).",
        },
        {
          title: "Isolation totale multi-boutiques",
          body: "Chaque marchand est isolé au niveau PostgreSQL (Row-Level Security). Vos données clients restent strictement privées.",
        },
        {
          title: "Statistiques ROI en direct",
          body: "Suivez taux de réponse, taux de confirmation, taux d'annulation et volume TND confirmé sur 7, 30 ou 90 jours.",
        },
      ],
    },
    roi: {
      eyebrow: "Calculateur ROI",
      title: "Combien les retours COD vous coûtent-ils chaque mois ?",
      subtitle: "Confirmer avant d'expédier évite de payer les frais de livraison aller-retour sur les colis refusés.",
      ordersLabel: "Commandes COD par mois",
      returnRateLabel: "Taux de retour actuel (%)",
      shippingCostLabel: "Coût moyen d'un retour (TND)",
      savedMonthLabel: "Économie estimée / mois",
      savedYearLabel: "Économie estimée / an",
      returnsAvoidedLabel: "Retours évités / mois",
      disclaimer: "Estimation prudente basée sur 45 % de retours évitables interceptés avant expédition.",
    },
    pricing: {
      eyebrow: "Tarifs simples et transparents",
      title: "Commencez gratuitement, évoluez avec votre volume.",
      subtitle: "Sans engagement. Passez à un forfait supérieur quand votre boutique grandit.",
      cta: "Commencer",
      tiers: [
        {
          name: "Pilote Gratuit",
          price: "0 TND",
          period: "/ mois",
          desc: "Idéal pour tester la confirmation IA en Derja sur vos vraies commandes.",
          perks: [
            "30 appels de confirmation / mois",
            "Import CSV & formulaire manuel",
            "Validation automatique +216",
            "Export CSV des commandes confirmées",
          ],
        },
        {
          name: "Croissance",
          price: "149 TND",
          period: "/ mois",
          desc: "Pour les boutiques Shopify, WooCommerce et Instagram actives.",
          badge: "Le plus populaire",
          highlighted: true,
          perks: [
            "500 appels de confirmation / mois",
            "Webhooks Shopify & WooCommerce",
            "File « À vérifier » + enregistrements audio",
            "Connecteurs First Delivery, Aramex & Webhook",
            "Rappels automatiques (jusqu'à 3 tentatives)",
          ],
        },
        {
          name: "Scale",
          price: "399 TND",
          period: "/ mois",
          desc: "Pour les gros volumes e-commerce et équipes logistiques.",
          perks: [
            "2 000 appels de confirmation / mois",
            "Multi-boutiques & accès équipe",
            "API REST v1 complète (orders:read/write)",
            "Expédition automatique dès confirmation",
            "Support prioritaire WhatsApp Tunisie",
          ],
        },
      ],
    },
    faq: {
      title: "Questions fréquentes",
      items: [
        {
          q: "L'agent parle-t-il vraiment en Derja tunisienne ?",
          a: "Oui. Cliquez sur le bouton « Écouter un extrait studio en Derja » en haut de la page. Notre moteur combine 84 clips studio en Derja avec une synthèse vocale tunisienne pour lire dynamiquement votre boutique, vos produits et le montant exact en TND.",
        },
        {
          q: "Je vends sur Instagram / Facebook sans site Shopify. Puis-je l'utiliser ?",
          a: "Absolument. Ajoutez vos commandes en quelques secondes ou glissez votre fichier Excel / CSV avec validation automatique des numéros +216.",
        },
        {
          q: "Que se passe-t-il si le client ne répond pas au premier appel ?",
          a: "Le système planifie automatiquement des rappels selon vos réglages (par exemple 3 tentatives espacées de 60 minutes) uniquement dans vos horaires autorisés en Tunisie.",
        },
        {
          q: "Que se passe-t-il si le client veut modifier sa commande ou son adresse ?",
          a: "L'IA enregistre la modification et place la commande dans la file « À vérifier » au lieu de l'expédier aveuglément. Vous écoutez l'audio et validez en un clic.",
        },
        {
          q: "Quels transporteurs tunisiens sont supportés ?",
          a: "First Delivery Group et Aramex Tunisie sont intégrés nativement. Pour Droppex, Intigo, Jax Delivery ou tout autre transporteur, vous disposez d'un connecteur Webhook universel et de l'export CSV en un clic.",
        },
        {
          q: "Les données de mes clients sont-elles sécurisées ?",
          a: "Oui. Chaque boutique est isolée par PostgreSQL Row-Level Security (RLS) et les clés API transporteurs sont chiffrées en AES-256-GCM.",
        },
      ],
    },
    cta: {
      title: "Arrêtez de payer pour des colis qui reviennent.",
      body: "Lancez votre confirmation COD en Derja tunisienne en moins de 5 minutes.",
      primary: "Créer mon compte gratuitement",
      secondary: "Se connecter",
    },
    footer: {
      tagline: "Confirmation vocale COD par IA pour les boutiques e-commerce en Tunisie.",
      product: "Produit",
      integrations: "Intégrations",
      contact: "Contact & Support",
      rights: "Tous droits réservés.",
    },
  },
  en: {
    nav: {
      howItWorks: "How it works",
      features: "Product",
      pricing: "Pricing",
      roi: "ROI Calculator",
      faq: "FAQ",
      login: "Log in",
      cta: "Try free",
    },
    hero: {
      eyebrow: "AI COD Confirmation for Tunisian E-Commerce",
      h1Start: "Turn unconfirmed",
      h1Emphasis: "COD orders",
      h1End: "into delivered revenue.",
      body: "Our AI voice agent calls every customer in natural Tunisian Derja the moment an order lands, verifies their address and TND total, blocks fake +216 numbers, and dispatches confirmed parcels straight to your courier.",
      primaryCta: "Create free account",
      secondaryCta: "Log in",
      subnote: "30 free confirmation calls included · No credit card · Shopify, WooCommerce & CSV.",
      demoTitle: "Live Tunisian Derja AI Call",
      demoLive: "Workflow #2 · +216",
      audioLabel: "Play real Tunisian Derja studio voice",
      audioPlaying: "Playing studio Derja clip...",
      audioSub: "Real Tunisian voice (84 studio clips + AI)",
      extractedLabel: "Automatically synced back to your merchant dashboard",
      addressLabel: "Confirmed address",
      codLabel: "Final COD amount",
      actionLabel: "Automated action",
    },
    metrics: [
      { value: "< 60s", label: "Time-to-call after checkout" },
      { value: "-45%", label: "Average RTO return reduction" },
      { value: "100%", label: "+216 phone pre-validation" },
      { value: "0", label: "Double-dial guarantee" },
    ],
    scenarios: [
      {
        id: "confirmed",
        tab: "Confirmed (96 TND)",
        orderRef: "#CMD-1042",
        customer: "Amine Ben Ali",
        phone: "+216 20 123 456",
        product: "Sport Watch",
        badgeText: "Confirmed",
        badgeClass: "bg-emerald-100 text-emerald-800",
        transcript: [
          {
            speaker: "ai",
            rtl: true,
            text: "عسلامة سي أمين، نكلمك من متجر الأمانة بخصوص الكوموند متاعك ساعة سبور، المجموع ستة وتسعين دينار بالتوصيل. نأكدولك العنوان 12 شارع الحرية تونس؟",
          },
          {
            speaker: "customer",
            rtl: true,
            text: "أيه صحيح، العنوان هذاكا بالضبط، ابعثولي غدوة.",
          },
          {
            speaker: "ai",
            rtl: true,
            text: "يعطيك الصحة سي أمين، الكوموند تأكدت وتوصلك في 48 ساعة. نهارك زين!",
          },
        ],
        extracted: {
          address: "12 Rue de la Liberté, Tunis",
          finalCod: "96.000 TND",
          nextAction: "Auto-booked (First Delivery)",
        },
      },
      {
        id: "modified",
        tab: "Modified → Review",
        orderRef: "#CMD-2088",
        customer: "Salma Gharbi",
        phone: "+216 55 987 654",
        product: "Vitamin C Serum (x1 → x2)",
        badgeText: "Needs Change",
        badgeClass: "bg-amber-100 text-amber-900",
        transcript: [
          {
            speaker: "ai",
            rtl: true,
            text: "عسلامة مدام سلمى، نكلمك على الكوموند متاعك سيروم فيتامين سي باثنين وخمسين دينار.",
          },
          {
            speaker: "customer",
            rtl: true,
            text: "بربي زيدني كعبة أخرى، نحب زوز كعبات، والتوصيل بعد الخمسة متاع العشية.",
          },
          {
            speaker: "ai",
            rtl: true,
            text: "واضح مدام سلمى، زوز كعبات يطلعو سبعة وتسعين دينار بالتوصيل. نعديها للفريق يأكدولك.",
          },
        ],
        extracted: {
          address: "Rue des Jasmins, Sousse (After 17:00)",
          finalCod: "97.000 TND (2 units)",
          nextAction: "Needs Review queue + audio",
        },
      },
      {
        id: "blocked",
        tab: "Invalid Phone Blocked",
        orderRef: "#CMD-3019",
        customer: "Test Customer",
        phone: "12345 (invalid)",
        product: "Bluetooth Headphones",
        badgeText: "Invalid Phone",
        badgeClass: "bg-rose-100 text-rose-800",
        transcript: [
          {
            speaker: "ai",
            rtl: false,
            text: "Automatic +216 phone validation caught an invalid Tunisian number before dialing. Zero call credit wasted.",
          },
        ],
        extracted: {
          address: "Waiting for correction",
          finalCod: "0 TND wasted",
          nextAction: "Shipment blocked (7 TND saved)",
        },
      },
    ],
    integrationsBar: "Built for the Tunisian e-commerce stack",
    how: {
      eyebrow: "End-to-end automation",
      title: "From incoming order to courier label, with zero manual calling.",
      subtitle: "Everything runs automatically the second a Cash-on-Delivery order lands.",
      steps: [
        {
          num: "01",
          title: "Orders flow in automatically",
          body: "Connect Shopify, WooCommerce, our REST API v1, or drag-and-drop a CSV spreadsheet (comma or French semicolon) for Instagram and Facebook sales.",
        },
        {
          num: "02",
          title: "AI calls in natural Tunisian Derja",
          body: "Instant +216 validation, Tunisia calling hours enforcement (Mon–Sat 9 AM–8 PM), clear Arabic TND price pronunciation, and automatic retries.",
        },
        {
          num: "03",
          title: "Confirmed & shipped in 1 click",
          body: "Your dashboard updates live and automatically books shipments with First Delivery, Aramex, Custom Webhook, or 1-click CSV export.",
        },
      ],
    },
    bento: {
      eyebrow: "Inside the merchant platform",
      title: "Built for operational speed, not busywork.",
      subtitle: "Everything your team needs to confirm hundreds of COD orders per day.",
      ordersTitle: "Real-time COD orders board",
      ordersDesc: "Filter by status, search by phone, and export confirmed orders in one click.",
      reviewTitle: "Needs Review inbox with audio",
      reviewDesc: "Modified orders never ship blindly — listen to the clip and approve in one click.",
      phoneTitle: "Tunisian +216 phone normalizer",
      phoneDesc: "Cleans local formats automatically and blocks fake numbers before dialing.",
      courierTitle: "Automatic courier booking",
      courierDesc: "Generates the parcel and saves the tracking number the moment an order confirms.",
    },
    features: {
      eyebrow: "Built for Tunisia",
      title: "Every detail engineered for Cash-on-Delivery.",
      items: [
        {
          title: "Natural, dynamic Tunisian Derja",
          body: "84 studio clips paired with Tunisian voice synthesis. Dynamically reads any store, product, quantity, and TND total.",
        },
        {
          title: "Zero double-dial guarantee",
          body: "Strict database and queue safeguards ensure no customer is ever accidentally called twice for the same attempt.",
        },
        {
          title: "CSV uploader for Instagram & Facebook",
          body: "Drop any spreadsheet and preview row-by-row Tunisian phone validation before importing and launching calls.",
        },
        {
          title: "Encrypted Tunisian courier connectors",
          body: "AES-256-GCM encrypted credentials for First Delivery, Aramex, and universal Webhook (Droppex, Intigo, Jax via n8n/Make).",
        },
        {
          title: "Strict multi-tenant isolation",
          body: "Every merchant is isolated at the PostgreSQL layer with Row-Level Security (RLS). Your customer list stays yours.",
        },
        {
          title: "Live ROI & confirmation analytics",
          body: "Monitor answer rate, confirmation rate, cancellation rate, and confirmed TND revenue across 7, 30, or 90 days.",
        },
      ],
    },
    roi: {
      eyebrow: "ROI Calculator",
      title: "How much are failed COD deliveries costing you every month?",
      subtitle: "Confirming every order before dispatch stops you from paying round-trip shipping on refused parcels.",
      ordersLabel: "Monthly COD orders",
      returnRateLabel: "Current return rate (%)",
      shippingCostLabel: "Avg. cost per failed delivery (TND)",
      savedMonthLabel: "Estimated savings / month",
      savedYearLabel: "Estimated savings / year",
      returnsAvoidedLabel: "Failed deliveries avoided / mo",
      disclaimer: "Conservative estimate assuming 45% of avoidable returns are caught before shipping via voice confirmation.",
    },
    pricing: {
      eyebrow: "Simple, transparent pricing",
      title: "Start free, scale as your order volume grows.",
      subtitle: "No long-term contracts. Upgrade only when your store needs more monthly calls.",
      cta: "Get started",
      tiers: [
        {
          name: "Free Pilot",
          price: "0 TND",
          period: "/ mo",
          desc: "Test AI Derja confirmation on your real orders with zero risk.",
          perks: [
            "30 confirmation calls / month",
            "CSV upload & single-order form",
            "Automatic +216 phone validation",
            "1-click Confirmed Orders CSV export",
          ],
        },
        {
          name: "Growth",
          price: "149 TND",
          period: "/ mo",
          desc: "For active Shopify, WooCommerce, and Instagram e-commerce brands.",
          badge: "Most popular",
          highlighted: true,
          perks: [
            "500 confirmation calls / month",
            "Shopify & WooCommerce webhooks",
            "Needs Review inbox + audio recordings",
            "First Delivery, Aramex & Webhook couriers",
            "Automatic retries (up to 3 attempts)",
          ],
        },
        {
          name: "Scale",
          price: "399 TND",
          period: "/ mo",
          desc: "For high-volume Tunisian stores and fulfillment teams.",
          perks: [
            "2,000 confirmation calls / month",
            "Multi-store & team access",
            "Full REST API v1 (orders:read/write)",
            "Auto-ship immediately on confirmation",
            "Priority Tunisia WhatsApp support",
          ],
        },
      ],
    },
    faq: {
      title: "Common questions",
      items: [
        {
          q: "Does the AI really speak natural Tunisian Derja?",
          a: "Yes — click 'Play real Tunisian Derja studio voice' at the top of the page. Our engine combines 84 studio Derja clips with Tunisian voice synthesis to dynamically read your store name, items, and exact TND total.",
        },
        {
          q: "I sell on Instagram / Facebook without Shopify. Can I still use it?",
          a: "Yes. Add single orders in seconds or drag-and-drop your Excel/CSV spreadsheet with instant row-by-row +216 phone validation.",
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
      body: "Launch automated Tunisian Derja COD confirmation for your store in under 5 minutes.",
      primary: "Create your free account",
      secondary: "Log in",
    },
    footer: {
      tagline: "AI Cash-on-Delivery voice confirmation for Tunisian e-commerce stores.",
      product: "Product",
      integrations: "Integrations",
      contact: "Contact & Support",
      rights: "All rights reserved.",
    },
  },
};

const FEATURE_ICONS = [PhoneCall, ShieldCheck, FileSpreadsheet, Truck, Headphones, BarChart3];

export function CodLandingPage({ locale }: { locale: LandingLocale }) {
  const c = COPY[locale];
  const otherLocale: LandingLocale = locale === "fr" ? "en" : "fr";
  const [activeScenarioId, setActiveScenarioId] = useState(c.scenarios[0]!.id);
  const [monthlyOrders, setMonthlyOrders] = useState(600);
  const [returnRate, setReturnRate] = useState(28);
  const [shippingCost, setShippingCost] = useState(8);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeScenario = c.scenarios.find((s) => s.id === activeScenarioId) ?? c.scenarios[0]!;
  const avoidedReturns = Math.round(monthlyOrders * (returnRate / 100) * 0.45);
  const savedMonthlyTnd = avoidedReturns * shippingCost;
  const savedYearlyTnd = savedMonthlyTnd * 12;

  const toggleSampleAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        audio.currentTime = 0;
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#171717] antialiased selection:bg-[#171717] selection:text-white">
      <audio
        ref={audioRef}
        src="/audio/derja-cod-sample.wav"
        preload="none"
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Sticky Glass Header — crisp, zero overlap on desktop & mobile */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href={`/${locale}/landing`} className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight text-[#171717]">
            <img src="/brand/logo-icon.svg" alt="" aria-hidden="true" className="size-6 shrink-0" />
            <span className="whitespace-nowrap text-base font-semibold">LobbyStack</span>
            <span className="hidden rounded-full border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap text-neutral-700 sm:inline-flex">
              COD TN
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-neutral-600 lg:flex">
            <a href="#how-it-works" className="transition-colors hover:text-[#171717]">{c.nav.howItWorks}</a>
            <a href="#product" className="transition-colors hover:text-[#171717]">{c.nav.features}</a>
            <a href="#roi" className="transition-colors hover:text-[#171717]">{c.nav.roi}</a>
            <a href="#pricing" className="transition-colors hover:text-[#171717]">{c.nav.pricing}</a>
            <a href="#faq" className="transition-colors hover:text-[#171717]">{c.nav.faq}</a>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={`/${otherLocale}/landing`}
              className="rounded-full border border-neutral-200 px-2.5 py-1 font-mono text-xs font-medium whitespace-nowrap text-neutral-600 uppercase transition-colors hover:border-neutral-400 hover:text-[#171717]"
            >
              {otherLocale}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="hidden rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap text-neutral-700 transition-colors hover:bg-neutral-100 sm:inline-flex"
            >
              {c.nav.login}
            </Link>
            <Link
              href={`/${locale}/signup`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-4 text-xs font-medium whitespace-nowrap text-white transition-all hover:bg-neutral-800 sm:text-sm"
            >
              <span>{c.nav.cta}</span>
              <ArrowRight className="size-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-neutral-200/80 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.06),_transparent_55%)]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:pt-20 lg:pb-20">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 shadow-2xs">
                <Sparkles className="size-3.5 text-emerald-600" />
                <span>{c.hero.eyebrow}</span>
              </div>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight text-[#171717] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.06]">
                {c.hero.h1Start}{" "}
                <span className="bg-gradient-to-r from-emerald-100 to-emerald-50 px-1.5 py-0.5 rounded-lg decoration-emerald-600/40">
                  {c.hero.h1Emphasis}
                </span>{" "}
                {c.hero.h1End}
              </h1>

              <p className="mt-6 max-w-[56ch] text-base leading-relaxed text-neutral-600 sm:text-lg">
                {c.hero.body}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href={`/${locale}/signup`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#171717] px-7 text-sm font-medium whitespace-nowrap text-white shadow-sm transition-all hover:bg-neutral-800"
                >
                  <span>{c.hero.primaryCta}</span>
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href={`/${locale}/login`}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-neutral-300 bg-white px-6 text-sm font-medium whitespace-nowrap text-[#171717] transition-colors hover:bg-neutral-50"
                >
                  {c.hero.secondaryCta}
                </Link>
              </div>

              <p className="mt-4 text-xs text-neutral-500">{c.hero.subnote}</p>

              {/* Proof Metrics Strip */}
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-neutral-200/80 pt-6 sm:grid-cols-4">
                {c.metrics.map((m) => (
                  <div key={m.label}>
                    <div className="font-mono text-xl font-bold tracking-tight text-[#171717]">{m.value}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-neutral-500">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive COD Call Card + Playable Studio Derja Audio */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 shadow-md sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500" />
                    <span className="text-sm font-semibold text-[#171717]">{c.hero.demoTitle}</span>
                  </div>
                  <span className="font-mono text-[11px] text-neutral-500">{c.hero.demoLive}</span>
                </div>

                {/* Playable Studio Derja Audio Bar */}
                <button
                  type="button"
                  onClick={() => void toggleSampleAudio()}
                  className="mt-3.5 flex w-full items-center justify-between gap-3 rounded-xl border border-neutral-900/10 bg-[#171717] px-4 py-3 text-left text-white transition-colors hover:bg-neutral-800"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#171717]">
                      {isPlaying ? <Pause className="size-4" /> : <Play className="size-4 translate-x-0.5" />}
                    </span>
                    <div>
                      <div className="text-xs font-semibold sm:text-sm">
                        {isPlaying ? c.hero.audioPlaying : c.hero.audioLabel}
                      </div>
                      <div className="text-[11px] text-neutral-300">{c.hero.audioSub}</div>
                    </div>
                  </div>
                  <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                    {[14, 24, 18, 28, 12, 22, 16].map((h, i) => (
                      <span
                        key={i}
                        style={{ height: `${h}px` }}
                        className={`w-1 rounded-full ${isPlaying ? "animate-pulse bg-emerald-400" : "bg-neutral-500"}`}
                      />
                    ))}
                  </div>
                  <Volume2 className="size-4 shrink-0 text-neutral-300 sm:hidden" />
                </button>

                {/* Scenario Switcher Pills */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {c.scenarios.map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => setActiveScenarioId(scenario.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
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
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#171717]">
                      {activeScenario.customer}{" "}
                      <span className="font-mono font-normal text-neutral-500">{activeScenario.orderRef}</span>
                    </div>
                    <div className="mt-0.5 text-neutral-500">
                      {activeScenario.product} · <span className="font-mono">{activeScenario.phone}</span>
                    </div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${activeScenario.badgeClass}`}>
                    {activeScenario.badgeText}
                  </span>
                </div>

                {/* Derja Transcript — proper RTL on Arabic text! */}
                <div className="mt-3 flex flex-col gap-2.5">
                  {activeScenario.transcript.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                        turn.speaker === "ai"
                          ? "self-start border border-neutral-200 bg-white text-[#171717]"
                          : "self-end bg-[#171717] text-white"
                      }`}
                    >
                      <div className="mb-1 font-mono text-[10px] tracking-wide uppercase opacity-60">
                        {turn.speaker === "ai" ? "AI Agent (Derja)" : activeScenario.customer}
                      </div>
                      <p dir={turn.rtl ? "rtl" : "ltr"} className={turn.rtl ? "text-right font-normal" : "text-left"}>
                        {turn.text}
                      </p>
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

        {/* Styled Ecosystem Badges Strip */}
        <section className="border-b border-neutral-200/80 bg-neutral-50/70 py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="text-center font-mono text-[11px] font-medium tracking-wider text-neutral-500 uppercase">
              {c.integrationsBar}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {[
                "Shopify Webhooks",
                "WooCommerce COD",
                "Excel / CSV (Instagram)",
                "First Delivery Group",
                "Aramex Tunisia",
                "Droppex / Intigo (Webhook)",
                "REST API v1",
              ].map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 shadow-2xs"
                >
                  <Check className="size-3.5 text-emerald-600" />
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Visual Product Bento Showcase */}
        <section id="product" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-22">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.bento.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">{c.bento.title}</h2>
            <p className="mt-3 text-base text-neutral-600">{c.bento.subtitle}</p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            {/* Bento 1: Mini Live Orders Board */}
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7">
              <div>
                <h3 className="text-lg font-semibold text-[#171717]">{c.bento.ordersTitle}</h3>
                <p className="mt-1 text-sm text-neutral-600">{c.bento.ordersDesc}</p>
              </div>
              <div className="mt-5 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/70 text-xs">
                <div className="grid grid-cols-12 border-b border-neutral-200 bg-neutral-100/70 px-3.5 py-2 font-mono text-[10px] font-semibold text-neutral-500 uppercase">
                  <span className="col-span-3">Ref</span>
                  <span className="col-span-4">Client</span>
                  <span className="col-span-2">COD</span>
                  <span className="col-span-3 text-right">Status</span>
                </div>
                {[
                  { ref: "#CMD-1042", name: "Amine Ben Ali", cod: "96 TND", status: locale === "fr" ? "Confirmée" : "Confirmed", cls: "bg-emerald-100 text-emerald-800" },
                  { ref: "#CMD-2088", name: "Salma Gharbi", cod: "97 TND", status: locale === "fr" ? "À vérifier" : "Needs Change", cls: "bg-amber-100 text-amber-900" },
                  { ref: "#CMD-3019", name: "Youssef T.", cod: "127 TND", status: locale === "fr" ? "Invalide" : "Invalid Phone", cls: "bg-rose-100 text-rose-800" },
                ].map((row) => (
                  <div key={row.ref} className="grid grid-cols-12 items-center border-b border-neutral-200/70 bg-white px-3.5 py-2.5 last:border-b-0">
                    <span className="col-span-3 font-mono font-medium text-[#171717]">{row.ref}</span>
                    <span className="col-span-4 truncate text-neutral-700">{row.name}</span>
                    <span className="col-span-2 font-mono font-medium text-[#171717]">{row.cod}</span>
                    <span className="col-span-3 text-right">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.cls}`}>{row.status}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bento 2: +216 Phone Guard */}
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-5">
              <div>
                <h3 className="text-lg font-semibold text-[#171717]">{c.bento.phoneTitle}</h3>
                <p className="mt-1 text-sm text-neutral-600">{c.bento.phoneDesc}</p>
              </div>
              <div className="mt-5 flex flex-col gap-2.5 font-mono text-xs">
                <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5">
                  <span className="text-neutral-500">20 123 456</span>
                  <span className="text-emerald-700 font-semibold">→ +21620123456 ✓</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5">
                  <span className="text-neutral-500">00216 55 987 654</span>
                  <span className="text-emerald-700 font-semibold">→ +21655987654 ✓</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5">
                  <span className="text-rose-700">12345</span>
                  <span className="font-semibold text-rose-700">Blocked ✗ (0 TND)</span>
                </div>
              </div>
            </div>

            {/* Bento 3: Needs Review Audio Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-5">
              <div>
                <h3 className="text-lg font-semibold text-[#171717]">{c.bento.reviewTitle}</h3>
                <p className="mt-1 text-sm text-neutral-600">{c.bento.reviewDesc}</p>
              </div>
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#171717]">Salma Gharbi · #CMD-2088</span>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                    {locale === "fr" ? "2 pièces · Après 17h" : "2 units · After 17:00"}
                  </span>
                </div>
                <div className="mt-3 flex gap-2">
                  <span className="inline-flex items-center rounded-full bg-[#171717] px-3 py-1 text-[11px] font-medium text-white">
                    ✓ {locale === "fr" ? "Confirmer (97 TND)" : "Confirm (97 TND)"}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-neutral-300 bg-white px-3 py-1 text-[11px] font-medium text-neutral-700">
                    {locale === "fr" ? "Rappeler" : "Re-call"}
                  </span>
                </div>
              </div>
            </div>

            {/* Bento 4: Auto-Ship Courier Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 lg:col-span-7">
              <div>
                <h3 className="text-lg font-semibold text-[#171717]">{c.bento.courierTitle}</h3>
                <p className="mt-1 text-sm text-neutral-600">{c.bento.courierDesc}</p>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#171717]">First Delivery Group</span>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">BOOKED</span>
                  </div>
                  <div className="mt-2 font-mono text-neutral-600">Tracking: FD-998877</div>
                  <div className="mt-0.5 text-neutral-500">12 Rue de la Liberté, Tunis · 96.000 TND</div>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#171717]">Aramex Tunisia</span>
                    <span className="rounded-full bg-neutral-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-neutral-800">READY</span>
                  </div>
                  <div className="mt-2 font-mono text-neutral-600">AES-256-GCM Encrypted</div>
                  <div className="mt-0.5 text-neutral-500">+ Universal Webhook &amp; CSV Export</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works (3 Steps) */}
        <section id="how-it-works" className="border-y border-neutral-200/80 bg-neutral-50/60 py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.how.eyebrow}</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">{c.how.title}</h2>
              <p className="mt-3 text-base text-neutral-600">{c.how.subtitle}</p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {c.how.steps.map((step) => (
                <div key={step.num} className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6">
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-[#171717] font-mono text-xs font-semibold text-white">
                    {step.num}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-[#171717]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Feature Checklist Grid */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.features.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">{c.features.title}</h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {c.features.items.map((item, index) => {
              const Icon = FEATURE_ICONS[index] ?? PhoneCall;
              return (
                <div key={item.title} className="rounded-2xl border border-neutral-200 bg-white p-6">
                  <div className="inline-flex size-10 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-[#171717]">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#171717]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">{item.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive COD ROI Calculator */}
        <section id="roi" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          <div className="grid items-center gap-10 rounded-3xl border border-neutral-200 bg-neutral-50/70 p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.roi.eyebrow}</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">{c.roi.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600">{c.roi.subtitle}</p>

              <div className="mt-7 flex flex-col gap-5">
                <div>
                  <div className="flex justify-between text-sm font-medium">
                    <span>{c.roi.ordersLabel}</span>
                    <span className="font-mono tabular-nums">{formatInt(monthlyOrders)}</span>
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

            <div className="flex flex-col gap-4 lg:col-span-6">
              <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xs">
                <div className="text-xs font-medium text-neutral-500">{c.roi.savedMonthLabel}</div>
                <div className="mt-1 font-mono text-4xl font-bold tracking-tight text-emerald-700 tabular-nums">
                  {formatInt(savedMonthlyTnd)} TND
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <div className="text-xs text-neutral-500">{c.roi.savedYearLabel}</div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[#171717] tabular-nums">
                    {formatInt(savedYearlyTnd)} TND
                  </div>
                </div>
                <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <div className="text-xs text-neutral-500">{c.roi.returnsAvoidedLabel}</div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[#171717] tabular-nums">
                    {formatInt(avoidedReturns)}
                  </div>
                </div>
              </div>
              <p className="text-xs text-neutral-500">{c.roi.disclaimer}</p>
            </div>
          </div>
        </section>

        {/* Transparent 3-Tier Pricing */}
        <section id="pricing" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs font-medium tracking-wider text-neutral-500 uppercase">{c.pricing.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">{c.pricing.title}</h2>
            <p className="mt-3 text-base text-neutral-600">{c.pricing.subtitle}</p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {c.pricing.tiers.map((tier) => (
              <div
                key={tier.name}
                className={`flex flex-col justify-between rounded-2xl border p-7 ${
                  tier.highlighted
                    ? "border-[#171717] bg-[#171717] text-white shadow-lg"
                    : "border-neutral-200 bg-white text-[#171717]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold">{tier.name}</h3>
                    {tier.badge ? (
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        {tier.badge}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold">{tier.price}</span>
                    <span className={`text-xs ${tier.highlighted ? "text-neutral-400" : "text-neutral-500"}`}>{tier.period}</span>
                  </div>
                  <p className={`mt-2 text-sm ${tier.highlighted ? "text-neutral-300" : "text-neutral-600"}`}>{tier.desc}</p>

                  <ul className="mt-6 flex flex-col gap-2.5 text-sm">
                    {tier.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <Check className={`mt-0.5 size-4 shrink-0 ${tier.highlighted ? "text-emerald-400" : "text-emerald-600"}`} />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/${locale}/signup`}
                  className={`mt-8 inline-flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors ${
                    tier.highlighted
                      ? "bg-white text-[#171717] hover:bg-neutral-200"
                      : "border border-neutral-300 bg-white text-[#171717] hover:bg-neutral-50"
                  }`}
                >
                  <span>{c.pricing.cta}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-18">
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

        {/* Final Dark CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 pt-6 pb-20 sm:px-6">
          <div className="rounded-3xl bg-[#171717] px-6 py-14 text-center text-white sm:px-14">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">{c.cta.title}</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-neutral-300 sm:text-base">{c.cta.body}</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/${locale}/signup`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-8 text-sm font-semibold whitespace-nowrap text-[#171717] transition-colors hover:bg-neutral-200"
              >
                <span>{c.cta.primary}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href={`/${locale}/login`}
                className="inline-flex h-11 items-center rounded-full border border-neutral-700 px-6 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-neutral-800"
              >
                {c.cta.secondary}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Proper Multi-Column Footer — clean logo, zero overlap */}
      <footer className="border-t border-neutral-200 bg-neutral-50/50 py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 text-xs text-neutral-600 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[#171717]">
              <img src="/brand/logo-icon.svg" alt="" aria-hidden="true" className="size-5 shrink-0" />
              <span className="text-sm font-semibold">LobbyStack COD</span>
            </div>
            <p className="leading-relaxed text-neutral-500">{c.footer.tagline}</p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[#171717]">{c.footer.product}</div>
            <a href="#how-it-works" className="hover:text-[#171717]">{c.nav.howItWorks}</a>
            <a href="#product" className="hover:text-[#171717]">{c.nav.features}</a>
            <a href="#roi" className="hover:text-[#171717]">{c.nav.roi}</a>
            <a href="#pricing" className="hover:text-[#171717]">{c.nav.pricing}</a>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[#171717]">{c.footer.integrations}</div>
            <span>Shopify &amp; WooCommerce</span>
            <span>First Delivery Group</span>
            <span>Aramex Tunisia</span>
            <span>CSV / REST API v1</span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-semibold text-[#171717]">{c.footer.contact}</div>
            <Link href={`/${locale}/signup`} className="hover:text-[#171717]">{c.nav.cta}</Link>
            <Link href={`/${locale}/login`} className="hover:text-[#171717]">{c.nav.login}</Link>
            <Link href={`/${otherLocale}/landing`} className="hover:text-[#171717]">
              {otherLocale === "fr" ? "Version Française (FR)" : "English Version (EN)"}
            </Link>
            <span className="pt-2 text-neutral-400">© 2026 LobbyStack COD. {c.footer.rights}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
