import { randomUUID } from "node:crypto";
import { and, count, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";

import {
  DEFAULT_ORDER_CALLING_HOURS,
  enqueueOutbox,
  orderCallAttempts,
  orderImports,
  orders,
  orderVoiceSettings,
  type DatabaseTransaction,
  type OrderCallingWindow,
  type OrderImportErrorRecord,
  type OrderItemRecord,
} from "@lobbystack/db";
import {
  normalizeTunisianPhone,
  parseCodOrdersCsv,
  type ConfirmedOrderExportRow,
} from "@lobbystack/shared";
import { enqueueShipmentBookingInTransaction } from "./codCouriers";

export type ListOrdersFilter = {
  status?: string | undefined;
  search?: string | undefined;
  from?: Date | undefined;
  to?: Date | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
};

export type OrderSummaryCounts = {
  total: number;
  pending: number;
  calling: number;
  confirmed: number;
  needsReview: number;
  declined: number;
  cancelled: number;
  unreachable: number;
  invalidNumber: number;
};

export type OrderListItem = typeof orders.$inferSelect;
export type OrderAttemptItem = typeof orderCallAttempts.$inferSelect;

export async function listOrders(
  tx: DatabaseTransaction,
  businessId: string,
  filter: ListOrdersFilter = {},
): Promise<{ orders: OrderListItem[]; total: number; counts: OrderSummaryCounts }> {
  const conditions = [eq(orders.businessId, businessId)];

  if (filter.status && filter.status !== "all") {
    if (filter.status === "needs_review_queue") {
      conditions.push(inArray(orders.status, ["needs_review", "needs_change"]));
    } else if (filter.status === "pending_group") {
      conditions.push(inArray(orders.status, ["pending", "queued"]));
    } else {
      conditions.push(eq(orders.status, filter.status));
    }
  }

  if (filter.search?.trim()) {
    const pattern = `%${filter.search.trim()}%`;
    conditions.push(
      or(
        ilike(orders.customerName, pattern),
        ilike(orders.phone, pattern),
        ilike(orders.externalRef, pattern),
        ilike(orders.city, pattern),
      )!,
    );
  }

  if (filter.from) {
    conditions.push(gte(orders.createdAt, filter.from));
  }
  if (filter.to) {
    conditions.push(lte(orders.createdAt, filter.to));
  }

  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 200);
  const offset = Math.max(filter.offset ?? 0, 0);

  const rows = await tx
    .select()
    .from(orders)
    .where(and(...conditions))
    .orderBy(desc(orders.createdAt))
    .limit(limit)
    .offset(offset);

  const totalRow = await tx
    .select({ total: count() })
    .from(orders)
    .where(and(...conditions));

  const statusRows = await tx
    .select({ status: orders.status, cnt: count() })
    .from(orders)
    .where(eq(orders.businessId, businessId))
    .groupBy(orders.status);

  const map = new Map<string, number>();
  for (const row of statusRows) {
    map.set(row.status, Number(row.cnt));
  }

  const counts: OrderSummaryCounts = {
    total: Array.from(map.values()).reduce((sum, n) => sum + n, 0),
    pending: (map.get("pending") ?? 0) + (map.get("queued") ?? 0),
    calling: map.get("calling") ?? 0,
    confirmed: map.get("confirmed") ?? 0,
    needsReview: (map.get("needs_review") ?? 0) + (map.get("needs_change") ?? 0),
    declined: map.get("declined") ?? 0,
    cancelled: map.get("cancelled") ?? 0,
    unreachable: map.get("unreachable") ?? 0,
    invalidNumber: map.get("invalid_number") ?? 0,
  };

  return {
    orders: rows,
    total: Number(totalRow[0]?.total ?? 0),
    counts,
  };
}

export async function getOrderDetail(
  tx: DatabaseTransaction,
  businessId: string,
  orderId: string,
): Promise<{ order: OrderListItem; attempts: OrderAttemptItem[] } | null> {
  const [order] = await tx
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.businessId, businessId)))
    .limit(1);
  if (!order) return null;

  const attempts = await tx
    .select()
    .from(orderCallAttempts)
    .where(and(eq(orderCallAttempts.orderId, orderId), eq(orderCallAttempts.businessId, businessId)))
    .orderBy(desc(orderCallAttempts.attemptNumber), desc(orderCallAttempts.createdAt));

  return { order, attempts };
}

