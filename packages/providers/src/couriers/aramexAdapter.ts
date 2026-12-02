import {
  CourierProviderError,
  type CourierAdapter,
  type CreateShipmentInput,
  type CreateShipmentResult,
  type TrackingResult,
} from "./types";

export type AramexConfig = {
  username: string;
  password: string;
  accountNumber: string;
  accountPin: string;
  accountEntity?: string | undefined;
  accountCountryCode?: string | undefined;
  shipperName?: string | undefined;
  shipperCompany?: string | undefined;
  shipperPhone?: string | undefined;
  shipperAddress?: string | undefined;
  shipperCity?: string | undefined;
  sandbox?: boolean | undefined;
  timeoutMs?: number | undefined;
  fetchImpl?: typeof fetch | undefined;
};

const PROD_SHIPPING_URL = "https://ws.aramex.net/shippingapi.v2/Shipping/Service_1_0.svc/json/CreateShipments";
const DEV_SHIPPING_URL = "https://ws.dev.aramex.net/shippingapi.v2/shipping/service_1_0.svc/json/CreateShipments";
const PROD_TRACKING_URL = "https://ws.aramex.net/shippingapi.v2/Tracking/Service_1_0.svc/json/TrackShipments";
const DEV_TRACKING_URL = "https://ws.dev.aramex.net/shippingapi.v2/Tracking/Service_1_0.svc/json/TrackShipments";

export class AramexAdapter implements CourierAdapter {
  readonly code = "aramex" as const;
  private readonly cfg: AramexConfig;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: AramexConfig) {
    if (!config.username?.trim() || !config.password?.trim() || !config.accountNumber?.trim() || !config.accountPin?.trim()) {
      throw new CourierProviderError("Aramex requires username, password, accountNumber, and accountPin.", { retryable: false });
    }
    this.cfg = config;
    this.timeoutMs = config.timeoutMs ?? 20_000;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  private clientInfo() {
    return {
      UserName: this.cfg.username.trim(),
      Password: this.cfg.password.trim(),
      Version: "v1.0",
      AccountNumber: this.cfg.accountNumber.trim(),
      AccountPin: this.cfg.accountPin.trim(),
      AccountEntity: this.cfg.accountEntity?.trim() || "TUN",
      AccountCountryCode: this.cfg.accountCountryCode?.trim() || "TN",
    };
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    const nowMs = Date.now();
    const country = this.cfg.accountCountryCode?.trim() || "TN";
    const body = {
      ClientInfo: this.clientInfo(),
      Transaction: {
        Reference1: input.externalRef,
        Reference2: input.orderId,
      },
      Shipments: [
        {
          Shipper: {
            Reference1: input.externalRef,
            AccountNumber: this.cfg.accountNumber.trim(),
            PartyAddress: {
              Line1: this.cfg.shipperAddress?.trim() || "Tunis",
              City: this.cfg.shipperCity?.trim() || "Tunis",
              CountryCode: country,
            },
            Contact: {
              PersonName: this.cfg.shipperName?.trim() || "Store Operations",
              CompanyName: this.cfg.shipperCompany?.trim() || "E-Commerce Store",
              PhoneNumber1: this.cfg.shipperPhone?.trim() || "+21600000000",
              CellPhone: this.cfg.shipperPhone?.trim() || "+21600000000",
            },
          },
          Consignee: {
            Reference1: input.externalRef,
            PartyAddress: {
              Line1: input.address || input.city || "Tunisia",
              City: input.city?.trim() || input.governorate?.trim() || "Tunis",
              StateOrProvinceCode: input.governorate?.trim() || "",
              CountryCode: country,
            },
            Contact: {
              PersonName: input.recipientName,
              CompanyName: input.recipientName,
              PhoneNumber1: input.recipientPhone,
              CellPhone: input.secondaryPhone || input.recipientPhone,
            },
          },
          ShippingDateTime: `/Date(${nowMs})/`,
          DueDate: `/Date(${nowMs + 48 * 3600 * 1000})/`,
          Comments: input.notes ?? "",
          Details: {
            ActualWeight: { Unit: "KG", Value: input.weightKg ?? 1 },
            ChargeableWeight: { Unit: "KG", Value: input.weightKg ?? 1 },
            DescriptionOfGoods: input.productDetails || `Order ${input.externalRef}`,
            GoodsOriginCountry: country,
            NumberOfPieces: input.pieceCount ?? 1,
            ProductGroup: "DOM",
            ProductType: "ONP",
            PaymentType: "P",
            CashOnDeliveryAmount: {
              CurrencyCode: "TND",
              Value: Number(input.codAmountTnd.toFixed(3)),
            },
          },
        },
      ],
      LabelInfo: {
        ReportID: 9201,
        ReportType: "URL",
      },
    };

    const url = this.cfg.sandbox ? DEV_SHIPPING_URL : PROD_SHIPPING_URL;
    const data = await this.postJson<Record<string, unknown>>(url, body);

    if (data.HasErrors === true) {
      throw new CourierProviderError(`Aramex rejected shipment: ${JSON.stringify(data.Notifications ?? data).slice(0, 240)}`, {
        retryable: false,
      });
    }

    const list = Array.isArray(data.Shipments) ? data.Shipments : Array.isArray(data.ShipmentResponseList) ? data.ShipmentResponseList : [];
    const first = (list[0] && typeof list[0] === "object" ? list[0] : {}) as Record<string, unknown>;
    const trackingNumber =
      (typeof first.ID === "string" && first.ID.trim()) ||
      (typeof first.ShipmentNumber === "string" && first.ShipmentNumber.trim()) ||
      null;

    if (!trackingNumber) {
      throw new CourierProviderError("Aramex response did not include a ShipmentNumber/ID.", { retryable: false });
    }

    const label = (first.ShipmentLabel && typeof first.ShipmentLabel === "object" ? first.ShipmentLabel : {}) as Record<string, unknown>;
    const labelUrl = typeof label.LabelURL === "string" && label.LabelURL.trim() ? label.LabelURL.trim() : null;

    return {
      courierCode: this.code,
      trackingNumber,
      labelUrl,
      rawResponse: data,
    };
  }

  async cancelShipment(_trackingNumber: string): Promise<{ cancelled: boolean }> {
    // Aramex Tunisia does not expose a generic REST cancel endpoint; cancel via merchant portal.
    return { cancelled: false };
  }

  async getTracking(trackingNumber: string): Promise<TrackingResult> {
    const url = this.cfg.sandbox ? DEV_TRACKING_URL : PROD_TRACKING_URL;
    const data = await this.postJson<Record<string, unknown>>(url, {
      ClientInfo: this.clientInfo(),
      Shipments: [trackingNumber],
      GetLastTrackingUpdateOnly: true,
    });
    const raw = JSON.stringify(data).toLowerCase();
    const status: TrackingResult["status"] = raw.includes("delivered")
      ? "delivered"
      : raw.includes("return")
        ? "returned"
        : raw.includes("transit") || raw.includes("out for delivery")
          ? "in_transit"
          : "booked";
    return { trackingNumber, status, rawStatus: status };
  }

  private async postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new CourierProviderError(
        `Aramex network error: ${error instanceof Error ? error.message : String(error)}`,
        { retryable: true },
      );
    }

    const text = await res.text();
    if (!res.ok) {
      throw new CourierProviderError(`Aramex HTTP ${res.status}: ${text.slice(0, 240)}`, {
        status: res.status,
        retryable: res.status >= 500 || res.status === 429 || res.status === 408,
      });
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new CourierProviderError("Aramex returned non-JSON response.", { status: res.status, retryable: false });
    }
  }
}
