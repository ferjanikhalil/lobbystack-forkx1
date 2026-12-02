import { NextResponse } from "next/server";
import { z } from "zod";

import { getOrderVoiceSettings, upsertOrderVoiceSettings } from "@lobbystack/domain";
import { jsonError } from "@/lib/api-helpers";
import { operatorRoute } from "@/lib/operator-request";

export const dynamic = "force-dynamic";

const callingWindowSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startMinutes: z.number().int().min(0).max(1439),
  endMinutes: z.number().int().min(1).max(1440),
});

const updateSettingsSchema = z.object({
  enabled: z.boolean().optional(),
  dograhAgentUuid: z.string().trim().max(120).nullable().optional(),
  storeNameArabic: z.string().trim().max(160).nullable().optional(),
  defaultDeliveryFeeTnd: z.union([z.number(), z.string()]).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  callingHoursJson: z.array(callingWindowSchema).min(1).max(14).optional(),
  maxAttempts: z.coerce.number().int().min(1).max(10).optional(),
  retryDelayMinutes: z.coerce.number().int().min(5).max(1440).optional(),
  concurrencyPerBusiness: z.coerce.number().int().min(1).max(50).optional(),
  autoShipOnConfirm: z.boolean().optional(),
});

export const GET = operatorRoute(async ({ businessId, transaction }) => {
  const settings = await transaction((tx) => getOrderVoiceSettings(tx, businessId));
  return NextResponse.json({ settings });
});

export const PUT = operatorRoute(async ({ businessId, body, transaction }) => {
  const parsed = updateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    throw jsonError(parsed.error.issues[0]?.message ?? "Invalid settings payload.", 400, "invalid_request");
  }

  const d = parsed.data;
  const settings = await transaction(
    (tx) =>
      upsertOrderVoiceSettings(tx, businessId, {
        ...(d.enabled !== undefined ? { enabled: d.enabled } : {}),
        ...(d.dograhAgentUuid !== undefined ? { dograhAgentUuid: d.dograhAgentUuid } : {}),
        ...(d.storeNameArabic !== undefined ? { storeNameArabic: d.storeNameArabic } : {}),
        ...(d.defaultDeliveryFeeTnd !== undefined ? { defaultDeliveryFeeTnd: String(d.defaultDeliveryFeeTnd) } : {}),
        ...(d.timezone !== undefined ? { timezone: d.timezone } : {}),
        ...(d.callingHoursJson !== undefined ? { callingHoursJson: d.callingHoursJson } : {}),
        ...(d.maxAttempts !== undefined ? { maxAttempts: d.maxAttempts } : {}),
        ...(d.retryDelayMinutes !== undefined ? { retryDelayMinutes: d.retryDelayMinutes } : {}),
        ...(d.concurrencyPerBusiness !== undefined ? { concurrencyPerBusiness: d.concurrencyPerBusiness } : {}),
        ...(d.autoShipOnConfirm !== undefined ? { autoShipOnConfirm: d.autoShipOnConfirm } : {}),
      }),
    { minimumRole: "business_admin" },
  );
  return NextResponse.json({ settings });
});
