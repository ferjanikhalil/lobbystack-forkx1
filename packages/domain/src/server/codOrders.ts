import { randomUUID } from "node:crypto";
import { and, count, eq, inArray, isNotNull, lte, or } from "drizzle-orm";
import { DateTime } from "luxon";

import {
  DEFAULT_ORDER_CALLING_HOURS,
  enqueueOutbox,
  orderCallAttempts,
  orders,
  orderVoiceSettings,
  withBusinessTransaction,
  type OrderCallingWindow,
  type OrderItemRecord,
} from "@lobbystack/db";
import type { DograhPlaceCallInput } from "@lobbystack/providers/dograh/dograhProvider";
import { formatTndPriceSpoken } from "@lobbystack/shared";
import type { DomainContext } from "./context";
import { enqueueShipmentBookingInTransaction } from "./codCouriers";
import { enqueueUsageSyncInTransaction, reserveUsageInTransaction } from "./usage";

const TERMINAL_ORDER_STATUSES = new Set([
  "confirmed",
  "declined",
  "cancelled",
  "invalid_number",
  "unreachable",
]);

const TERMINAL_ATTEMPT_STATUSES = new Set([
  "completed",
  "no_answer",
  "busy",
  "voicemail",
  "failed",
  "canceled",
  "error",
]);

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

const NONE_SENTINELS = new Set(["", "none", "null", "undefined"]);

function normalizeOptionalString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  if (NONE_SENTINELS.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

function normalizeOptionalPrice(value: unknown): string | null {
  const raw = normalizeOptionalString(value);
  if (!raw || !/^\d+(?:\.\d+)?$/.test(raw)) return null;
  return Number(raw).toFixed(3);
}

/**
 * Evaluate whether `now` falls inside any configured calling window in `timezone`.
 * Uses ISO weekday (1 = Monday .. 7 = Sunday).
 */
export function isWithinOrderCallingHours(
  now: Date,
  windows: ReadonlyArray<OrderCallingWindow>,
  timezone = "Africa/Tunis",
): boolean {
  if (windows.length === 0) return true;
  const local = DateTime.fromJSDate(now, { zone: timezone });
  if (!local.isValid) return true;
  const minutesSinceMidnight = local.hour * 60 + local.minute;
  return windows.some(
    (w) => w.dayOfWeek === local.weekday && minutesSinceMidnight >= w.startMinutes && minutesSinceMidnight < w.endMinutes,
  );
}

/**
 * Compute the next UTC Date when a calling window opens, searching up to 8 days ahead.
 */
export function nextOrderCallingWindowStart(
  now: Date,
  windows: ReadonlyArray<OrderCallingWindow>,
  timezone = "Africa/Tunis",
): Date {
  if (windows.length === 0) return now;
  const local = DateTime.fromJSDate(now, { zone: timezone });
  if (!local.isValid) return now;

  let earliest: DateTime | null = null;
  for (let dayOffset = 0; dayOffset <= 7; dayOffset += 1) {
    const day = local.plus({ days: dayOffset }).startOf("day");
    for (const w of windows) {
      if (w.dayOfWeek !== day.weekday) continue;
      const start = day.plus({ minutes: w.startMinutes });
      if (start <= local) continue;
      if (!earliest || start < earliest) {
        earliest = start;
      }
    }
    if (earliest) break;
  }
  return earliest ? earliest.toJSDate() : new Date(now.getTime() + 60 * 60_000);
}

function formatItemsSpoken(items: ReadonlyArray<OrderItemRecord>): string {
  if (items.length === 0) return "المنتوج المطلوب";
  return items
    .map((item) => {
      const qtyPrefix = item.quantity > 1 ? `${item.quantity}× ` : "";
      const variant = item.variant ? ` ${item.variant}` : "";
      return `${qtyPrefix}${item.name}${variant}`.trim();
    })
    .join(" و");
}

function formatDigitString(numericValue: string | number | null | undefined, fallback: string): string {
  if (numericValue === null || numericValue === undefined) return fallback;
  const n = Number(numericValue);
  if (!Number.isFinite(n)) return fallback;
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(3)));
}

