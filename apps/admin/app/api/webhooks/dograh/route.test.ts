import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  selectBusinessId: vi.fn<() => Promise<string | undefined>>(),
  insertProviderEvent: vi.fn<() => Promise<Array<{ id: string }>>>(),
  applyDograhOrderCallOutcome: vi.fn(),
}));

vi.mock("@lobbystack/domain", () => ({
  applyDograhOrderCallOutcome: mocks.applyDograhOrderCallOutcome,
}));

vi.mock("@lobbystack/db", () => ({
  businesses: { id: "businesses.id" },
  providerEvents: { id: "provider_events.id" },
  withDispatcherTransaction: async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              const id = await mocks.selectBusinessId();
              return id ? [{ id }] : [];
            },
          }),
        }),
      }),
    }),
  withBusinessTransaction: async (_db: unknown, _ctx: unknown, fn: (tx: unknown) => Promise<unknown>) =>
    fn({
      insert: () => ({
        values: () => ({
          onConflictDoNothing: () => ({
            returning: () => mocks.insertProviderEvent(),
          }),
        }),
      }),
    }),
}));

vi.mock("@/lib/api-helpers", () => ({
  getDispatcherDatabase: () => ({ db: {} }),
  getWorkerDatabase: () => ({ db: {} }),
}));

import { POST } from "./route";

const TEST_SECRET = "test-dograh-callback-secret-1234567890abcdef";

describe("POST /api/webhooks/dograh", () => {
  const originalSecret = process.env.DOGRAH_CALLBACK_SECRET;

  beforeEach(() => {
    process.env.DOGRAH_CALLBACK_SECRET = TEST_SECRET;
    mocks.selectBusinessId.mockReset();
    mocks.insertProviderEvent.mockReset();
    mocks.applyDograhOrderCallOutcome.mockReset();
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.DOGRAH_CALLBACK_SECRET;
    } else {
      process.env.DOGRAH_CALLBACK_SECRET = originalSecret;
    }
  });

  it("rejects missing or invalid bearer tokens with 401", async () => {
    const resMissing = await POST(
      new Request("http://localhost:13000/api/webhooks/dograh", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ call_id: "101", status: "order_confirmed" }),
      }),
    );
    expect(resMissing.status).toBe(401);

    const resWrong = await POST(
      new Request("http://localhost:13000/api/webhooks/dograh", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer wrong-secret",
        },
        body: JSON.stringify({ call_id: "101", status: "order_confirmed" }),
      }),
    );
    expect(resWrong.status).toBe(401);
  });

  it("maps an unmodified confirmed order to confirmed", async () => {
    const res = await POST(
      new Request("http://localhost:13000/api/webhooks/dograh", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${TEST_SECRET}`,
          "x-dograh-delivery-id": "deliv-101",
        },
        body: JSON.stringify({
          call_id: "101",
          business_id: "none",
          order_attempt_id: "none",
          order_reference: "CMD-1042",
          store_name: "متجر الأمانة",
          customer_name: "سي أمين",
          status: "order_confirmed",
          confirmed_address: "شارع الحبيب بورقيبة سوسة",
          order_modifications: "none",
          final_cod_price_tnd: "96",
          courier_delivery_notes: "none",
          secondary_phone: "none",
          call_duration_seconds: "38",
          recording_url: "https://16-16-35-218.sslip.io/api/v1/public/download/workflow/tok/recording",
          transcript_url: "https://16-16-35-218.sslip.io/api/v1/public/download/workflow/tok/transcript",
        }),
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.accepted).toBe(true);
    expect(body.outcome.orderStatus).toBe("confirmed");
    expect(body.outcome.requiresHumanReview).toBe(false);
    expect(body.outcome.finalCodPriceTnd).toBe("96");
    expect(body.outcome.confirmedAddress).toBe("شارع الحبيب بورقيبة سوسة");
    expect(body.outcome.orderModifications).toBeNull();
  });

  it("maps a confirmed order with modifications to needs_change for human review", async () => {
    const res = await POST(
      new Request("http://localhost:13000/api/webhooks/dograh", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${TEST_SECRET}`,
        },
        body: JSON.stringify({
          call_id: 202,
          business_id: "none",
          order_reference: "CMD-2088",
          status: "order_confirmed",
          confirmed_address: "حي النصر 2 أريانة",
          order_modifications: "Changed quantity from 1 to 3 units",
          final_cod_price_tnd: "135",
          secondary_phone: "+216 55-123-456",
        }),
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.outcome.orderStatus).toBe("needs_change");
    expect(body.outcome.requiresHumanReview).toBe(true);
    expect(body.outcome.finalCodPriceTnd).toBe("135");
    expect(body.outcome.secondaryPhone).toBe("21655123456");
  });

  it("maps declined, do_not_call, wrong_number, callback, and hangup outcomes accurately", async () => {
    const cases = [
      { status: "order_declined", expectedStatus: "declined", suppress: false, retry: false, review: false },
      { status: "do_not_call", expectedStatus: "declined", suppress: true, retry: false, review: false },
      { status: "wrong_number", expectedStatus: "invalid_number", suppress: false, retry: false, review: false },
      { status: "human_handoff_requested", expectedStatus: "needs_review", suppress: false, retry: false, review: true },
      { status: "callback_requested", expectedStatus: "needs_review", suppress: false, retry: false, review: true },
      { status: "user_hangup", expectedStatus: "retry_or_unreachable", suppress: false, retry: true, review: false },
      { status: "no-answer", expectedStatus: "retry_or_unreachable", suppress: false, retry: true, review: false },
    ] as const;

    for (const c of cases) {
      const res = await POST(
        new Request("http://localhost:13000/api/webhooks/dograh", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${TEST_SECRET}`,
          },
          body: JSON.stringify({ call_id: "303", status: c.status }),
        }),
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.outcome.orderStatus).toBe(c.expectedStatus);
      expect(body.outcome.suppressCalls).toBe(c.suppress);
      expect(body.outcome.shouldRetryCall).toBe(c.retry);
      expect(body.outcome.requiresHumanReview).toBe(c.review);
    }
  });

  it("persists scoped business webhooks idempotently and applies order outcome", async () => {
    const businessId = "11111111-2222-4333-8444-555555555555";
    const orderId = "33333333-4444-4555-8666-777777777777";
    mocks.selectBusinessId.mockResolvedValueOnce(businessId);
    mocks.insertProviderEvent.mockResolvedValueOnce([{ id: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee" }]);
    mocks.applyDograhOrderCallOutcome.mockResolvedValueOnce({
      applied: true,
      duplicate: false,
      orderId,
      attemptId: "22222222-3333-4444-8555-666666666666",
      newOrderStatus: "confirmed",
    });

    const res = await POST(
      new Request("http://localhost:13000/api/webhooks/dograh", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${TEST_SECRET}`,
          "x-dograh-delivery-id": "deliv-uuid-999",
        },
        body: JSON.stringify({
          call_id: "999",
          business_id: businessId,
          order_attempt_id: "22222222-3333-4444-8555-666666666666",
          order_reference: "CMD-999",
          status: "order_confirmed",
          confirmed_address: "تونس العاصمة",
          order_modifications: "none",
          final_cod_price_tnd: "59",
        }),
      }),
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.persisted).toBe(true);
    expect(body.duplicate).toBe(false);
    expect(body.orderUpdated).toBe(true);
    expect(body.orderId).toBe(orderId);
    expect(body.newOrderStatus).toBe("confirmed");
    expect(mocks.applyDograhOrderCallOutcome).toHaveBeenCalledTimes(1);
  });
});
