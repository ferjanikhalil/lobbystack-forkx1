import { NextResponse } from "next/server";
import { formatTndPriceSpoken } from "@lobbystack/shared";

type DemoRateEntry = { count: number; resetAt: number };
const demoRateMap = new Map<string, DemoRateEntry>();
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX_CALLS = 10;

function checkDemoRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = demoRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    demoRateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_CALLS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function sanitizeText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  const cleaned = value.replace(/[\r\n\t]+/g, " ").trim().slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizePositiveInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

const PRESET_PRODUCT_ARABIC: Record<string, { spoken: string; details: string }> = {
  "sport watch": {
    spoken: "ساعة سبور كحلة",
    details:
      "كاليتي ممتازة ومقاومة للماء، متوفرة بالألوان الأكحل والأزرق والأحمر والرمادي بنفس السوم، والتبديل مضمون",
  },
  sneakers: {
    spoken: "سبادري سبور كحلة مقاس ثنين وأربعين",
    details:
      "كاليتي ممتازة ومريحة برشا، متوفرة بالألوان الأكحل والأبيض والرمادي وبالمقاسات من أربعين لخمسة وأربعين بنفس السوم",
  },
  perfume: {
    spoken: "بارفان أوريجينال مية مللتر",
    details:
      "بارفان أوريجينال ثبات عالي يدوم نهار كامل، متوفر بالعبوة مية مللتر وبنفس السوم، والتبديل مضمون",
  },
};

function buildArabicProductContext(productName: string, quantity: number): {
  itemsSpoken: string;
  productDetails: string;
} {
  const preset = PRESET_PRODUCT_ARABIC[productName.trim().toLowerCase()];
  const baseSpoken = preset ? preset.spoken : productName;
  const itemsSpoken = quantity > 1 ? `${quantity}× ${baseSpoken}` : baseSpoken;
  const productDetails = preset
    ? preset.details
    : `${productName}، كاليتي ممتازة ومضمونة، متوفرة بالألوان الأكحل والأبيض والأزرق وبنفس السوم، والتوصيل سريع`;
  return { itemsSpoken, productDetails };
}

export async function POST(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const clientIp = forwarded?.split(",")[0]?.trim() || "unknown";
  if (!checkDemoRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "Too many demo calls. Please wait a few minutes." },
      { status: 429 },
    );
  }

  const dograhBaseUrl = (process.env.DOGRAH_BASE_URL ?? "").trim().replace(/\/+$/, "");
  const embedToken = (process.env.DOGRAH_EMBED_TOKEN ?? "").trim();

  if (!dograhBaseUrl || !embedToken) {
    return NextResponse.json(
      { error: "Live Dograh demo is not configured." },
      { status: 503 },
    );
  }

  let body: Record<string, unknown> = {};
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    body = {};
  }

  const customerName = sanitizeText(body.customerName, "سي أمين", 48);
  const productName = sanitizeText(body.productName, "Sport Watch", 64);
  const quantity = sanitizePositiveInt(body.quantity, 1, 1, 99);
  const totalTnd = sanitizePositiveInt(body.priceTnd, 96, 1, 9999);
  const deliveryFee = totalTnd > 10 ? 7 : 0;
  const unitPrice = Math.max(1, Math.round((totalTnd - deliveryFee) / quantity));
  const { itemsSpoken, productDetails } = buildArabicProductContext(productName, quantity);

  const contextVariables = {
    store_name: "متجر الأمانة",
    order_reference: "CMD-1042",
    customer_title_and_name: customerName,
    order_items_spoken: itemsSpoken,
    product_details: productDetails,
    unit_price_tnd: String(unitPrice),
    delivery_fee_tnd: String(deliveryFee),
    order_total_tnd: String(totalTnd),
    total_price_spoken: formatTndPriceSpoken(totalTnd),
    delivery_fee_policy:
      deliveryFee > 0
        ? "معلوم التوصيل سبعة دينارات لكامل ولايات الجمهورية وداخل في السوم الجملي"
        : "التوصيل مجاني وداخل في السوم الجملي لكامل ولايات الجمهورية",
    delivery_eta_spoken: "ثمانية وأربعين ساعة",
    delivery_address_spoken: "شارع الحبيب بورقيبة تونس",
    inspection_and_exchange_policy:
      "من حق الحريف يحل الكولي ويثبت في السلعة قدام الليفرور قبل الخلاص، والتبديل مضمون",
  };

  const origin =
    request.headers.get("origin") ||
    (request.headers.get("host") ? `https://${request.headers.get("host")}` : "https://13-51-197-151.sslip.io");

  try {
    const initRes = await fetch(`${dograhBaseUrl}/api/v1/public/embed/init`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
      },
      body: JSON.stringify({
        token: embedToken,
        context_variables: contextVariables,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!initRes.ok) {
      const detail = await initRes.text().catch(() => "");
      return NextResponse.json(
        { error: "Failed to start Dograh demo session.", detail: detail.slice(0, 200) },
        { status: 502 },
      );
    }

    const initData = (await initRes.json()) as {
      session_token: string;
      workflow_run_id: number;
      config?: { workflow_id?: number };
    };

    let turnCredentials: {
      username: string;
      password: string;
      ttl: number;
      uris: string[];
    } | null = null;

    try {
      const turnRes = await fetch(
        `${dograhBaseUrl}/api/v1/public/embed/turn-credentials/${encodeURIComponent(initData.session_token)}`,
        {
          headers: { Origin: origin },
          signal: AbortSignal.timeout(5_000),
        },
      );
      if (turnRes.ok) {
        turnCredentials = (await turnRes.json()) as typeof turnCredentials;
      }
    } catch {
      // STUN fallback is fine when TURN is unavailable
    }

    return NextResponse.json({
      dograhBaseUrl,
      sessionToken: initData.session_token,
      workflowRunId: initData.workflow_run_id,
      workflowId: initData.config?.workflow_id ?? 2,
      turnCredentials,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Unable to reach Dograh voice service.",
        detail: error instanceof Error ? error.message : "unknown_error",
      },
      { status: 502 },
    );
  }
}