export function buildDograhOrderInitialContext(input: {
  businessId: string;
  orderAttemptId: string;
  order: {
    externalRef: string;
    customerName: string;
    addressLine: string;
    city: string | null;
    governorate: string | null;
    itemsJson: OrderItemRecord[];
    productDetails: string | null;
    unitPriceTnd: string | null;
    deliveryFeeTnd: string;
    totalAmount: string;
  };
  settings: {
    storeNameArabic: string | null;
    deliveryFeePolicy: string | null;
    deliveryEtaSpoken: string;
    inspectionAndExchangePolicy: string | null;
  };
}): Record<string, string> {
  const deliveryFeeDigits = formatDigitString(input.order.deliveryFeeTnd, "0");
  const totalDigits = formatDigitString(input.order.totalAmount, "0");
  const unitPriceDigits = formatDigitString(
    input.order.unitPriceTnd ?? Math.max(0, Number(totalDigits) - Number(deliveryFeeDigits)),
    totalDigits,
  );
  const addressParts = [input.order.addressLine, input.order.city, input.order.governorate]
    .map((v) => v?.trim())
    .filter((v): v is string => Boolean(v));
  const addressSpoken = addressParts.join(" ");

  return {
    order_attempt_id: input.orderAttemptId,
    business_id: input.businessId,
    store_name: input.settings.storeNameArabic?.trim() || "خدمة الحرفاء",
    order_reference: input.order.externalRef,
    customer_title_and_name: input.order.customerName,
    order_items_spoken: formatItemsSpoken(input.order.itemsJson),
    product_details:
      input.order.productDetails?.trim() ||
      input.order.itemsJson
        .map((i) => i.details)
        .filter(Boolean)
        .join(". ") ||
      "منتوج أصلي ومثبتين فيه قبل التوصيل",
    unit_price_tnd: unitPriceDigits,
    delivery_fee_tnd: deliveryFeeDigits,
    order_total_tnd: totalDigits,
    total_price_spoken: formatTndPriceSpoken(Number(totalDigits)),
    delivery_fee_policy:
      input.settings.deliveryFeePolicy?.trim() ||
      (Number(deliveryFeeDigits) === 0
        ? "التوصيل مجاني وداخل في السوم الجملي لكامل ولايات الجمهورية"
        : `معلوم التوصيل ${formatTndPriceSpoken(Number(deliveryFeeDigits))} وداخل في السوم الجملي`),
    delivery_eta_spoken: input.settings.deliveryEtaSpoken || "ثمانية وأربعين ساعة",
    delivery_address_spoken: addressSpoken,
    inspection_and_exchange_policy:
      input.settings.inspectionAndExchangePolicy?.trim() ||
      "من حق الحريف يحل الكولي ويثبت في السلعة قدام الليفرور قبل الخلاص، والتبديل مضمون بالاتصال على نفس الرقم",
  };
}

export type PrepareOrderCallPlacementResult =
  | { status: "skipped"; reason: string }
  | { status: "deferred"; reason: string; retryAt: Date }
  | {
      status: "ready";
      attemptId: string;
      attemptNumber: number;
      request: DograhPlaceCallInput;
    };

