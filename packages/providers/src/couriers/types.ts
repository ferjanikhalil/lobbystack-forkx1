export const COURIER_CODES = ["first_delivery", "aramex", "custom_webhook"] as const;
export type CourierCode = (typeof COURIER_CODES)[number];

export type CreateShipmentInput = {
  orderId: string;
  externalRef: string;
  recipientName: string;
  recipientPhone: string;
  secondaryPhone?: string | null | undefined;
  address: string;
  city?: string | null | undefined;
  governorate?: string | null | undefined;
  productDetails?: string | null | undefined;
  codAmountTnd: number;
  notes?: string | null | undefined;
  pieceCount?: number | undefined;
  weightKg?: number | undefined;
};

export type CreateShipmentResult = {
  courierCode: CourierCode;
  trackingNumber: string;
  labelUrl: string | null;
  rawResponse?: Record<string, unknown> | undefined;
};

export type TrackingResult = {
  trackingNumber: string;
  status: "booked" | "in_transit" | "delivered" | "returned" | "unknown";
  rawStatus: string;
};

export interface CourierAdapter {
  readonly code: CourierCode;
  createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult>;
  cancelShipment(trackingNumber: string): Promise<{ cancelled: boolean }>;
  getTracking(trackingNumber: string): Promise<TrackingResult>;
}

export class CourierProviderError extends Error {
  readonly status: number | null;
  readonly retryable: boolean;

  constructor(message: string, options: { status?: number | null; retryable?: boolean } = {}) {
    super(message);
    this.name = "CourierProviderError";
    this.status = options.status ?? null;
    this.retryable = options.retryable ?? false;
  }
}

export function stripTunisiaPrefix(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("216") && digits.length === 11) return digits.slice(3);
  if (digits.startsWith("00216") && digits.length === 13) return digits.slice(5);
  return digits;
}
