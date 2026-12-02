import {
  CourierProviderError,
  stripTunisiaPrefix,
  type CourierAdapter,
  type CreateShipmentInput,
  type CreateShipmentResult,
  type TrackingResult,
} from "./types";

export type FirstDeliveryConfig = {
  apiKey: string;
  baseUrl?: string | undefined;
  defaultLocalityId?: number | undefined;
  timeoutMs?: number | undefined;
  fetchImpl?: typeof fetch | undefined;
};

const DEFAULT_BASE_URL = "https://www.firstdeliverygroup.com/api/v2";

export class FirstDeliveryAdapter implements CourierAdapter {
  readonly code = "first_delivery" as const;
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultLocalityId: number | undefined;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: FirstDeliveryConfig) {
    if (!config.apiKey.trim()) {
      throw new CourierProviderError("First Delivery API key is required.", { retryable: false });
    }
    this.apiKey = config.apiKey.trim();
    this.baseUrl = (config.baseUrl?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.defaultLocalityId = config.defaultLocalityId;
    this.timeoutMs = config.timeoutMs ?? 15_000;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    const payload: Record<string, unknown> = {
      recipient_name: input.recipientName,
      recipient_phone: stripTunisiaPrefix(input.recipientPhone),
      ...(input.secondaryPhone ? { recipient_phone_2: stripTunisiaPrefix(input.secondaryPhone) } : {}),
      address: input.address,
      ...(input.city ? { city: input.city } : {}),
      ...(input.governorate ? { governorate: input.governorate } : {}),
      ...(this.defaultLocalityId ? { locality_id: this.defaultLocalityId } : {}),
      cod_amount: Number(input.codAmountTnd.toFixed(3)),
      reference: input.externalRef,
      designation: input.productDetails || `Order ${input.externalRef}`,
      comment: input.notes ?? "",
      nb_piece: input.pieceCount ?? 1,
    };

    const data = await this.requestJson<Record<string, unknown>>("POST", "/create", payload);
    const result = (isRecord(data.result) ? data.result : data) as Record<string, unknown>;
    const trackingNumber =
      asNonEmptyString(result.barCode) ??
      asNonEmptyString(result.barcode) ??
      asNonEmptyString(result.tracking_number) ??
      asNonEmptyString(data.barCode) ??
      asNonEmptyString(data.barcode);

    if (!trackingNumber) {
      throw new CourierProviderError("First Delivery create response did not return a barcode/tracking number.", { retryable: false });
    }

    const labelUrl =
      asNonEmptyString(result.link) ??
      asNonEmptyString(result.label_url) ??
      asNonEmptyString(data.link) ??
      null;

    return {
      courierCode: this.code,
      trackingNumber,
      labelUrl,
      rawResponse: data,
    };
  }

  async cancelShipment(trackingNumber: string): Promise<{ cancelled: boolean }> {
    await this.requestJson("POST", `/cancel`, { barCode: trackingNumber });
    return { cancelled: true };
  }

  async getTracking(trackingNumber: string): Promise<TrackingResult> {
    const data = await this.requestJson<Record<string, unknown>>("POST", `/filter`, { barCode: trackingNumber });
    const result = (isRecord(data.result) ? data.result : data) as Record<string, unknown>;
    const rawStatus = asNonEmptyString(result.state) ?? asNonEmptyString(result.status) ?? "unknown";
    return {
      trackingNumber,
      status: normalizeCourierStatus(rawStatus),
      rawStatus,
    };
  }

  private async requestJson<T>(method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new CourierProviderError(
        `First Delivery network error on ${method} ${path}: ${error instanceof Error ? error.message : String(error)}`,
        { retryable: true },
      );
    }

    const text = await res.text();
    if (!res.ok) {
      throw new CourierProviderError(`First Delivery HTTP ${res.status}: ${text.slice(0, 240)}`, {
        status: res.status,
        retryable: res.status >= 500 || res.status === 429 || res.status === 408,
      });
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new CourierProviderError("First Delivery returned non-JSON response.", { status: res.status, retryable: false });
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeCourierStatus(raw: string): TrackingResult["status"] {
  const s = raw.toLowerCase();
  if (s.includes("livr") || s.includes("deliver")) return "delivered";
  if (s.includes("retour") || s.includes("return")) return "returned";
  if (s.includes("cours") || s.includes("transit") || s.includes("enlev") || s.includes("depot")) return "in_transit";
  if (s.includes("attent") || s.includes("cree") || s.includes("pending") || s.includes("booked")) return "booked";
  return "unknown";
}