export type CreateOrderInput = {
  externalRef?: string | undefined;
  storeSource?: string | undefined;
  customerName: string;
  phone: string;
  secondaryPhone?: string | null | undefined;
  addressLine?: string | null | undefined;
  city?: string | null | undefined;
  governorate?: string | null | undefined;
  productDetails?: string | null | undefined;
  itemsJson?: OrderItemRecord[] | undefined;
  quantity?: number | undefined;
  unitPriceTnd?: number | null | undefined;
  deliveryFeeTnd?: number | null | undefined;
  totalAmountTnd?: number | null | undefined;
  notes?: string | null | undefined;
  autoQueueCall?: boolean | undefined;
};

function formatDecimal3(value: number | null | undefined): string | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return value.toFixed(3);
}

export async function createOrder(
  tx: DatabaseTransaction,
  businessId: string,
  input: CreateOrderInput,
): Promise<{ order: OrderListItem; queuedCall: boolean; phoneValid: boolean; phoneError: string | null }> {
  const phoneCheck = normalizeTunisianPhone(input.phone);
  const secondaryCheck = input.secondaryPhone ? normalizeTunisianPhone(input.secondaryPhone) : null;

  const quantity = input.quantity && input.quantity >= 1 ? Math.floor(input.quantity) : 1;
  const deliveryFee = input.deliveryFeeTnd ?? 0;
  const unitPrice = input.unitPriceTnd ?? null;
  const computedTotal =
    input.totalAmountTnd !== null && input.totalAmountTnd !== undefined && input.totalAmountTnd > 0
      ? input.totalAmountTnd
      : unitPrice !== null
        ? Math.round((unitPrice * quantity + deliveryFee) * 1000) / 1000
        : 0;

  if (computedTotal <= 0) {
    throw new Error("Order total amount must be greater than 0 TND.");
  }

  const shouldQueue = phoneCheck.ok && input.autoQueueCall !== false;
  const status = !phoneCheck.ok ? "invalid_number" : shouldQueue ? "queued" : "pending";
  const externalRef = input.externalRef?.trim() || `ORD-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;

  const itemsJson: OrderItemRecord[] =
    input.itemsJson && input.itemsJson.length > 0
      ? input.itemsJson
      : input.productDetails?.trim()
        ? [{ name: input.productDetails.trim(), quantity, ...(unitPrice !== null ? { unitPriceTnd: unitPrice } : {}) }]
        : [];

  const [created] = await tx
    .insert(orders)
    .values({
      businessId,
      externalRef,
      storeSource: input.storeSource?.trim() || "manual",
      customerName: input.customerName.trim(),
      phone: phoneCheck.ok ? phoneCheck.e164 : input.phone.trim(),
      secondaryPhone: secondaryCheck?.ok ? secondaryCheck.e164 : null,
      addressLine: input.addressLine?.trim() || "",
      city: input.city?.trim() || null,
      governorate: input.governorate?.trim() || null,
      itemsJson,
      productDetails: input.productDetails?.trim() || null,
      unitPriceTnd: formatDecimal3(unitPrice),
      deliveryFeeTnd: deliveryFee.toFixed(3),
      totalAmount: computedTotal.toFixed(3),
      currency: "TND",
      status,
      notes: !phoneCheck.ok ? `${input.notes ? `${input.notes} | ` : ""}Invalid phone: ${phoneCheck.message}` : input.notes?.trim() || null,
    })
    .returning();

  if (!created) {
    throw new Error("Failed to insert order.");
  }

  if (shouldQueue) {
    await enqueueOutbox(tx, {
      topic: "order.call.place",
      businessId,
      aggregateType: "order",
      aggregateId: created.id,
      dedupeKey: `order-call-place:${created.id}:attempt:1`,
      payload: { orderId: created.id },
    });
  }

  await enqueueOutbox(tx, {
    topic: "realtime.publish",
    businessId,
    aggregateType: "order",
    aggregateId: created.id,
    dedupeKey: `order-created-rt:${created.id}`,
    payload: {
      event: {
        type: "order.updated",
        businessId,
        entityId: created.id,
        occurredAt: new Date().toISOString(),
        data: { status: created.status },
      },
    },
  });

  return {
    order: created,
    queuedCall: shouldQueue,
    phoneValid: phoneCheck.ok,
    phoneError: phoneCheck.ok ? null : phoneCheck.message,
  };
}

export async function importOrdersFromCsv(
  tx: DatabaseTransaction,
  businessId: string,
  input: {
    fileName: string;
    csvText: string;
    uploadedByUserId?: string | null | undefined;
    autoQueueCalls?: boolean | undefined;
  },
): Promise<{
  importId: string;
  totalRows: number;
  importedCount: number;
  errorCount: number;
  errors: OrderImportErrorRecord[];
}> {
  const [settings] = await tx
    .select({ defaultDeliveryFeeTnd: orderVoiceSettings.defaultDeliveryFeeTnd })
    .from(orderVoiceSettings)
    .where(eq(orderVoiceSettings.businessId, businessId))
    .limit(1);

  const defaultFee = settings?.defaultDeliveryFeeTnd ? Number(settings.defaultDeliveryFeeTnd) : 0;
  const parsed = parseCodOrdersCsv(input.csvText, {
    defaultDeliveryFeeTnd: Number.isFinite(defaultFee) ? defaultFee : 0,
    refPrefix: `CSV-${Date.now().toString(36).toUpperCase().slice(-4)}`,
  });

  const errors: OrderImportErrorRecord[] = [];
  let importedCount = 0;

  for (const row of parsed.rows) {
    if (row.errors.length > 0 || !row.normalizedPhone) {
      errors.push({
        row: row.rowNumber,
        field: row.phoneValid ? "row" : "phone",
        message: row.errors.join("; "),
      });
      continue;
    }

    try {
      await createOrder(tx, businessId, {
        externalRef: row.externalRef,
        storeSource: "csv",
        customerName: row.customerName,
        phone: row.normalizedPhone,
        addressLine: row.addressLine,
        city: row.city,
        governorate: row.governorate,
        productDetails: row.productDetails,
        quantity: row.quantity,
        unitPriceTnd: row.unitPriceTnd,
        deliveryFeeTnd: row.deliveryFeeTnd,
        totalAmountTnd: row.totalAmountTnd,
        notes: row.notes,
        autoQueueCall: input.autoQueueCalls !== false,
      });
      importedCount += 1;
    } catch (error) {
      errors.push({
        row: row.rowNumber,
        field: "externalRef",
        message: error instanceof Error ? error.message : "Failed to import order row.",
      });
    }
  }

  const [importRow] = await tx
    .insert(orderImports)
    .values({
      businessId,
      uploadedByUserId: input.uploadedByUserId ?? null,
      fileName: input.fileName.trim() || "orders.csv",
      rowCount: parsed.rows.length,
      okCount: importedCount,
      errorCount: errors.length,
      errorJson: errors.slice(0, 200),
      status: importedCount > 0 ? "completed" : "failed",
    })
    .returning({ id: orderImports.id });

  return {
    importId: importRow!.id,
    totalRows: parsed.rows.length,
    importedCount,
    errorCount: errors.length,
    errors,
  };
}

export async function triggerOrderCallNow(
  tx: DatabaseTransaction,
  businessId: string,
  orderId: string,
): Promise<{ queued: boolean; reason?: string; order?: OrderListItem }> {
  const [order] = await tx
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.businessId, businessId)))
    .limit(1);

  if (!order) return { queued: false, reason: "Order not found." };
  if (order.status === "calling") return { queued: false, reason: "A call is already in progress for this order." };
  if (order.status === "confirmed") return { queued: false, reason: "Order is already confirmed." };
  if (order.status === "cancelled") return { queued: false, reason: "Order is cancelled." };
  if (order.status === "invalid_number") return { queued: false, reason: "Order phone number is invalid." };

  const now = new Date();
  const [updated] = await tx
    .update(orders)
    .set({
      status: "queued",
      suppressCalls: false,
      nextRetryAt: null,
      updatedAt: now,
    })
    .where(and(eq(orders.id, orderId), eq(orders.businessId, businessId)))
    .returning();

  await enqueueOutbox(tx, {
    topic: "order.call.place",
    businessId,
    aggregateType: "order",
    aggregateId: orderId,
    dedupeKey: `order-call-manual:${orderId}:${now.getTime()}`,
    payload: { orderId },
  });

  await enqueueOutbox(tx, {
    topic: "realtime.publish",
    businessId,
    aggregateType: "order",
    aggregateId: orderId,
    dedupeKey: `order-call-manual-rt:${orderId}:${now.getTime()}`,
    payload: {
      event: {
        type: "order.updated",
        businessId,
        entityId: orderId,
        occurredAt: now.toISOString(),
        data: { status: "queued" },
      },
    },
  });

  return { queued: true, ...(updated ? { order: updated } : {}) };
}

export type ManualOrderActionInput = {
  action: "confirm" | "decline" | "cancel" | "recall" | "update";
  confirmedAddress?: string | null | undefined;
  finalCodAmount?: number | string | null | undefined;
  courierNotes?: string | null | undefined;
  notes?: string | null | undefined;
  trackingNumber?: string | null | undefined;
  shipmentStatus?: string | null | undefined;
};

export async function applyManualOrderAction(
  tx: DatabaseTransaction,
  businessId: string,
  orderId: string,
  input: ManualOrderActionInput,
): Promise<OrderListItem | null> {
  const [existing] = await tx
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.businessId, businessId)))
    .limit(1);
  if (!existing) return null;

  if (input.action === "recall") {
    const result = await triggerOrderCallNow(tx, businessId, orderId);
    if (!result.queued) {
      throw new Error(result.reason ?? "Cannot re-call this order.");
    }
    return result.order ?? existing;
  }

  const now = new Date();
  const parsedFinalCod =
    input.finalCodAmount !== undefined && input.finalCodAmount !== null && String(input.finalCodAmount).trim() !== ""
      ? Number(String(input.finalCodAmount).replace(",", "."))
      : null;

  const updates: Partial<typeof orders.$inferInsert> = {
    updatedAt: now,
  };

  if (input.confirmedAddress !== undefined) updates.confirmedAddress = input.confirmedAddress?.trim() || null;
  if (parsedFinalCod !== null && Number.isFinite(parsedFinalCod) && parsedFinalCod > 0) {
    updates.finalCodAmount = parsedFinalCod.toFixed(3);
  }
  if (input.courierNotes !== undefined) updates.courierNotes = input.courierNotes?.trim() || null;
  if (input.notes !== undefined) updates.notes = input.notes?.trim() || null;
  if (input.trackingNumber !== undefined) updates.trackingNumber = input.trackingNumber?.trim() || null;
  if (input.shipmentStatus !== undefined && input.shipmentStatus) updates.shipmentStatus = input.shipmentStatus;

  if (input.action === "confirm") {
    updates.status = "confirmed";
    updates.confirmedAt = now;
    updates.nextRetryAt = null;
    if (!updates.finalCodAmount && !existing.finalCodAmount) {
      updates.finalCodAmount = existing.totalAmount;
    }
    if (!updates.confirmedAddress && !existing.confirmedAddress && existing.addressLine) {
      updates.confirmedAddress = existing.addressLine;
    }
  } else if (input.action === "decline") {
    updates.status = "declined";
    updates.nextRetryAt = null;
  } else if (input.action === "cancel") {
    updates.status = "cancelled";
    updates.suppressCalls = true;
    updates.nextRetryAt = null;
  }

  const [updated] = await tx
    .update(orders)
    .set(updates)
    .where(and(eq(orders.id, orderId), eq(orders.businessId, businessId)))
    .returning();

  if (updated) {
    await enqueueOutbox(tx, {
      topic: "realtime.publish",
      businessId,
      aggregateType: "order",
      aggregateId: orderId,
      dedupeKey: `order-manual-action-rt:${orderId}:${now.getTime()}`,
      payload: {
        event: {
          type: "order.updated",
          businessId,
          entityId: orderId,
          occurredAt: now.toISOString(),
          data: { status: updated.status },
        },
      },
    });
    if (updated.status === "confirmed" && input.action === "confirm") {
      await enqueueShipmentBookingInTransaction(tx, businessId, orderId, {
        onlyIfAutoShipEnabled: true,
      });
    }
  }

  return updated ?? null;
}

export type OrderVoiceSettingsDto = {
  enabled: boolean;
  dograhAgentUuid: string | null;
  storeNameArabic: string | null;
  defaultDeliveryFeeTnd: string;
  timezone: string;
  callingHoursJson: OrderCallingWindow[];
  maxAttempts: number;
  retryDelayMinutes: number;
  concurrencyPerBusiness: number;
  autoShipOnConfirm: boolean;
};

export async function getOrderVoiceSettings(
  tx: DatabaseTransaction,
  businessId: string,
): Promise<OrderVoiceSettingsDto> {
  const [row] = await tx
    .select()
    .from(orderVoiceSettings)
    .where(eq(orderVoiceSettings.businessId, businessId))
    .limit(1);

  if (!row) {
    return {
      enabled: false,
      dograhAgentUuid: "tunisian-cod-confirmation",
      storeNameArabic: null,
      defaultDeliveryFeeTnd: "7.000",
      timezone: "Africa/Tunis",
      callingHoursJson: DEFAULT_ORDER_CALLING_HOURS,
      maxAttempts: 3,
      retryDelayMinutes: 60,
      concurrencyPerBusiness: 5,
      autoShipOnConfirm: false,
    };
  }

  return {
    enabled: row.enabled,
    dograhAgentUuid: row.dograhAgentUuid,
    storeNameArabic: row.storeNameArabic,
    defaultDeliveryFeeTnd: row.defaultDeliveryFeeTnd,
    timezone: row.timezone,
    callingHoursJson: row.callingHoursJson.length > 0 ? row.callingHoursJson : DEFAULT_ORDER_CALLING_HOURS,
    maxAttempts: row.maxAttempts,
    retryDelayMinutes: row.retryDelayMinutes,
    concurrencyPerBusiness: row.concurrencyPerBusiness,
    autoShipOnConfirm: row.autoShipOnConfirm,
  };
}

export async function upsertOrderVoiceSettings(
  tx: DatabaseTransaction,
  businessId: string,
  input: Partial<OrderVoiceSettingsDto>,
): Promise<OrderVoiceSettingsDto> {
  const current = await getOrderVoiceSettings(tx, businessId);
  const next: OrderVoiceSettingsDto = {
    enabled: input.enabled ?? current.enabled,
    dograhAgentUuid: input.dograhAgentUuid !== undefined ? input.dograhAgentUuid?.trim() || null : current.dograhAgentUuid,
    storeNameArabic: input.storeNameArabic !== undefined ? input.storeNameArabic?.trim() || null : current.storeNameArabic,
    defaultDeliveryFeeTnd:
      input.defaultDeliveryFeeTnd !== undefined && Number.isFinite(Number(input.defaultDeliveryFeeTnd))
        ? Math.max(0, Number(input.defaultDeliveryFeeTnd)).toFixed(3)
        : current.defaultDeliveryFeeTnd,
    timezone: input.timezone?.trim() || current.timezone,
    callingHoursJson:
      input.callingHoursJson && input.callingHoursJson.length > 0 ? input.callingHoursJson : current.callingHoursJson,
    maxAttempts:
      input.maxAttempts !== undefined ? Math.min(Math.max(Math.floor(input.maxAttempts), 1), 10) : current.maxAttempts,
    retryDelayMinutes:
      input.retryDelayMinutes !== undefined
        ? Math.min(Math.max(Math.floor(input.retryDelayMinutes), 5), 1440)
        : current.retryDelayMinutes,
    concurrencyPerBusiness:
      input.concurrencyPerBusiness !== undefined
        ? Math.min(Math.max(Math.floor(input.concurrencyPerBusiness), 1), 50)
        : current.concurrencyPerBusiness,
    autoShipOnConfirm: input.autoShipOnConfirm ?? current.autoShipOnConfirm,
  };

  await tx
    .insert(orderVoiceSettings)
    .values({
      businessId,
      ...next,
    })
    .onConflictDoUpdate({
      target: orderVoiceSettings.businessId,
      set: {
        ...next,
        updatedAt: new Date(),
      },
    });

  return next;
}

export type CodAnalyticsSummary = {
  days: number;
  totalOrders: number;
  confirmedOrders: number;
  declinedOrders: number;
  cancelledOrders: number;
  needsReviewOrders: number;
  pendingOrders: number;
  unreachableOrders: number;
  invalidNumberOrders: number;
  shippedOrders: number;
  totalCallAttempts: number;
  answeredCallAttempts: number;
  answerRatePct: number;
  confirmationRatePct: number;
  cancellationRatePct: number;
  confirmedToShippedRatePct: number;
  confirmedCodTotalTnd: number;
  totalCallCostUsd: number;
};

export async function getCodAnalytics(
  tx: DatabaseTransaction,
  businessId: string,
  days = 30,
): Promise<CodAnalyticsSummary> {
  const safeDays = Math.min(Math.max(Math.floor(days), 1), 365);
  const since = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000);

  const [orderStats] = await tx
    .select({
      totalOrders: count(),
      confirmedOrders: sql<number>`count(*) filter (where ${orders.status} = 'confirmed')`,
      declinedOrders: sql<number>`count(*) filter (where ${orders.status} = 'declined')`,
      cancelledOrders: sql<number>`count(*) filter (where ${orders.status} = 'cancelled')`,
      needsReviewOrders: sql<number>`count(*) filter (where ${orders.status} in ('needs_review', 'needs_change'))`,
      pendingOrders: sql<number>`count(*) filter (where ${orders.status} in ('pending', 'queued', 'calling'))`,
      unreachableOrders: sql<number>`count(*) filter (where ${orders.status} = 'unreachable')`,
      invalidNumberOrders: sql<number>`count(*) filter (where ${orders.status} = 'invalid_number')`,
      shippedOrders: sql<number>`count(*) filter (where ${orders.status} = 'confirmed' and ${orders.shipmentStatus} in ('booked', 'in_transit', 'delivered'))`,
      confirmedCodTotalTnd: sql<number>`coalesce(sum(case when ${orders.status} = 'confirmed' then coalesce(${orders.finalCodAmount}, ${orders.totalAmount}) else 0 end), 0)`,
    })
    .from(orders)
    .where(and(eq(orders.businessId, businessId), gte(orders.createdAt, since)));

  const [attemptStats] = await tx
    .select({
      totalCallAttempts: count(),
      answeredCallAttempts: sql<number>`count(*) filter (where ${orderCallAttempts.status} = 'completed')`,
      totalCallCostUsd: sql<number>`coalesce(sum(${orderCallAttempts.costUsd}), 0)`,
    })
    .from(orderCallAttempts)
    .where(and(eq(orderCallAttempts.businessId, businessId), gte(orderCallAttempts.createdAt, since)));

  const totalOrders = Number(orderStats?.totalOrders ?? 0);
  const confirmedOrders = Number(orderStats?.confirmedOrders ?? 0);
  const declinedOrders = Number(orderStats?.declinedOrders ?? 0);
  const cancelledOrders = Number(orderStats?.cancelledOrders ?? 0);
  const shippedOrders = Number(orderStats?.shippedOrders ?? 0);
  const totalCallAttempts = Number(attemptStats?.totalCallAttempts ?? 0);
  const answeredCallAttempts = Number(attemptStats?.answeredCallAttempts ?? 0);

  const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

  return {
    days: safeDays,
    totalOrders,
    confirmedOrders,
    declinedOrders,
    cancelledOrders,
    needsReviewOrders: Number(orderStats?.needsReviewOrders ?? 0),
    pendingOrders: Number(orderStats?.pendingOrders ?? 0),
    unreachableOrders: Number(orderStats?.unreachableOrders ?? 0),
    invalidNumberOrders: Number(orderStats?.invalidNumberOrders ?? 0),
    shippedOrders,
    totalCallAttempts,
    answeredCallAttempts,
    answerRatePct: pct(answeredCallAttempts, totalCallAttempts),
    confirmationRatePct: pct(confirmedOrders, totalOrders),
    cancellationRatePct: pct(declinedOrders + cancelledOrders, totalOrders),
    confirmedToShippedRatePct: pct(shippedOrders, confirmedOrders),
    confirmedCodTotalTnd: Math.round(Number(orderStats?.confirmedCodTotalTnd ?? 0) * 1000) / 1000,
    totalCallCostUsd: Math.round(Number(attemptStats?.totalCallCostUsd ?? 0) * 10000) / 10000,
  };
}

export async function exportConfirmedOrdersRows(
  tx: DatabaseTransaction,
  businessId: string,
  filter?: { from?: Date | undefined; to?: Date | undefined },
): Promise<ConfirmedOrderExportRow[]> {
  const conditions = [eq(orders.businessId, businessId), eq(orders.status, "confirmed")];
  if (filter?.from) conditions.push(gte(orders.confirmedAt, filter.from));
  if (filter?.to) conditions.push(lte(orders.confirmedAt, filter.to));

  const rows = await tx
    .select()
    .from(orders)
    .where(and(...conditions))
    .orderBy(desc(orders.confirmedAt), desc(orders.createdAt))
    .limit(5000);

  return rows.map((row) => ({
    externalRef: row.externalRef,
    customerName: row.customerName,
    phone: row.phone,
    secondaryPhone: row.secondaryPhone,
    address: row.confirmedAddress ?? row.addressLine,
    city: row.city,
    governorate: row.governorate,
    productDetails: row.productDetails,
    finalCodAmount: row.finalCodAmount ?? row.totalAmount,
    courierNotes: row.courierNotes ?? row.notes,
    trackingNumber: row.trackingNumber,
    confirmedAt: row.confirmedAt ? row.confirmedAt.toISOString() : null,
  }));
}
