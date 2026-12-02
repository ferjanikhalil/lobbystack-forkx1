export type DograhProviderConfig = {
  baseUrl: string;
  apiKey: string;
  defaultAgentUuid?: string | undefined;
  defaultWorkflowId?: number | undefined;
  timeoutMs?: number | undefined;
  fetchImpl?: typeof fetch | undefined;
};

export type DograhPlaceCallInput = {
  agentUuid?: string | undefined;
  phoneNumber: string;
  initialContext: Record<string, unknown>;
  telephonyConfigurationId?: number | null | undefined;
  fromPhoneNumberId?: number | null | undefined;
};

export type DograhPlaceCallResponse = {
  status: string;
  workflowRunId: number;
  workflowRunName: string;
};

export type DograhWorkflowRunDetail = {
  id: number;
  name: string | null;
  isCompleted: boolean;
  initialContext: Record<string, unknown>;
  gatheredContext: Record<string, unknown>;
  usageInfo: Record<string, unknown>;
  recordingUrl: string | null;
  transcriptUrl: string | null;
  costUsd: number | null;
};

export class DograhProviderError extends Error {
  readonly status: number | null;
  readonly retryable: boolean;
  readonly isConcurrencyLimit: boolean;

  constructor(message: string, options: { status?: number | null; retryable?: boolean; isConcurrencyLimit?: boolean } = {}) {
    super(message);
    this.name = "DograhProviderError";
    this.status = options.status ?? null;
    this.retryable = options.retryable ?? false;
    this.isConcurrencyLimit = options.isConcurrencyLimit ?? false;
  }
}

const DEFAULT_TIMEOUT_MS = 15_000;

export class DograhProvider {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly defaultAgentUuid: string | undefined;
  private readonly defaultWorkflowId: number | undefined;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: DograhProviderConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.apiKey = config.apiKey;
    this.defaultAgentUuid = config.defaultAgentUuid?.trim() || undefined;
    this.defaultWorkflowId = config.defaultWorkflowId;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async placeCall(input: DograhPlaceCallInput): Promise<DograhPlaceCallResponse> {
    const agentUuid = input.agentUuid?.trim() || this.defaultAgentUuid;
    if (!agentUuid) {
      throw new DograhProviderError("Dograh agent UUID is not configured.", { retryable: false });
    }

    const body: Record<string, unknown> = {
      phone_number: input.phoneNumber,
      initial_context: input.initialContext,
      ...(input.telephonyConfigurationId != null ? { telephony_configuration_id: input.telephonyConfigurationId } : {}),
      ...(input.fromPhoneNumberId != null ? { from_phone_number_id: input.fromPhoneNumberId } : {}),
    };

    const data = await this.requestJson<Record<string, unknown>>(
      "POST",
      `/api/v1/public/agent/${encodeURIComponent(agentUuid)}`,
      body,
    );

    const workflowRunId = Number(data.workflow_run_id);
    if (!Number.isInteger(workflowRunId) || workflowRunId <= 0) {
      throw new DograhProviderError("Dograh placeCall response is missing a valid workflow_run_id.", { retryable: false });
    }

    return {
      status: typeof data.status === "string" ? data.status : "initiated",
      workflowRunId,
      workflowRunName: typeof data.workflow_run_name === "string" ? data.workflow_run_name : `WR-${workflowRunId}`,
    };
  }

  async getRun(input: { workflowId?: number | undefined; runId: number }): Promise<DograhWorkflowRunDetail> {
    const workflowId = input.workflowId ?? this.defaultWorkflowId;
    if (!workflowId || !Number.isInteger(workflowId)) {
      throw new DograhProviderError("Dograh workflow ID is not configured.", { retryable: false });
    }

    const data = await this.requestJson<Record<string, unknown>>(
      "GET",
      `/api/v1/workflow/${workflowId}/runs/${input.runId}`,
    );

    const usageInfo = isRecord(data.usage_info) ? data.usage_info : {};
    const costInfo = isRecord(data.cost_info) ? data.cost_info : usageInfo;
    const rawCost = costInfo.total_cost_usd ?? costInfo.cost_usd ?? data.cost_usd;
    const parsedCost = typeof rawCost === "number" && Number.isFinite(rawCost) ? rawCost : null;

    return {
      id: typeof data.id === "number" ? data.id : input.runId,
      name: typeof data.name === "string" ? data.name : null,
      isCompleted: Boolean(data.is_completed),
      initialContext: isRecord(data.initial_context) ? data.initial_context : {},
      gatheredContext: isRecord(data.gathered_context) ? data.gathered_context : {},
      usageInfo,
      recordingUrl: typeof data.recording_url === "string" ? data.recording_url : null,
      transcriptUrl: typeof data.transcript_url === "string" ? data.transcript_url : null,
      costUsd: parsedCost,
    };
  }

  private async requestJson<T>(method: "GET" | "POST", path: string, body?: Record<string, unknown>): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-API-Key": this.apiKey,
    };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method,
        headers,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new DograhProviderError(`Dograh network error on ${method} ${path}: ${message}`, { retryable: true });
    }

    const rawText = await response.text();
    if (!response.ok) {
      const isConcurrencyLimit = response.status === 429;
      const retryable = isConcurrencyLimit || response.status >= 500 || response.status === 408;
      throw new DograhProviderError(
        `Dograh API ${method} ${path} failed with HTTP ${response.status}: ${rawText.slice(0, 240)}`,
        { status: response.status, retryable, isConcurrencyLimit },
      );
    }

    try {
      return JSON.parse(rawText) as T;
    } catch {
      throw new DograhProviderError(`Dograh API ${method} ${path} returned invalid JSON.`, { status: response.status, retryable: false });
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
