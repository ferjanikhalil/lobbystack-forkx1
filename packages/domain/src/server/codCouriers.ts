import { and, desc, eq } from "drizzle-orm";

import {
  courierConnections,
  enqueueOutbox,
  orders,
  orderVoiceSettings,
  withBusinessTransaction,
  type DatabaseTransaction,
} from "@lobbystack/db";
import { COURIER_CODES, SecretBox, type CourierCode } from "@lobbystack/providers";
import type { DomainContext } from "./context";

export type CourierConnectionSummary = {
  id: string;
  courierCode: CourierCode;
  label: string;
  configJson: Record<string, unknown>;
  isDefault: boolean;
  enabled: boolean;
  lastError: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export function createCourierSecretBox(env: Record<string, string | undefined> = process.env): SecretBox {
  const secret =
    env.COURIER_CREDENTIALS_SECRET?.trim() ||
    env.WEBHOOK_SECRET_ENCRYPTION_KEY?.trim() ||
    env.BETTER_AUTH_SECRET?.trim() ||
    "lobbystack-dev-courier-secret-key";
  return new SecretBox(secret);
}

export async function listCourierConnections(
  tx: DatabaseTransaction,
  businessId: string,
): Promise<CourierConnectionSummary[]> {
  const rows = await tx
    .select({
      id: courierConnections.id,
      courierCode: courierConnections.courierCode,
      label: courierConnections.label,
      configJson: courierConnections.configJson,
      isDefault: courierConnections.isDefault,
      enabled: courierConnections.enabled,
      lastError: courierConnections.lastError,
      createdAt: courierConnections.createdAt,
      updatedAt: courierConnections.updatedAt,
    })
    .from(courierConnections)
    .where(eq(courierConnections.businessId, businessId))
    .orderBy(desc(courierConnections.isDefault), desc(courierConnections.createdAt));

  return rows.map((row) => ({
    ...row,
    courierCode: (COURIER_CODES.includes(row.courierCode as CourierCode) ? row.courierCode : "custom_webhook") as CourierCode,
  }));
}

export async function upsertCourierConnection(
  tx: DatabaseTransaction,
  businessId: string,
  input: {
    courierCode: CourierCode;
    label: string;
    credentials: Record<string, unknown>;
    configJson?: Record<string, unknown> | undefined;
    isDefault?: boolean | undefined;
    enabled?: boolean | undefined;
    connectedByUserId?: string | null | undefined;
  },
  secretBox: SecretBox = createCourierSecretBox(),
): Promise<CourierConnectionSummary> {
  const label = input.label.trim();
  if (!label) {
    throw new Error("Courier connection label is required.");
  }

  const encryptedCredentials = secretBox.encrypt(JSON.stringify(input.credentials));
  const isDefault = input.isDefault ?? true;
  const enabled = input.enabled ?? true;
  const now = new Date();

  if (isDefault) {
    await tx
      .update(courierConnections)
      .set({ isDefault: false, updatedAt: now })
      .where(and(eq(courierConnections.businessId, businessId), eq(courierConnections.isDefault, true)));
  }

  const [saved] = await tx
    .insert(courierConnections)
    .values({
      businessId,
      connectedByUserId: input.connectedByUserId ?? null,
      courierCode: input.courierCode,
      label,
      encryptedCredentials,
      configJson: input.configJson ?? {},
      isDefault,
      enabled,
      lastError: null,
    })
    .onConflictDoUpdate({
      target: [courierConnections.businessId, courierConnections.courierCode, courierConnections.label],
      set: {
        encryptedCredentials,
        configJson: input.configJson ?? {},
        isDefault,
        enabled,
        lastError: null,
        updatedAt: now,
      },
    })
    .returning({
      id: courierConnections.id,
      courierCode: courierConnections.courierCode,
      label: courierConnections.label,
      configJson: courierConnections.configJson,
      isDefault: courierConnections.isDefault,
      enabled: courierConnections.enabled,
      lastError: courierConnections.lastError,
      createdAt: courierConnections.createdAt,
      updatedAt: courierConnections.updatedAt,
    });

  return {
    ...saved!,
    courierCode: saved!.courierCode as CourierCode,
  };
}

export async function deleteCourierConnection(
  tx: DatabaseTransaction,
  businessId: string,
  connectionId: string,
): Promise<boolean> {
  const deleted = await tx
    .delete(courierConnections)
    .where(and(eq(courierConnections.id, connectionId), eq(courierConnections.businessId, businessId)))
    .returning({ id: courierConnections.id });
  return deleted.length > 0;
}

export async function enqueueShipmentBookingInTransaction(
  tx: DatabaseTransaction,
  businessId: string,
  orderId: string,
  options?: { onlyIfAutoShipEnabled?: boolean | undefined },
): Promise<boolean> {
  if (options?.onlyIfAutoShipEnabled) {
    const [settings] = await tx
      .select({ autoShipOnConfirm: orderVoiceSettings.autoShipOnConfirm })
      .from(orderVoiceSettings)
      .where(eq(orderVoiceSettings.businessId, businessId))
      .limit(1);
    if (!settings?.autoShipOnConfirm) return false;
  }

  const [conn] = await tx
    .select({ id: courierConnections.id })
    .from(courierConnections)
    .where(and(eq(courierConnections.businessId, businessId), eq(courierConnections.enabled, true)))
    .orderBy(desc(courierConnections.isDefault), desc(courierConnections.createdAt))
    .limit(1);

  if (!conn) return false;

  await enqueueOutbox(tx, {
    topic: "order.shipment.book",
    businessId,
    aggregateType: "order",
    aggregateId: orderId,
    dedupeKey: `order-shipment-book:${orderId}`,
    payload: { orderId, connectionId: conn.id },
  });
  return true;
}

export async function loadOrderAndCourierForBooking(
  context: DomainContext,
  input: { businessId: string; orderId: string; connectionId?: string | undefined },
  secretBox: SecretBox = createCourierSecretBox(),
): Promise<
  | { status: "skipped"; reason: string }
  | {
      status: "ready";
      order: typeof orders.$inferSelect;
      connection: {
        id: string;
        courierCode: CourierCode;
        credentials: Record<string, unknown>;
        configJson: Record<string, unknown>;
      };
    }
> {
  return await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, input.orderId), eq(orders.businessId, input.businessId)))
      .limit(1);

    if (!order) return { status: "skipped" as const, reason: "order_not_found" };
    if (order.status !== "confirmed") return { status: "skipped" as const, reason: "order_not_confirmed" };
    if (order.trackingNumber || order.shipmentStatus === "booked" || order.shipmentStatus === "in_transit" || order.shipmentStatus === "delivered") {
      return { status: "skipped" as const, reason: "already_shipped" };
    }

    const connQuery = input.connectionId
      ? tx
          .select()
          .from(courierConnections)
          .where(and(eq(courierConnections.id, input.connectionId), eq(courierConnections.businessId, input.businessId), eq(courierConnections.enabled, true)))
          .limit(1)
      : tx
          .select()
          .from(courierConnections)
          .where(and(eq(courierConnections.businessId, input.businessId), eq(courierConnections.enabled, true)))
          .orderBy(desc(courierConnections.isDefault), desc(courierConnections.createdAt))
          .limit(1);

    const [conn] = await connQuery;
    if (!conn) return { status: "skipped" as const, reason: "no_enabled_courier" };

    const decrypted = secretBox.decrypt(conn.encryptedCredentials);
    const credentials = JSON.parse(decrypted) as Record<string, unknown>;

    return {
      status: "ready" as const,
      order,
      connection: {
        id: conn.id,
        courierCode: conn.courierCode as CourierCode,
        credentials,
        configJson: conn.configJson,
      },
    };
  });
}

