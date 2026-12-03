"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RotateCcw,
  SlidersHorizontal,
  Truck,
  AlertCircle,
} from "lucide-react";

type AppLocale = "fr" | "en";
type LandingLang = "fr" | "en" | "tn";
type CallPhase = "idle" | "active" | "confirmed" | "review";
type CallMode = "connecting" | "live" | "sample";

const ORDER_PRESETS = [
  { label: "Watch · 96", product: "Sport Watch", price: 96 },
  { label: "Sneakers · 120", product: "Sneakers", price: 120 },
  { label: "Perfume · 85", product: "Perfume", price: 85 },
];

function formatInt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

const COPY: Record<
  LandingLang,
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
      customizeToggle: string;
      namePlaceholder: string;
      productLabel: string;
      qtyLabel: string;
      priceLabel: string;
      answer: string;
      tapHint: string;
      connecting: string;
      liveVoice: string;
      micActive: string;
      micMuted: string;
      sampleFallback: string;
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
      customizeToggle: "Personnaliser le produit",
      namePlaceholder: "Votre prénom (ex: Khalil)",
      productLabel: "Produit",
      qtyLabel: "Qté",
      priceLabel: "Prix TND",
      answer: "Tester l'appel IA en direct",
      tapHint: "Parlez en Derja avec notre vrai agent IA",
      connecting: "Connexion à l'agent Derja...",
      liveVoice: "Appel IA en direct · Parlez",
      micActive: "Micro actif",
      micMuted: "Micro coupé",
      sampleFallback: "Audio démo · Autorisez le micro pour le direct",
      derjaLine: "عسلامة، نكلمك من متجر الأمانة بخصوص الكوموند متاعك. نأكدولك العنوان؟",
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
      customizeToggle: "Customize product & price",
      namePlaceholder: "Your first name (e.g. Khalil)",
      productLabel: "Product",
      qtyLabel: "Qty",
      priceLabel: "Price TND",
      answer: "Test live AI call",
      tapHint: "Talk in Derja with our real AI voice agent",
      connecting: "Connecting to Derja AI...",
      liveVoice: "Live AI Call · Speak now",
      micActive: "Mic live",
      micMuted: "Mic muted",
      sampleFallback: "Sample audio · Allow mic for live AI",
      derjaLine: "عسلامة، نكلمك من متجر الأمانة بخصوص الكوموند متاعك. نأكدولك العنوان؟",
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
  tn: {
    nav: {
      how: "كيفاش يخدم",
      roi: "الربح",
      pricing: "الأسوام",
      login: "دخول",
      cta: "جرّب بلاش",
    },
    hero: {
      h1Start: "أكّد كل كوموند",
      h1Emphasis: "COD بالدارجة",
      h1End: "أوتوماتيك.",
      sub: "الذكاء الاصطناعي متاعنا يكلّم الكليون في ثواني بعد الكوموند، يأكّد العنوان والسوم بالدينار بالدارجة التونسية، ويبعث الكولي ديريكت لشركة التوصيل.",
      cta: "جرّب بلاش توّا",
      note: "30 مكالمة بلاش · من غير كارت بنكية · Shopify و WooCommerce و CSV",
    },
    phone: {
      incoming: "مكالمة ذكاء اصطناعي · +216",
      caller: "متجرك (الذكاء الاصطناعي)",
      customizeToggle: "بدّل المنتوج والسوم",
      namePlaceholder: "اسمك (مثلا: خليل)",
      productLabel: "المنتوج",
      qtyLabel: "الكمية",
      priceLabel: "السوم TND",
      answer: "جرّب المكالمة الحقيقية توّا",
      tapHint: "احكي بالدارجة ديريكت مع الذكاء الاصطناعي متاعنا",
      connecting: "جاري الربط مع الـ AI...",
      liveVoice: "مكالمة حقيقية · تفضل احكي",
      micActive: "الميكرو يخدم",
      micMuted: "الميكرو مسكّر",
      sampleFallback: "تسجيل تجريبي · فعّل الميكرو للمكالمة الحقيقية",
      derjaLine: "عسلامة، نكلمك من متجر الأمانة بخصوص الكوموند متاعك. نأكدولك العنوان؟",
      confirmBtn: "نأكّد",
      changeBtn: "نبدّل",
      hangup: "قصّ",
      confirmedTitle: "الكوموند تأكّدت",
      confirmedSub: "الكولي تبعث أوتوماتيك · First Delivery #FD-998877",
      reviewTitle: "تبعثت للمراجعة",
      reviewSub: "التسجيل والتعديل حاضرين في قائمة المراجعة",
      replay: "عاود التجربة",
    },
    steps: [
      { num: "01", title: "الكوموند توصل", line: "من Shopify ولا WooCommerce ولا CSV. النوامر +216 تتثبّت وحدها." },
      { num: "02", title: "مكالمة بالدارجة", line: "يأكّد العنوان والسوم بالدينار، ويعاود يطلب وحدو كان ما جاوبش." },
      { num: "03", title: "التوصيل يخرج أوتوماتيك", line: "First Delivery ولا Aramex ولا Webhook ولا CSV بكليك واحد." },
    ],
    roi: {
      title: "قدّاش تخسر في الروتورات (الرجوع) كل شهر؟",
      ordersLabel: "عدد الكوموندات في الشهر",
      savedLabel: "الربح المقدّر / شهر",
      returnsLabel: "روتور تتفاداه / شهر",
    },
    pricing: {
      title: "أسوام واضحة بالدينار التونسي.",
      cta: "ابدأ توّا",
      tiers: [
        {
          name: "تجريبي",
          price: "0 TND",
          period: "/ شهر",
          perks: ["30 مكالمة ذكاء اصطناعي / شهر", "CSV + تثبّت من نوامر +216", "تصدير الكوموندات المؤكدة"],
        },
        {
          name: "نمو",
          price: "149 TND",
          period: "/ شهر",
          highlighted: true,
          perks: ["500 مكالمة ذكاء اصطناعي / شهر", "ربط Shopify و WooCommerce", "ربط First Delivery و Aramex"],
        },
        {
          name: "برو",
          price: "399 TND",
          period: "/ شهر",
          perks: ["2 000 مكالمة ذكاء اصطناعي / شهر", "REST API v1 + فريق عمل", "شحن أوتوماتيك بعد التأكيد"],
        },
      ],
    },
    cta: {
      title: "حاضر باش تنقّص الروتورات متاعك؟",
      button: "حلّ كونط بلاش توّا",
    },
  },
};