export async function prepareOrderCallPlacement(
  context: DomainContext,
  input: { businessId: string; orderId: string; now?: Date },
): Promise<PrepareOrderCallPlacementResult> {
  const now = input.now ?? new Date();
  return await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, input.orderId), eq(orders.businessId, input.businessId)))
      .limit(1);

    if (!order) return { status: "skipped", reason: "order_not_found" };
    if (order.suppressCalls) return { status: "skipped", reason: "calls_suppressed" };
    if (TERMINAL_ORDER_STATUSES.has(order.status) || order.status === "calling") {
      return { status: "skipped", reason: `order_status_${order.status}` };
    }

    const [settings] = await tx
      .select()
      .from(orderVoiceSettings)
      .where(eq(orderVoiceSettings.businessId, input.businessId))
      .limit(1);

    if (!settings || !settings.enabled) {
      return { status: "skipped", reason: "voice_settings_disabled" };
    }

    if (order.attemptCount >= settings.maxAttempts) {
      await tx
        .update(orders)
        .set({ status: "unreachable", nextRetryAt: null, updatedAt: now })
        .where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));
      return { status: "skipped", reason: "max_attempts_reached" };
    }

    const windows = settings.callingHoursJson.length > 0 ? settings.callingHoursJson : DEFAULT_ORDER_CALLING_HOURS;
    if (!isWithinOrderCallingHours(now, windows, settings.timezone)) {
      const retryAt = nextOrderCallingWindowStart(now, windows, settings.timezone);
      await tx
        .update(orders)
        .set({ status: "queued", nextRetryAt: retryAt, updatedAt: now })
        .where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));
      return { status: "deferred", reason: "outside_calling_hours", retryAt };
    }

    const [activeCalls] = await tx
      .select({ value: count() })
      .from(orderCallAttempts)
      .where(
        and(
          eq(orderCallAttempts.businessId, input.businessId),
          inArray(orderCallAttempts.status, ["placing", "in_progress"]),
        ),
      );
    if ((activeCalls?.value ?? 0) >= settings.concurrencyPerBusiness) {
      const retryAt = new Date(now.getTime() + 2 * 60_000);
      await tx
        .update(orders)
        .set({ status: "queued", nextRetryAt: retryAt, updatedAt: now })
        .where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));
      return { status: "deferred", reason: "business_concurrency_limit", retryAt };
    }

    const attemptId = randomUUID();
    const attemptNumber = order.attemptCount + 1;

    const usageReservation = await reserveUsageInTransaction(tx, {
      businessId: input.businessId,
      usageKind: "outbound_call_attempts",
      sourceKey: `cod-order-attempt:${attemptId}`,
      quantity: 1,
      recordedAt: now,
    });
    if (!usageReservation.allowed) {
      return { status: "skipped", reason: usageReservation.errorCode ?? "usage_limit_reached" };
    }
    if (usageReservation.usageEventId && usageReservation.syncNeeded) {
      await enqueueUsageSyncInTransaction(tx, {
        businessId: input.businessId,
        usageEventId: usageReservation.usageEventId,
      });
    }

    await tx.insert(orderCallAttempts).values({
      id: attemptId,
      businessId: input.businessId,
      orderId: order.id,
      attemptNumber,
      status: "placing",
      dograhAgentId: settings.dograhAgentUuid ?? null,
      placedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await tx
      .update(orders)
      .set({
        status: "calling",
        attemptCount: attemptNumber,
        nextRetryAt: null,
        updatedAt: now,
      })
      .where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));

    const initialContext = buildDograhOrderInitialContext({
      businessId: input.businessId,
      orderAttemptId: attemptId,
      order,
      settings,
    });

    return {
      status: "ready",
      attemptId,
      attemptNumber,
      request: {
        agentUuid: settings.dograhAgentUuid ?? undefined,
        phoneNumber: order.phone,
        initialContext,
        telephonyConfigurationId: settings.telephonyConfigId,
        fromPhoneNumberId: settings.fromPhoneNumberId,
      },
    };
  });
}

export async function recordOrderCallPlaced(
  context: DomainContext,
  input: {
    businessId: string;
    orderId: string;
    attemptId: string;
    dograhRunId: number;
    dograhWorkflowRunName: string;
    now?: Date;
  },
): Promise<void> {
  const now = input.now ?? new Date();
  await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    await tx
      .update(orderCallAttempts)
      .set({
        status: "in_progress",
        dograhRunId: input.dograhRunId,
        dograhWorkflowRunName: input.dograhWorkflowRunName,
        placedAt: now,
        updatedAt: now,
      })
      .where(and(eq(orderCallAttempts.id, input.attemptId), eq(orderCallAttempts.businessId, input.businessId)));
  });
}

