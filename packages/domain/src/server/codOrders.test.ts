import { describe, expect, it } from "vitest";

import { DEFAULT_ORDER_CALLING_HOURS } from "@lobbystack/db";
import {
  buildDograhOrderInitialContext,
  isWithinOrderCallingHours,
  nextOrderCallingWindowStart,
} from "./codOrders";

describe("order calling hours (Africa/Tunis)", () => {
  it("recognizes inside vs outside Mon-Sat 09:00-20:00 Africa/Tunis windows", () => {
    // Wednesday 2026-12-02 14:30 UTC+1 (Africa/Tunis) = 13:30 UTC
    const wedAfternoon = new Date("2026-12-02T13:30:00.000Z");
    expect(isWithinOrderCallingHours(wedAfternoon, DEFAULT_ORDER_CALLING_HOURS, "Africa/Tunis")).toBe(true);

    // Wednesday 2026-12-02 21:30 UTC+1 (Africa/Tunis) = 20:30 UTC
    const wedNight = new Date("2026-12-02T20:30:00.000Z");
    expect(isWithinOrderCallingHours(wedNight, DEFAULT_ORDER_CALLING_HOURS, "Africa/Tunis")).toBe(false);

    // Sunday 2026-12-06 12:00 UTC+1 (Africa/Tunis) = 11:00 UTC (Sunday not in Mon-Sat)
    const sunNoon = new Date("2026-12-06T11:00:00.000Z");
    expect(isWithinOrderCallingHours(sunNoon, DEFAULT_ORDER_CALLING_HOURS, "Africa/Tunis")).toBe(false);
  });

  it("computes the next open calling window across nights and Sundays", () => {
    // Wednesday 21:30 Tunis -> Thursday 09:00 Tunis (08:00 UTC)
    const wedNight = new Date("2026-12-02T20:30:00.000Z");
    expect(nextOrderCallingWindowStart(wedNight, DEFAULT_ORDER_CALLING_HOURS, "Africa/Tunis").toISOString()).toBe(
      "2026-12-03T08:00:00.000Z",
    );

    // Sunday 12:00 Tunis -> Monday 09:00 Tunis (08:00 UTC)
    const sunNoon = new Date("2026-12-06T11:00:00.000Z");
    expect(nextOrderCallingWindowStart(sunNoon, DEFAULT_ORDER_CALLING_HOURS, "Africa/Tunis").toISOString()).toBe(
      "2026-12-07T08:00:00.000Z",
    );
  });
});

describe("buildDograhOrderInitialContext", () => {
  it("builds all Workflow #2 v6 variables without any reserved Dograh keys", () => {
    const ctx = buildDograhOrderInitialContext({
      businessId: "11111111-2222-4333-8444-555555555555",
      orderAttemptId: "22222222-3333-4444-8555-666666666666",
      order: {
        externalRef: "CMD-1042",
        customerName: "سي أمين",
        addressLine: "شارع الحبيب بورقيبة",
        city: "سوسة",
        governorate: null,
        itemsJson: [{ name: "سبادري سبور", variant: "كحلة 42", quantity: 1, unitPriceTnd: 89 }],
        productDetails: "متوفرة بالأكحل والأبيض",
        unitPriceTnd: "89.000",
        deliveryFeeTnd: "7.000",
        totalAmount: "96.000",
      },
      settings: {
        storeNameArabic: "متجر الأمانة",
        deliveryFeePolicy: "معلوم التوصيل سبعة دينارات وداخل في السوم الجملي",
        deliveryEtaSpoken: "ثمانية وأربعين ساعة",
        inspectionAndExchangePolicy: "من حق الحريف يحل الكولي قبل الخلاص",
      },
    });

    expect(ctx.order_attempt_id).toBe("22222222-3333-4444-8555-666666666666");
    expect(ctx.business_id).toBe("11111111-2222-4333-8444-555555555555");
    expect(ctx.store_name).toBe("متجر الأمانة");
    expect(ctx.unit_price_tnd).toBe("89");
    expect(ctx.delivery_fee_tnd).toBe("7");
    expect(ctx.order_total_tnd).toBe("96");
    expect(ctx.total_price_spoken).toBe("ستة وتسعين دينار");
    expect(ctx.delivery_address_spoken).toBe("شارع الحبيب بورقيبة سوسة");
    // Ensure zero reserved Dograh context keys
    for (const reserved of ["workflow_run_id", "call_id", "provider", "model_overrides"]) {
      expect(ctx).not.toHaveProperty(reserved);
    }
  });
});