export async function recordOrderShipmentBooked(
  context: DomainContext,
  input: {
    businessId: string;
    orderId: string;
    connectionId: string;
    courierCode: CourierCode;
    trackingNumber: string;
    labelUrl?: string | null | undefined;
  },
): Promise<void> {
  const now = new Date();
  await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    await tx
      .update(orders)
      .set({
        shipmentStatus: "booked",
        courierCode: input.courierCode,
        trackingNumber: input.trackingNumber,
        shippedAt: now,
        ...(input.labelUrl ? { courierNotes: `Label: ${input.labelUrl}` } : {}),
        updatedAt: now,
      })
      .where(and(eq(orders.id, input.orderId), eq(orders.businessId, input.businessId)));

    await tx
      .update(courierConnections)
      .set({ lastError: null, updatedAt: now })
      .where(and(eq(courierConnections.id, input.connectionId), eq(courierConnections.businessId, input.businessId)));

    await enqueueOutbox(tx, {
      topic: "realtime.publish",
      businessId: input.businessId,
      aggregateType: "order",
      aggregateId: input.orderId,
      dedupeKey: `order-shipped-rt:${input.orderId}:${input.trackingNumber}`,
      payload: {
        event: {
          type: "order.updated",
          businessId: input.businessId,
          entityId: input.orderId,
          occurredAt: now.toISOString(),
          data: { shipmentStatus: "booked", trackingNumber: input.trackingNumber },
        },
      },
    });
  });
}

export async function recordOrderShipmentError(
  context: DomainContext,
  input: { businessId: string; connectionId: string; errorText: string },
): Promise<void> {
  await withBusinessTransaction(context.db, { businessId: input.businessId, actorType: "worker" }, async (tx) => {
    await tx
      .update(courierConnections)
      .set({ lastError: input.errorText.slice(0, 500), updatedAt: new Date() })
      .where(and(eq(courierConnections.id, input.connectionId), eq(courierConnections.businessId, input.businessId)));
  });
}