export async function recordOrderCallPlacementError(
  context: DomainContext,
  input: {
    businessId: string;
    orderId: string;
    attemptId: string;
    errorText: string;
    retryDelaySeconds?: number | undefined;
    now?: Date;
  },
): Promise<void> {
  const now = input.now ?? new Date();
  await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    const [settings] = await tx
      .select({ maxAttempts: orderVoiceSettings.maxAttempts, retryDelayMinutes: orderVoiceSettings.retryDelayMinutes })
      .from(orderVoiceSettings)
      .where(eq(orderVoiceSettings.businessId, input.businessId))
      .limit(1);

    const [attempt] = await tx
      .update(orderCallAttempts)
      .set({
        status: "failed",
        errorText: input.errorText.slice(0, 500),
        finishedAt: now,
        updatedAt: now,
      })
      .where(and(eq(orderCallAttempts.id, input.attemptId), eq(orderCallAttempts.businessId, input.businessId)))
      .returning({ attemptNumber: orderCallAttempts.attemptNumber });

    const maxAttempts = settings?.maxAttempts ?? 3;
    const retryDelayMs =
      input.retryDelaySeconds !== undefined
        ? input.retryDelaySeconds * 1000
        : (settings?.retryDelayMinutes ?? 60) * 60_000;
    const canRetry = (attempt?.attemptNumber ?? maxAttempts) < maxAttempts;

    await tx
      .update(orders)
      .set({
        status: canRetry ? "pending" : "unreachable",
        nextRetryAt: canRetry ? new Date(now.getTime() + retryDelayMs) : null,
        updatedAt: now,
      })
      .where(and(eq(orders.id, input.orderId), eq(orders.businessId, input.businessId)));
  });
}

export type ApplyDograhOrderCallOutcomeInput = {
  businessId: string;
  orderAttemptId?: string | null | undefined;
  dograhRunId?: number | null | undefined;
  disposition: string;
  confirmedAddress?: string | null | undefined;
  orderModifications?: string | null | undefined;
  finalCodPriceTnd?: string | number | null | undefined;
  courierDeliveryNotes?: string | null | undefined;
  secondaryPhone?: string | null | undefined;
  durationSeconds?: number | null | undefined;
  costUsd?: number | null | undefined;
  recordingUrl?: string | null | undefined;
  transcriptUrl?: string | null | undefined;
  extractedJson?: Record<string, unknown> | undefined;
  now?: Date | undefined;
};

export type ApplyDograhOrderCallOutcomeResult = {
  applied: boolean;
  duplicate: boolean;
  orderId: string | null;
  attemptId: string | null;
  newOrderStatus: string | null;
};

function attemptStatusForDisposition(disposition: string): string {
  if (disposition === "no-answer" || disposition === "no_answer") return "no_answer";
  if (disposition === "busy") return "busy";
  if (disposition === "voicemail" || disposition === "voicemail_detected") return "voicemail";
  if (disposition === "failed" || disposition === "pipeline_error" || disposition === "error") return "failed";
  if (disposition === "canceled" || disposition === "cancelled" || disposition === "system_cancelled") return "canceled";
  return "completed";
}

