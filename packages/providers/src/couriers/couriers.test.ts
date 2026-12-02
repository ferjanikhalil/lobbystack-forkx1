import { describe, expect, it, vi } from "vitest";
import { createCourierAdapter, FirstDeliveryAdapter, AramexAdapter, CustomWebhookCourierAdapter } from "./index";

describe("Tunisian Courier Adapters", () => {
  const sampleOrder = {
    orderId: "ord-1",
    externalRef: "CMD-1001",
    recipientName: "Amine Ben Ali",
    recipientPhone: "+21620123456",
    address: "12 Rue de la Liberté",
    city: "Tunis",
    governorate: "Tunis",
    productDetails: "Montre Sport",
    codAmountTnd: 96,
    notes: "Appeler 10 min avant",
  };

  it("creates a shipment on First Delivery Group with stripped 8-digit TN phone and Bearer auth", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
      expect(String(url)).toBe("https://www.firstdeliverygroup.com/api/v2/create");
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer fd-secret-key");
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      expect(body.recipient_phone).toBe("20123456");
      expect(body.cod_amount).toBe(96);
      return new Response(JSON.stringify({ result: { barCode: "FD-998877", link: "https://fd.tn/label/998877.pdf" } }), {
        status: 200,
      });
    });

    const adapter = createCourierAdapter("first_delivery", { apiKey: "fd-secret-key" }, {}, fetchMock);
    expect(adapter).toBeInstanceOf(FirstDeliveryAdapter);
    const res = await adapter.createShipment(sampleOrder);
    expect(res.trackingNumber).toBe("FD-998877");
    expect(res.labelUrl).toBe("https://fd.tn/label/998877.pdf");
  });

  it("creates a shipment on Aramex Tunisia JSON API with TND COD amount", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
      expect(String(url)).toContain("ws.dev.aramex.net");
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      const clientInfo = body.ClientInfo as Record<string, unknown>;
      expect(clientInfo.AccountCountryCode).toBe("TN");
      return new Response(
        JSON.stringify({
          HasErrors: false,
          Shipments: [{ ID: "ARX-554433", ShipmentLabel: { LabelURL: "https://aramex.com/label.pdf" } }],
        }),
        { status: 200 },
      );
    });

    const adapter = createCourierAdapter(
      "aramex",
      { username: "u@tn.com", password: "pw", accountNumber: "12345", accountPin: "9999" },
      { sandbox: true },
      fetchMock,
    );
    expect(adapter).toBeInstanceOf(AramexAdapter);
    const res = await adapter.createShipment(sampleOrder);
    expect(res.trackingNumber).toBe("ARX-554433");
    expect(res.labelUrl).toBe("https://aramex.com/label.pdf");
  });

  it("dispatches a shipment to a Custom Webhook courier (Droppex/Intigo/Jax bridge)", async () => {
    const fetchMock = vi.fn<typeof fetch>(async (url, init) => {
      expect(String(url)).toBe("https://hooks.merchant.tn/droppex");
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer hook-tok");
      return new Response(JSON.stringify({ tracking_number: "DRX-771122", label_url: "https://droppex.tn/l.pdf" }), {
        status: 200,
      });
    });

    const adapter = createCourierAdapter(
      "custom_webhook",
      { endpointUrl: "https://hooks.merchant.tn/droppex", authToken: "hook-tok" },
      {},
      fetchMock,
    );
    expect(adapter).toBeInstanceOf(CustomWebhookCourierAdapter);
    const res = await adapter.createShipment(sampleOrder);
    expect(res.trackingNumber).toBe("DRX-771122");
    expect(res.labelUrl).toBe("https://droppex.tn/l.pdf");
  });
});
