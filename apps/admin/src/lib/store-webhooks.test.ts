import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  mapShopifyOrderToCreateInput,
  mapWooCommerceOrderToCreateInput,
  verifyHmacSha256Base64,
} from "./store-webhooks";

describe("store-webhooks", () => {
  it("verifies Shopify / WooCommerce base64 HMAC-SHA256 signatures safely", () => {
    const body = JSON.stringify({ id: 123, total: "96.00" });
    const secret = "whsec_tunisia_cod_test";
    const sig = createHmac("sha256", secret).update(body, "utf8").digest("base64");

    expect(verifyHmacSha256Base64(body, sig, secret)).toBe(true);
    expect(verifyHmacSha256Base64(body, "invalid-sig", secret)).toBe(false);
    expect(verifyHmacSha256Base64(body, null, secret)).toBe(false);
  });

  it("maps a Shopify COD order into a LobbyStack CreateOrderInput", () => {
    const mapped = mapShopifyOrderToCreateInput({
      id: 987654321,
      name: "#1042",
      payment_gateway_names: ["Cash on Delivery (COD)"],
      total_price: "96.00",
      shipping_address: {
        name: "Amine Ben Ali",
        phone: "20 123 456",
        address1: "12 Rue de la Liberté",
        city: "Tunis",
        province: "Tunis",
      },
      line_items: [{ title: "Montre Sport", quantity: 1, price: "89.00" }],
      shipping_lines: [{ price: "7.00" }],
      note: "Appeler après 17h",
    });

    expect(mapped.isCod).toBe(true);
    expect(mapped.input).toMatchObject({
      externalRef: "#1042",
      storeSource: "shopify",
      customerName: "Amine Ben Ali",
      phone: "20 123 456",
      deliveryFeeTnd: 7,
      totalAmountTnd: 96,
      unitPriceTnd: 89,
    });
  });

  it("maps a WooCommerce COD order into a LobbyStack CreateOrderInput", () => {
    const mapped = mapWooCommerceOrderToCreateInput({
      id: 5512,
      number: "5512",
      payment_method: "cod",
      payment_method_title: "Paiement à la livraison",
      total: "127.000",
      shipping_total: "7.000",
      billing: {
        first_name: "Salma",
        last_name: "Gharbi",
        phone: "+21655987654",
        address_1: "Rue des Jasmins",
        city: "Sousse",
        state: "Sousse",
      },
      line_items: [{ name: "Casque Bluetooth", quantity: 1, price: 120 }],
    });

    expect(mapped.isCod).toBe(true);
    expect(mapped.input).toMatchObject({
      externalRef: "WC-5512",
      storeSource: "woocommerce",
      customerName: "Salma Gharbi",
      phone: "+21655987654",
      deliveryFeeTnd: 7,
      totalAmountTnd: 127,
    });
  });
});