export async function applyDograhOrderCallOutcome(
  context: DomainContext,
  input: ApplyDograhOrderCallOutcomeInput,
): Promise<ApplyDograhOrderCallOutcomeResult> {
  const now = input.now ?? new Date();
  const disposition = input.disposition.trim().toLowerCase();

  return await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    const attemptCondition =
      input.orderAttemptId && input.dograhRunId
        ? or(eq(orderCallAttempts.id, input.orderAttemptId), eq(orderCallAttempts.dograhRunId, input.dograhRunId))
        : input.orderAttemptId
          ? eq(orderCallAttempts.id, input.orderAttemptId)
          : input.dograhRunId
            ? eq(orderCallAttempts.dograhRunId, input.dograhRunId)
            : undefined;

    if (!attemptCondition) {
      return { applied: false, duplicate: false, orderId: null, attemptId: null, newOrderStatus: null };
    }

    const [attempt] = await tx
      .select()
      .from(orderCallAttempts)
      .where(and(eq(orderCallAttempts.businessId, input.businessId), attemptCondition))
      .limit(1);

    if (!attempt) {
      return { applied: false, duplicate: false, orderId: null, attemptId: null, newOrderStatus: null };
    }

    if (TERMINAL_ATTEMPT_STATUSES.has(attempt.status)) {
      return {
        applied: false,
        duplicate: true,
        orderId: attempt.orderId,
        attemptId: attempt.id,
        newOrderStatus: null,
      };
    }

    const [settings] = await tx
      .select({ maxAttempts: orderVoiceSettings.maxAttempts, retryDelayMinutes: orderVoiceSettings.retryDelayMinutes })
      .from(orderVoiceSettings)
      .where(eq(orderVoiceSettings.businessId, input.businessId))
      .limit(1);

    const confirmedAddress = normalizeOptionalString(input.confirmedAddress);
    const orderModifications = normalizeOptionalString(input.orderModifications);
    const finalCodAmount = normalizeOptionalPrice(input.finalCodPriceTnd);
    const courierNotes = normalizeOptionalString(input.courierDeliveryNotes);
    const secondaryPhone = normalizeOptionalString(input.secondaryPhone)?.replace(/\D+/g, "") || null;
    const recordingUrl = normalizeOptionalString(input.recordingUrl);
    const transcriptUrl = normalizeOptionalString(input.transcriptUrl);

    let newOrderStatus: string;
    let mappedOutcome: string;
    let suppressCalls = false;
    let nextRetryAt: Date | null = null;
    let confirmedAt: Date | null = null;

    if (disposition === "order_confirmed") {
      const hasModification = orderModifications !== null;
      newOrderStatus = hasModification ? "needs_change" : "confirmed";
      mappedOutcome = hasModification ? "needs_change" : "confirmed";
      if (!hasModification) confirmedAt = now;
    } else if (disposition === "already_confirmed") {
      newOrderStatus = "confirmed";
      mappedOutcome = "confirmed";
      confirmedAt = now;
    } else if (disposition === "order_declined") {
      newOrderStatus = "declined";
      mappedOutcome = "declined";
    } else if (disposition === "do_not_call") {
      newOrderStatus = "declined";
      mappedOutcome = "declined";
      suppressCalls = true;
    } else if (disposition === "wrong_number") {
      newOrderStatus = "invalid_number";
      mappedOutcome = "invalid_number";
    } else if (REVIEW_DISPOSITIONS.has(disposition)) {
      newOrderStatus = "needs_review";
      mappedOutcome = "needs_review";
    } else if (RETRYABLE_DISPOSITIONS.has(disposition)) {
      const maxAttempts = settings?.maxAttempts ?? 3;
      const retryDelayMs = (settings?.retryDelayMinutes ?? 60) * 60_000;
      const canRetry = attempt.attemptNumber < maxAttempts;
      newOrderStatus = canRetry ? "pending" : "unreachable";
      mappedOutcome = "retry_or_unreachable";
      nextRetryAt = canRetry ? new Date(now.getTime() + retryDelayMs) : null;
    } else {
      // Unknown disposition NEVER auto-confirms.
      newOrderStatus = "needs_review";
      mappedOutcome = "needs_review";
    }

    await tx
      .update(orderCallAttempts)
      .set({
        status: attemptStatusForDisposition(disposition),
        ...(input.dograhRunId != null && attempt.dograhRunId == null ? { dograhRunId: input.dograhRunId } : {}),
        disposition,
        mappedOutcome,
        ...(input.extractedJson ? { extractedJson: input.extractedJson } : {}),
        ...(recordingUrl ? { recordingUrl } : {}),
        ...(transcriptUrl ? { transcriptUrl } : {}),
        ...(input.durationSeconds != null ? { durationSeconds: input.durationSeconds } : {}),
        ...(input.costUsd != null ? { costUsd: input.costUsd } : {}),
        finishedAt: now,
        updatedAt: now,
      })
      .where(and(eq(orderCallAttempts.id, attempt.id), eq(orderCallAttempts.businessId, input.businessId)));

    await tx
      .update(orders)
      .set({
        status: newOrderStatus,
        ...(confirmedAddress ? { confirmedAddress } : {}),
        ...(finalCodAmount ? { finalCodAmount } : {}),
        ...(courierNotes ? { courierNotes } : {}),
        ...(orderModifications ? { modificationsSummary: orderModifications } : {}),
        ...(secondaryPhone ? { secondaryPhone } : {}),
        ...(suppressCalls ? { suppressCalls: true } : {}),
        ...(confirmedAt ? { confirmedAt } : {}),
        nextRetryAt,
        updatedAt: now,
      })
      .where(and(eq(orders.id, attempt.orderId), eq(orders.businessId, input.businessId)));

    await enqueueOutbox(tx, {
      topic: "realtime.publish",
      businessId: input.businessId,
      aggregateType: "order",
      aggregateId: attempt.orderId,
      dedupeKey: `order-updated:${attempt.orderId}:${attempt.id}:${newOrderStatus}`,
      payload: {
        type: "order.updated",
        entityId: attempt.orderId,
        orderId: attempt.orderId,
        attemptId: attempt.id,
        status: newOrderStatus,
        disposition,
      },
    });

    if (newOrderStatus === "confirmed") {
      await enqueueShipmentBookingInTransaction(tx, input.businessId, attempt.orderId, {
        onlyIfAutoShipEnabled: true,
      });
    }

    return {
      applied: true,
      duplicate: false,
      orderId: attempt.orderId,
      attemptId: attempt.id,
      newOrderStatus,
    };
  });
}