const LANG_OPTIONS: Array<{ id: LandingLang; short: string; full: string }> = [
  { id: "en", short: "EN", full: "English" },
  { id: "fr", short: "FR", full: "Français" },
  { id: "tn", short: "تونسي", full: "دارجة تونسية" },
];

export function CodLandingPage({ locale }: { locale: AppLocale }) {
  const [lang, setLang] = useState<LandingLang>(locale);
  const c = COPY[lang];
  const isRtl = lang === "tn";
  const authLocale: AppLocale = lang === "fr" ? "fr" : lang === "en" ? "en" : locale;

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("lang")?.toLowerCase();
    if (param === "tn") {
      setLang("tn");
    }
  }, []);

  const selectLang = (next: LandingLang) => {
    setLang(next);
    if (typeof window !== "undefined") {
      const targetUrl =
        next === "tn" ? `/${locale}/landing?lang=tn` : `/${next}/landing`;
      window.history.replaceState(null, "", targetUrl);
    }
  };

  const [phase, setPhase] = useState<CallPhase>("idle");
  const [callMode, setCallMode] = useState<CallMode>("connecting");
  const [seconds, setSeconds] = useState(0);
  const [monthlyOrders, setMonthlyOrders] = useState(600);
  const [showCustomize, setShowCustomize] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [productName, setProductName] = useState("Sport Watch");
  const [quantity, setQuantity] = useState(1);
  const [priceTnd, setPriceTnd] = useState(96);
  const [isMuted, setIsMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const callActiveRef = useRef(false);

  const cleanupLiveCall = () => {
    callActiveRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
    setIsMuted(false);
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (liveAudioRef.current) {
      liveAudioRef.current.srcObject = null;
    }
    const sample = sampleAudioRef.current;
    if (sample) {
      sample.pause();
      sample.currentTime = 0;
    }
  };

  const startMicMeter = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);

      const tick = () => {
        if (!callActiveRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          const v = ((data[i] ?? 128) - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setMicLevel(Math.min(1, rms * 5));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    micStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
  };

  useEffect(() => {
    return () => cleanupLiveCall();
  }, []);

  useEffect(() => {
    if (phase !== "active") return;
    const id = setInterval(() => {
      setSeconds((s) => {
        if (s >= 89) {
          cleanupLiveCall();
          setPhase("confirmed");
          return 90;
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  const playSampleFallback = async () => {
    cleanupLiveCall();
    setCallMode("sample");
    const sample = sampleAudioRef.current;
    if (sample) {
      try {
        sample.currentTime = 0;
        await sample.play();
      } catch {
        // Ignore autoplay restrictions
      }
    }
  };

  const startDemoCall = async () => {
    cleanupLiveCall();
    setSeconds(0);
    setShowCustomize(false);
    setCallMode("connecting");
    setPhase("active");
    callActiveRef.current = true;

    try {
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        await playSampleFallback();
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!callActiveRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      micStreamRef.current = stream;
      startMicMeter(stream);

      const initRes = await fetch("/api/demo/cod-call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || "Amine",
          productName,
          quantity,
          priceTnd,
        }),
      });

      if (!initRes.ok) {
        await playSampleFallback();
        return;
      }

      const session = (await initRes.json()) as {
        dograhBaseUrl: string;
        sessionToken: string;
        workflowId: number;
        workflowRunId: number;
        turnCredentials?: {
          username: string;
          password: string;
          uris: string[];
        } | null;
      };

      if (!callActiveRef.current) return;

      const iceServers: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302"] }];
      if (session.turnCredentials?.uris?.length) {
        iceServers.push({
          urls: session.turnCredentials.uris,
          username: session.turnCredentials.username,
          credential: session.turnCredentials.password,
        });
      }

      const pc = new RTCPeerConnection({ iceServers });
      pcRef.current = pc;
      const pcId = `ls_demo_${Math.random().toString(36).slice(2, 10)}`;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (event.track.kind === "audio" && liveAudioRef.current) {
          liveAudioRef.current.srcObject = event.streams[0] ?? null;
          void liveAudioRef.current.play().catch(() => {});
        }
      };

      const wsUrl = `${session.dograhBaseUrl.replace(/^http/, "ws")}/api/v1/ws/public/signaling/${encodeURIComponent(session.sessionToken)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      pc.onicecandidate = (event) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: "ice-candidate",
              payload: {
                candidate: event.candidate
                  ? {
                      candidate: event.candidate.candidate,
                      sdpMid: event.candidate.sdpMid,
                      sdpMLineIndex: event.candidate.sdpMLineIndex,
                    }
                  : null,
                pc_id: pcId,
              },
            }),
          );
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          setCallMode("live");
        } else if (pc.connectionState === "failed" && callActiveRef.current) {
          void playSampleFallback();
        }
      };

      ws.onopen = async () => {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          ws.send(
            JSON.stringify({
              type: "offer",
              payload: {
                sdp: offer.sdp,
                type: "offer",
                pc_id: pcId,
                workflow_id: session.workflowId,
                workflow_run_id: session.workflowRunId,
              },
            }),
          );
        } catch {
          if (callActiveRef.current) {
            await playSampleFallback();
          }
        }
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            payload?: Record<string, unknown>;
          };
          if (msg.type === "answer" && msg.payload?.sdp) {
            await pc.setRemoteDescription({
              type: "answer",
              sdp: String(msg.payload.sdp),
            });
            setCallMode("live");
          } else if (msg.type === "ice-candidate" && msg.payload?.candidate) {
            const cand = msg.payload.candidate as RTCIceCandidateInit;
            await pc.addIceCandidate(cand);
          } else if (msg.type === "call-ended" && callActiveRef.current) {
            cleanupLiveCall();
            setPhase("confirmed");
          } else if (msg.type === "error" && callActiveRef.current) {
            await playSampleFallback();
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        if (callActiveRef.current) {
          void playSampleFallback();
        }
      };
    } catch {
      if (callActiveRef.current) {
        await playSampleFallback();
      }
    }
  };

  const finishWith = (next: "confirmed" | "review" | "idle") => {
    cleanupLiveCall();
    setPhase(next);
  };

  const avoidedReturns = Math.round(monthlyOrders * 0.28 * 0.45);
  const savedMonthlyTnd = avoidedReturns * 8;
  const formattedTime = `00:${String(seconds).padStart(2, "0")}`;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="min-h-screen bg-white text-[#171717] antialiased selection:bg-[#171717] selection:text-white"
    >
      <audio ref={sampleAudioRef} src="/audio/derja-cod-sample.wav" preload="none" />
      <audio ref={liveAudioRef} autoPlay playsInline className="hidden" />

      {/* Ultra-Clean Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
          <Link href={`/${authLocale}/landing`} className="flex shrink-0 items-center gap-2 text-[#171717]">
            <img src="/brand/logo-icon.svg" alt="" aria-hidden="true" className="size-6 shrink-0" />
            <span className="text-base font-semibold tracking-tight whitespace-nowrap">LobbyStack</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-neutral-600 md:flex">
            <a href="#how" className="hover:text-[#171717]">{c.nav.how}</a>
            <a href="#roi" className="hover:text-[#171717]">{c.nav.roi}</a>
            <a href="#pricing" className="hover:text-[#171717]">{c.nav.pricing}</a>
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* 3-Way Language Switcher: EN | FR | تونسي */}
            <div
              role="group"
              aria-label="Language"
              dir="ltr"
              className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-50 p-0.5"
            >
              {LANG_OPTIONS.map((opt) => {
                const active = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectLang(opt.id)}
                    aria-pressed={active}
                    className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors sm:px-2.5 sm:text-xs ${
                      active
                        ? "bg-[#171717] text-white"
                        : "text-neutral-600 hover:text-[#171717]"
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>
            <Link
              href={`/${authLocale}/login`}
              className="hidden rounded-full px-3.5 py-2 text-sm font-medium whitespace-nowrap text-neutral-700 hover:bg-neutral-100 sm:inline-flex"
            >
              {c.nav.login}
            </Link>
            <Link
              href={`/${authLocale}/signup`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-3.5 text-xs font-medium whitespace-nowrap text-white hover:bg-neutral-800 sm:px-4 sm:text-sm"
            >
              <span>{c.nav.cta}</span>
              <ArrowRight className="size-3.5 shrink-0 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* HERO — Minimal copy on left, Interactive iPhone on right */}
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pt-8 pb-12 sm:gap-12 sm:px-6 sm:pt-12 sm:pb-16 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-12 lg:py-12">
          {/* Left: Instant 3-second pitch */}
          <div className="lg:col-span-6">
            <h1 className="text-4xl font-semibold tracking-tight text-[#171717] sm:text-5xl lg:text-[3.6rem] lg:leading-[1.12]">
              {c.hero.h1Start}{" "}
              <span className="underline decoration-2 underline-offset-4">{c.hero.h1Emphasis}</span>{" "}
              {c.hero.h1End}
            </h1>

            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-neutral-600 sm:mt-6 sm:text-lg">
              {c.hero.sub}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8">
              <Link
                href={`/${authLocale}/signup`}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#171717] px-8 text-sm font-medium whitespace-nowrap text-white transition-all hover:bg-neutral-800"
              >
                <span>{c.hero.cta}</span>
                <ArrowRight className="size-4 rtl:rotate-180" />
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
                  <div className="relative z-10 w-full">
                    <div className="font-mono text-[11px] text-emerald-400">{c.phone.incoming}</div>
                    <div className="mt-1.5 text-lg font-semibold">{c.phone.caller}</div>
                    <div
                      dir="ltr"
                      className="mt-2 inline-block max-w-full truncate rounded-full border border-white/15 bg-white/10 px-3 py-1 font-mono text-[11px] text-neutral-200"
                    >
                      #CMD-1042 · {productName || "Product"} × {quantity} · {priceTnd} TND
                    </div>
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => setShowCustomize((v) => !v)}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-neutral-400 underline decoration-neutral-600 underline-offset-4 hover:text-white"
                      >
                        <SlidersHorizontal className="size-3" />
                        <span>{c.phone.customizeToggle}</span>
                      </button>
                    </div>
                  </div>

                  {showCustomize ? (
                    <div className="relative z-10 my-3 grid w-full grid-cols-2 gap-2 text-start">
                      <div className="col-span-2 flex flex-wrap gap-1.5">
                        {ORDER_PRESETS.map((preset) => {
                          const selected =
                            productName === preset.product && priceTnd === preset.price;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                setProductName(preset.product);
                                setPriceTnd(preset.price);
                                setQuantity(1);
                              }}
                              className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                                selected
                                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                                  : "border-white/15 bg-white/5 text-neutral-300 hover:border-white/30 hover:text-white"
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                      <label className="col-span-2 block">
                        <span className="mb-1 block text-[10px] font-medium text-neutral-400">{c.phone.productLabel}</span>
                        <input
                          type="text"
                          value={productName}
                          maxLength={50}
                          onChange={(e) => setProductName(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-400"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[10px] font-medium text-neutral-400">{c.phone.qtyLabel}</span>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={quantity}
                          onChange={(e) => setQuantity(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
                          className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-emerald-400"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[10px] font-medium text-neutral-400">{c.phone.priceLabel}</span>
                        <input
                          type="number"
                          min={1}
                          max={9999}
                          value={priceTnd}
                          onChange={(e) => setPriceTnd(Math.max(1, Math.min(9999, Number(e.target.value) || 1)))}
                          className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-emerald-400"
                        />
                      </label>
                    </div>
                  ) : (
                    /* Pulsing Phone Orb */
                    <div className="relative my-4 flex items-center justify-center">
                      <span className="pointer-events-none absolute size-32 animate-ping rounded-full bg-emerald-500/20" />
                      <span className="pointer-events-none absolute size-24 rounded-full bg-emerald-500/25" />
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden="true"
                        onClick={() => void startDemoCall()}
                        className="relative inline-flex size-20 cursor-pointer items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/40 transition-transform hover:scale-105 active:scale-95"
                      >
                        <Phone className="size-8" />
                      </button>
                    </div>
                  )}

                  <div className="relative z-10 w-full">
                    <input
                      type="text"
                      value={customerName}
                      maxLength={40}
                      placeholder={c.phone.namePlaceholder}
                      aria-label={c.phone.namePlaceholder}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mb-2.5 w-full rounded-full border border-white/15 bg-white/10 px-4 py-2 text-center text-xs text-white placeholder:text-neutral-400 outline-none focus:border-emerald-400"
                    />
                    <button
                      type="button"
                      onClick={() => void startDemoCall()}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-semibold text-[#171717] transition-colors hover:bg-neutral-200"
                    >
                      <Mic className="size-4" />
                      <span>{c.phone.answer}</span>
                    </button>
                    <p className="mt-2.5 text-xs text-neutral-300">{c.phone.tapHint}</p>
                  </div>
                </div>
              ) : phase === "active" ? (
                <div className="flex min-h-[430px] flex-col justify-between py-3">
                  <div className="text-center">
                    <div className="font-mono text-[11px] text-emerald-400">
                      {callMode === "connecting"
                        ? c.phone.connecting
                        : callMode === "live"
                          ? c.phone.liveVoice
                          : c.phone.sampleFallback}
                    </div>
                    <div className="mt-1 text-base font-semibold">{c.phone.caller}</div>
                    <div className="mt-0.5 font-mono text-xs text-neutral-400">{formattedTime}</div>
                    {callMode === "live" ? (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-medium text-neutral-200">
                        <span
                          className={`size-1.5 rounded-full ${
                            isMuted ? "bg-amber-400" : "animate-pulse bg-emerald-400"
                          }`}
                        />
                        <span>{isMuted ? c.phone.micMuted : c.phone.micActive}</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Live Waveform + Arabic Derja Subtitle */}
                  <div className="my-4 flex flex-col items-center gap-4">
                    <div className="flex h-10 items-center gap-1.5" aria-hidden="true">
                      {[16, 30, 22, 36, 18, 32, 24, 14].map((h, idx) => (
                        <span
                          key={idx}
                          style={{
                            height:
                              callMode === "live"
                                ? `${isMuted ? 8 : Math.max(8, Math.round(h * (0.35 + micLevel * 1.6)))}px`
                                : `${h}px`,
                          }}
                          className={`w-1.5 rounded-full bg-emerald-400 transition-[height] duration-75 ${
                            callMode !== "live" ? "animate-pulse" : ""
                          }`}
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
                    <div className="flex items-center gap-2">
                      {callMode === "live" ? (
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted ? c.phone.micMuted : c.phone.micActive}
                          className={`inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                            isMuted
                              ? "border-amber-500/40 bg-amber-500/20 text-amber-300"
                              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                          }`}
                        >
                          {isMuted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                        </button>
                      ) : null}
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
                      <div dir="ltr" className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
                        <Truck className="size-3.5" />
                        <span>{priceTnd}.000 TND · Tunis</span>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex w-full flex-col gap-2">
                    <Link
                      href={`/${authLocale}/signup`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-white py-3 text-xs font-semibold text-[#171717] hover:bg-neutral-200"
                    >
                      <span>{c.hero.cta}</span>
                      <ArrowRight className="size-3.5 rtl:rotate-180" />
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
                  href={`/${authLocale}/signup`}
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
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[#171717] px-8 py-12 text-center text-white sm:flex-row sm:text-start">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{c.cta.title}</h2>
            <Link
              href={`/${authLocale}/signup`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold whitespace-nowrap text-[#171717] hover:bg-neutral-200"
            >
              <span>{c.cta.button}</span>
              <ArrowRight className="size-4 rtl:rotate-180" />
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
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            {LANG_OPTIONS.filter((opt) => opt.id !== lang).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => selectLang(opt.id)}
                className="cursor-pointer hover:text-[#171717]"
              >
                {opt.full}
              </button>
            ))}
            <Link href={`/${authLocale}/login`} className="hover:text-[#171717]">{c.nav.login}</Link>
            <Link href={`/${authLocale}/signup`} className="hover:text-[#171717]">{c.nav.cta}</Link>
            <span>© 2026</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
