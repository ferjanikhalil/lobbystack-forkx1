import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

const NONE_SENTINELS = new Set(["", "none", "null", "undefined"]);

function normalizeOptionalField(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (NONE_SENTINELS.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

function normalizeOptionalNumericString(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (NONE_SENTINELS.has(raw.toLowerCase())) return null;
  if (!/^\d+(?:\.\d+)?$/.test(raw)) return null;
  return raw;
}

export const dograhCodWebhookSchema = z.object({
  event: z.string().optional().default("dograh.cod.call_completed"),
  call_id: z.union([z.string(), z.number()]).transform((v) => String(v).trim()),
  workflow_run_name: z.string().optional().nullable(),
  order_attempt_id: z.string().optional().nullable(),
  business_id: z.string().optional().nullable(),
  order_reference: z.string().optional().nullable(),
  store_name: z.string().optional().nullable(),
  customer_name: z.string().optional().nullable(),
  status: z.string().trim().min(1),
  confirmed_address: z.string().optional().nullable(),
  order_modifications: z.string().optional().nullable(),
  final_cod_price_tnd: z.union([z.string(), z.number()]).optional().nullable(),
  courier_delivery_notes: z.string().optional().nullable(),
  secondary_phone: z.string().optional().nullable(),
  call_duration_seconds: z.union([z.string(), z.number()]).optional().nullable(),
  recording_url: z.string().optional().nullable(),
  transcript_url: z.string().optional().nullable(),
});

export type DograhCodWebhookPayload = z.infer<typeof dograhCodWebhookSchema>;

export type CodOrderDecisionStatus =
  | "confirmed"
  | "needs_change"
  | "declined"
  | "invalid_number"
  | "needs_review"
  | "retry_or_unreachable";

export type MappedDograhCodOutcome = {
  disposition: string;
  orderStatus: CodOrderDecisionStatus;
  requiresHumanReview: boolean;
  shouldRetryCall: boolean;
  suppressCalls: boolean;
  alreadyConfirmedPreviously: boolean;
  confirmedAddress: string | null;
  orderModifications: string | null;
  finalCodPriceTnd: string | null;
  courierDeliveryNotes: string | null;
  secondaryPhone: string | null;
  callDurationSeconds: number | null;
  recordingUrl: string | null;
  transcriptUrl: string | null;
};

export function verifyDograhBearerAuth(authorizationHeader: string | null, expectedSecret: string | undefined): boolean {
  const secret = expectedSecret?.trim();
  if (!secret || !authorizationHeader) return false;
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  if (!match?.[1]) return false;
  const providedBytes = Buffer.from(match[1].trim(), "utf8");
  const expectedBytes = Buffer.from(secret, "utf8");
  if (providedBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(providedBytes, expectedBytes);
}

const RETRYABLE_DISPOSITIONS = new Set([
  "user_hangup",
  "user_idle_max_duration_exceeded",
  "system_cancelled",
  "pipeline_error",
  "no-answer",
  "no_answer",
  "busy",
  "failed",
  "canceled",
  "cancelled",
  "error",
  "voicemail",
  "voicemail_detected",
]);

const REVIEW_DISPOSITIONS = new Set([
  "callback_requested",
  "scheduled_future_date",
  "human_handoff_requested",
  "negotiation_in_progress",
]);

export function mapDograhCodWebhookOutcome(payload: DograhCodWebhookPayload): MappedDograhCodOutcome {
  const disposition = payload.status.trim().toLowerCase();
  const confirmedAddress = normalizeOptionalField(payload.confirmed_address);
  const orderModifications = normalizeOptionalField(payload.order_modifications);
  const finalCodPriceTnd = normalizeOptionalNumericString(payload.final_cod_price_tnd);
  const courierDeliveryNotes = normalizeOptionalField(payload.courier_delivery_notes);
  const secondaryPhone = normalizeOptionalField(payload.secondary_phone)?.replace(/\D+/g, "") || null;
  const durationRaw = normalizeOptionalNumericString(payload.call_duration_seconds);
  const callDurationSeconds = durationRaw !== null ? Math.round(Number(durationRaw)) : null;
  const recordingUrl = normalizeOptionalField(payload.recording_url);
  const transcriptUrl = normalizeOptionalField(payload.transcript_url);

  if (disposition === "order_confirmed") {
    const hasModification = orderModifications !== null;
    return {
      disposition,
      orderStatus: hasModification ? "needs_change" : "confirmed",
      requiresHumanReview: hasModification,
      shouldRetryCall: false,
      suppressCalls: false,
      alreadyConfirmedPreviously: false,
      confirmedAddress,
      orderModifications,
      finalCodPriceTnd,
      courierDeliveryNotes,
      secondaryPhone,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  if (disposition === "already_confirmed") {
    return {
      disposition,
      orderStatus: "confirmed",
      requiresHumanReview: false,
      shouldRetryCall: false,
      suppressCalls: false,
      alreadyConfirmedPreviously: true,
      confirmedAddress,
      orderModifications,
      finalCodPriceTnd,
      courierDeliveryNotes,
      secondaryPhone,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  if (disposition === "order_declined") {
    return {
      disposition,
      orderStatus: "declined",
      requiresHumanReview: false,
      shouldRetryCall: false,
      suppressCalls: false,
      alreadyConfirmedPreviously: false,
      confirmedAddress: null,
      orderModifications,
      finalCodPriceTnd: null,
      courierDeliveryNotes,
      secondaryPhone,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  if (disposition === "do_not_call") {
    return {
      disposition,
      orderStatus: "declined",
      requiresHumanReview: false,
      shouldRetryCall: false,
      suppressCalls: true,
      alreadyConfirmedPreviously: false,
      confirmedAddress: null,
      orderModifications: null,
      finalCodPriceTnd: null,
      courierDeliveryNotes,
      secondaryPhone: null,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  if (disposition === "wrong_number") {
    return {
      disposition,
      orderStatus: "invalid_number",
      requiresHumanReview: false,
      shouldRetryCall: false,
      suppressCalls: false,
      alreadyConfirmedPreviously: false,
      confirmedAddress: null,
      orderModifications: null,
      finalCodPriceTnd: null,
      courierDeliveryNotes,
      secondaryPhone: null,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  if (REVIEW_DISPOSITIONS.has(disposition)) {
    return {
      disposition,
      orderStatus: "needs_review",
      requiresHumanReview: true,
      shouldRetryCall: false,
      suppressCalls: false,
      alreadyConfirmedPreviously: false,
      confirmedAddress,
      orderModifications,
      finalCodPriceTnd,
      courierDeliveryNotes,
      secondaryPhone,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  if (RETRYABLE_DISPOSITIONS.has(disposition)) {
    return {
      disposition,
      orderStatus: "retry_or_unreachable",
      requiresHumanReview: false,
      shouldRetryCall: true,
      suppressCalls: false,
      alreadyConfirmedPreviously: false,
      confirmedAddress: null,
      orderModifications,
      finalCodPriceTnd: null,
      courierDeliveryNotes,
      secondaryPhone,
      callDurationSeconds,
      recordingUrl,
      transcriptUrl,
    };
  }

  // Uncertain or unknown speech/disposition outcomes NEVER auto-confirm; escalate to human review.
  return {
    disposition,
    orderStatus: "needs_review",
    requiresHumanReview: true,
    shouldRetryCall: false,
    suppressCalls: false,
    alreadyConfirmedPreviously: false,
    confirmedAddress,
    orderModifications,
    finalCodPriceTnd,
    courierDeliveryNotes,
    secondaryPhone,
    callDurationSeconds,
    recordingUrl,
    transcriptUrl,
  };
}