export async function listStaleOrderCallAttempts(
  context: DomainContext,
  input: { businessId: string; staleBefore: Date; limit?: number },
): Promise<Array<{ id: string; orderId: string; dograhRunId: number | null; placedAt: Date | null }>> {
  return await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    return tx
      .select({
        id: orderCallAttempts.id,
        orderId: orderCallAttempts.orderId,
        dograhRunId: orderCallAttempts.dograhRunId,
        placedAt: orderCallAttempts.placedAt,
      })
      .from(orderCallAttempts)
      .where(
        and(
          eq(orderCallAttempts.businessId, input.businessId),
          inArray(orderCallAttempts.status, ["placing", "in_progress"]),
          lte(orderCallAttempts.placedAt, input.staleBefore),
        ),
      )
      .limit(input.limit ?? 50);
  });
}

export async function enqueueDueOrderRetries(
  context: DomainContext,
  input: { businessId: string; now?: Date; limit?: number },
): Promise<number> {
  const now = input.now ?? new Date();
  return await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    const [settings] = await tx
      .select()
      .from(orderVoiceSettings)
      .where(eq(orderVoiceSettings.businessId, input.businessId))
      .limit(1);
    if (!settings || !settings.enabled) return 0;

    const windows = settings.callingHoursJson.length > 0 ? settings.callingHoursJson : DEFAULT_ORDER_CALLING_HOURS;
    if (!isWithinOrderCallingHours(now, windows, settings.timezone)) {
      return 0;
    }

    const dueOrders = await tx
      .select({ id: orders.id, attemptCount: orders.attemptCount })
      .from(orders)
      .where(
        and(
          eq(orders.businessId, input.businessId),
          inArray(orders.status, ["pending", "queued"]),
          eq(orders.suppressCalls, false),
          isNotNull(orders.nextRetryAt),
          lte(orders.nextRetryAt, now),
        ),
      )
      .limit(input.limit ?? 25);

    let queued = 0;
    for (const order of dueOrders) {
      if (order.attemptCount >= settings.maxAttempts) {
        await tx
          .update(orders)
          .set({ status: "unreachable", nextRetryAt: null, updatedAt: now })
          .where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));
        continue;
      }
      const nextAttempt = order.attemptCount + 1;
      await tx
        .update(orders)
        .set({ status: "queued", nextRetryAt: null, updatedAt: now })
        .where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));
      await enqueueOutbox(tx, {
        topic: "order.call.place",
        businessId: input.businessId,
        aggregateType: "order",
        aggregateId: order.id,
        dedupeKey: `order-call-place:${order.id}:attempt:${nextAttempt}`,
        payload: { orderId: order.id },
      });
      queued += 1;
    }
    return queued;
  });
}
