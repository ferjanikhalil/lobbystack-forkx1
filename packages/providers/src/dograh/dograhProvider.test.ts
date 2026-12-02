import { describe, expect, it, vi } from "vitest";

import { DograhProvider, DograhProviderError } from "./dograhProvider";

describe("DograhProvider", () => {
  it("places an outbound call with X-API-Key and returns workflowRunId", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "initiated",
          workflow_run_id: 8123,
          workflow_run_name: "WR-API-8123",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const provider = new DograhProvider({
      baseUrl: "https://16-16-35-218.sslip.io/",
      apiKey: "dgr_test_key",
      defaultAgentUuid: "tunisian-cod-confirmation",
      defaultWorkflowId: 2,
      fetchImpl: fetchMock,
    });

    const result = await provider.placeCall({
      phoneNumber: "+21620123456",
      initialContext: { order_reference: "CMD-1042" },
      telephonyConfigurationId: 1,
      fromPhoneNumberId: 3,
    });

    expect(result).toEqual({
      status: "initiated",
      workflowRunId: 8123,
      workflowRunName: "WR-API-8123",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://16-16-35-218.sslip.io/api/v1/public/agent/tunisian-cod-confirmation");
    expect((init?.headers as Record<string, string>)["X-API-Key"]).toBe("dgr_test_key");
    expect(JSON.parse(String(init?.body))).toEqual({
      phone_number: "+21620123456",
      initial_context: { order_reference: "CMD-1042" },
      telephony_configuration_id: 1,
      from_phone_number_id: 3,
    });
  });

  it("classifies HTTP 429 concurrency limit as retryable with isConcurrencyLimit=true", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Concurrency limit reached" }), { status: 429 }),
    );
    const provider = new DograhProvider({
      baseUrl: "https://16-16-35-218.sslip.io",
      apiKey: "dgr_test_key",
      defaultAgentUuid: "tunisian-cod-confirmation",
      fetchImpl: fetchMock,
    });

    await expect(
      provider.placeCall({ phoneNumber: "+21620123456", initialContext: {} }),
    ).rejects.toMatchObject({
      name: "DograhProviderError",
      status: 429,
      retryable: true,
      isConcurrencyLimit: true,
    } satisfies Partial<DograhProviderError>);
  });

  it("fetches workflow run details for reconciliation", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 170,
          name: "WR-170",
          is_completed: true,
          initial_context: { order_attempt_id: "att-1" },
          gathered_context: { call_disposition: "order_confirmed", final_cod_price_tnd: "96" },
          usage_info: { call_duration_seconds: 34 },
          recording_url: "https://example.test/rec",
          transcript_url: "https://example.test/tr",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const provider = new DograhProvider({
      baseUrl: "https://16-16-35-218.sslip.io",
      apiKey: "dgr_test_key",
      defaultWorkflowId: 2,
      fetchImpl: fetchMock,
    });

    const run = await provider.getRun({ runId: 170 });
    expect(run.isCompleted).toBe(true);
    expect(run.gatheredContext.call_disposition).toBe("order_confirmed");
    expect(run.recordingUrl).toBe("https://example.test/rec");
  });
});
