import { createHmac, timingSafeEqual } from "node:crypto";
import type { CreateOrderInput } from "@lobbystack/domain";

export function verifyHmacSha256Base64(rawBody: string, headerSignature: string | null, secret: string): boolean {
  if (!headerSignature?.trim() || !secret.trim()) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
  const actualBuf = Buffer.from(headerSignature.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

type JsonRecord = Record<string, unknown>;

function asRec(v: unknown): JsonRecord {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as JsonRecord) : {};
}

function asStr(v: unknown): string {
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
}

function asNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function isShopifyCodOrder(payload: JsonRecord): boolean {
  const gateways = Array.isArray(payload.payment_gateway_names)
    ? payload.payment_gateway_names.map((g) => asStr(g).toLowerCase())
    : [];
  const gateway = asStr(payload.gateway).toLowerCase();
  const financialStatus = asStr(payload.financial_status).toLowerCase();

  if (gateways.some((g) => g.includes("cash on delivery") || g.includes("cod") || g.includes("livraison"))) {
    return true;
  }
  if (gateway.includes("cash on delivery") || gateway.includes("cod") || gateway.includes("livraison")) {
    return true;
  }
  return financialStatus === "pending" && gateways.length === 0;
}

export function mapShopifyOrderToCreateInput(payload: JsonRecord): {
  externalEventId: string;
  isCod: boolean;
  input: CreateOrderInput;
} {
  const shipping = asRec(payload.shipping_address);
  const billing = asRec(payload.billing_address);
  const customer = asRec(payload.customer);

  const firstName = asStr(shipping.first_name) || asStr(billing.first_name) || asStr(customer.first_name);
  const lastName = asStr(shipping.last_name) || asStr(billing.last_name) || asStr(customer.last_name);
  const customerName = asStr(shipping.name) || `${firstName} ${lastName}`.trim() || asStr(billing.name) || "Client";

  const phone = asStr(shipping.phone) || asStr(payload.phone) || asStr(billing.phone) || asStr(customer.phone);
  const addressLine = [asStr(shipping.address1), asStr(shipping.address2)].filter(Boolean).join(", ") || asStr(billing.address1);
  const city = asStr(shipping.city) || asStr(billing.city) || null;
  const governorate = asStr(shipping.province) || asStr(billing.province) || null;

  const lineItems = Array.isArray(payload.line_items) ? payload.line_items.map(asRec) : [];
  const productDetails = lineItems
    .map((item) => {
      const qty = Math.max(1, Math.floor(asNum(item.quantity) || 1));
      const title = asStr(item.title) || asStr(item.name);
      return title ? `${qty}x ${title}` : "";
    })
    .filter(Boolean)
    .join(", ");

  const totalQty = lineItems.reduce((sum, item) => sum + Math.max(1, Math.floor(asNum(item.quantity) || 1)), 0) || 1;
  const shippingLines = Array.isArray(payload.shipping_lines) ? payload.shipping_lines.map(asRec) : [];
  const deliveryFeeTnd = shippingLines.reduce((sum, line) => sum + asNum(line.price), 0);
  const totalAmountTnd = asNum(payload.total_price) || asNum(payload.current_total_price);
  const firstUnitPrice = lineItems.length === 1 ? asNum(lineItems[0]?.price) : null;

  const externalRef = asStr(payload.name) || `SHOP-${asStr(payload.order_number) || asStr(payload.id)}`;
  const externalEventId = asStr(payload.id) || externalRef;

  return {
    externalEventId,
    isCod: isShopifyCodOrder(payload),
    input: {
      externalRef,
      storeSource: "shopify",
      customerName,
      phone,
      addressLine: addressLine || null,
      city,
      governorate,
      productDetails: productDetails || null,
      quantity: totalQty,
      unitPriceTnd: firstUnitPrice && firstUnitPrice > 0 ? firstUnitPrice : null,
      deliveryFeeTnd,
      totalAmountTnd,
      notes: asStr(payload.note) || null,
      autoQueueCall: true,
    },
  };
}

export function isWooCommerceCodOrder(payload: JsonRecord): boolean {
  const method = asStr(payload.payment_method).toLowerCase();
  const title = asStr(payload.payment_method_title).toLowerCase();
  return method === "cod" || title.includes("cash on delivery") || title.includes("paiement à la livraison") || title.includes("livraison");
}

export function mapWooCommerceOrderToCreateInput(payload: JsonRecord): {
  externalEventId: string;
  isCod: boolean;
  input: CreateOrderInput;
} {
  const shipping = asRec(payload.shipping);
  const billing = asRec(payload.billing);

  const firstName = asStr(shipping.first_name) || asStr(billing.first_name);
  const lastName = asStr(shipping.last_name) || asStr(billing.last_name);
  const customerName = `${firstName} ${lastName}`.trim() || "Client";

  const phone = asStr(billing.phone) || asStr(shipping.phone);
  const addressLine = [asStr(shipping.address_1) || asStr(billing.address_1), asStr(shipping.address_2) || asStr(billing.address_2)]
    .filter(Boolean)
    .join(", ");
  const city = asStr(shipping.city) || asStr(billing.city) || null;
  const governorate = asStr(shipping.state) || asStr(billing.state) || null;

  const lineItems = Array.isArray(payload.line_items) ? payload.line_items.map(asRec) : [];
  const productDetails = lineItems
    .map((item) => {
      const qty = Math.max(1, Math.floor(asNum(item.quantity) || 1));
      const name = asStr(item.name);
      return name ? `${qty}x ${name}` : "";
    })
    .filter(Boolean)
    .join(", ");

  const totalQty = lineItems.reduce((sum, item) => sum + Math.max(1, Math.floor(asNum(item.quantity) || 1)), 0) || 1;
  const deliveryFeeTnd = asNum(payload.shipping_total);
  const totalAmountTnd = asNum(payload.total);
  const firstUnitPrice = lineItems.length === 1 ? asNum(lineItems[0]?.price) : null;

  const orderNum = asStr(payload.number) || asStr(payload.id);
  const externalRef = `WC-${orderNum}`;

  return {
    externalEventId: asStr(payload.id) || externalRef,
    isCod: isWooCommerceCodOrder(payload),
    input: {
      externalRef,
      storeSource: "woocommerce",
      customerName,
      phone,
      addressLine: addressLine || null,
      city,
      governorate,
      productDetails: productDetails || null,
      quantity: totalQty,
      unitPriceTnd: firstUnitPrice && firstUnitPrice > 0 ? firstUnitPrice : null,
      deliveryFeeTnd,
      totalAmountTnd,
      notes: asStr(payload.customer_note) || null,
      autoQueueCall: true,
    },
  };
}
