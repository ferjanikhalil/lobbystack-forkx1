import {
  CourierProviderError,
  type CourierAdapter,
  type CreateShipmentInput,
  type CreateShipmentResult,
  type TrackingResult,
} from "./types";

export type CustomWebhookCourierConfig = {
  endpointUrl: string;
  authToken?: string | undefined;
  authHeaderName?: string | undefined;
  timeoutMs?: number | undefined;
  fetchImpl?: typeof fetch | undefined;
};

/**
 * Universal webhook/REST courier adapter — works out of the box with any Tunisian
 * courier (Droppex, Intigo, Jax Delivery, etc.) via a merchant webhook bridge, n8n, or Make.
 */
export class CustomWebhookCourierAdapter implements CourierAdapter {
  readonly code = "custom_webhook" as const;
  private readonly endpointUrl: string;
  private readonly authToken: string | undefined;
  private readonly authHeaderName: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: CustomWebhookCourierConfig) {
    if (!config.endpointUrl?.trim() || !/^https?:\/\//i.test(config.endpointUrl.trim())) {
      throw new CourierProviderError("Custom courier requires a valid http(s) endpointUrl.", { retryable: false });
    }
    this.endpointUrl = config.endpointUrl.trim();
    this.authToken = config.authToken?.trim() || undefined;
    this.authHeaderName = config.authHeaderName?.trim() || "Authorization";
    this.timeoutMs = config.timeoutMs ?? 15_000;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (this.authToken) {
      headers[this.authHeaderName] =
        this.authHeaderName.toLowerCase() === "authorization" && !/^bearer\s+/i.test(this.authToken)
          ? `Bearer ${this.authToken}`
          : this.authToken;
    }

    let res: Response;
    try {
      res = await this.fetchImpl(this.endpointUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          event: "shipment.create",
          order_id: input.orderId,
          external_ref: input.externalRef,
          recipient_name: input.recipientName,
          recipient_phone: input.recipientPhone,
          secondary_phone: input.secondaryPhone ?? null,
          address: input.address,
          city: input.city ?? null,
          governorate: input.governorate ?? null,
          product_details: input.productDetails ?? null,
          cod_amount_tnd: Number(input.codAmountTnd.toFixed(3)),
          notes: input.notes ?? null,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new CourierProviderError(
        `Custom courier webhook error: ${error instanceof Error ? error.message : String(error)}`,
        { retryable: true },
      );
    }

    const text = await res.text();
    if (!res.ok) {
      throw new CourierProviderError(`Custom courier webhook HTTP ${res.status}: ${text.slice(0, 240)}`, {
        status: res.status,
        retryable: res.status >= 500 || res.status === 429 || res.status === 408,
      });
    }

    let parsed: Record<string, unknown> = {};
    try {
      parsed = text.trim() ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      parsed = {};
    }

    const trackingNumber =
      (typeof parsed.tracking_number === "string" && parsed.tracking_number.trim()) ||
      (typeof parsed.trackingNumber === "string" && parsed.trackingNumber.trim()) ||
      (typeof parsed.barcode === "string" && parsed.barcode.trim()) ||
      `WH-${input.externalRef}`;

    const labelUrl =
      (typeof parsed.label_url === "string" && parsed.label_url.trim()) ||
      (typeof parsed.labelUrl === "string" && parsed.labelUrl.trim()) ||
      null;

    return {
      courierCode: this.code,
      trackingNumber,
      labelUrl,
      rawResponse: parsed,
    };
  }

  async cancelShipment(_trackingNumber: string): Promise<{ cancelled: boolean }> {
    return { cancelled: false };
  }

  async getTracking(trackingNumber: string): Promise<TrackingResult> {
    return { trackingNumber, status: "booked", rawStatus: "booked" };
  }
}
