import { AramexAdapter } from "./aramexAdapter";
import { CustomWebhookCourierAdapter } from "./customWebhookAdapter";
import { FirstDeliveryAdapter } from "./firstDeliveryAdapter";
import { CourierProviderError, type CourierAdapter, type CourierCode } from "./types";

export * from "./types";
export { FirstDeliveryAdapter, type FirstDeliveryConfig } from "./firstDeliveryAdapter";
export { AramexAdapter, type AramexConfig } from "./aramexAdapter";
export { CustomWebhookCourierAdapter, type CustomWebhookCourierConfig } from "./customWebhookAdapter";

export function createCourierAdapter(
  code: CourierCode | string,
  credentials: Record<string, unknown>,
  config: Record<string, unknown> = {},
  fetchImpl?: typeof fetch,
): CourierAdapter {
  const str = (obj: Record<string, unknown>, key: string): string =>
    typeof obj[key] === "string" ? (obj[key] as string).trim() : "";

  if (code === "first_delivery") {
    const rawLocality = config.defaultLocalityId ?? credentials.defaultLocalityId;
    const defaultLocalityId = rawLocality !== undefined && Number.isFinite(Number(rawLocality)) ? Number(rawLocality) : undefined;
    return new FirstDeliveryAdapter({
      apiKey: str(credentials, "apiKey") || str(credentials, "token"),
      baseUrl: str(config, "baseUrl") || str(credentials, "baseUrl") || undefined,
      defaultLocalityId,
      fetchImpl,
    });
  }

  if (code === "aramex") {
    return new AramexAdapter({
      username: str(credentials, "username"),
      password: str(credentials, "password"),
      accountNumber: str(credentials, "accountNumber"),
      accountPin: str(credentials, "accountPin"),
      accountEntity: str(config, "accountEntity") || str(credentials, "accountEntity") || "TUN",
      accountCountryCode: str(config, "accountCountryCode") || str(credentials, "accountCountryCode") || "TN",
      shipperName: str(config, "shipperName") || undefined,
      shipperCompany: str(config, "shipperCompany") || undefined,
      shipperPhone: str(config, "shipperPhone") || undefined,
      shipperAddress: str(config, "shipperAddress") || undefined,
      shipperCity: str(config, "shipperCity") || undefined,
      sandbox: Boolean(config.sandbox ?? credentials.sandbox),
      fetchImpl,
    });
  }

  if (code === "custom_webhook") {
    return new CustomWebhookCourierAdapter({
      endpointUrl: str(credentials, "endpointUrl") || str(config, "endpointUrl"),
      authToken: str(credentials, "authToken") || str(credentials, "apiKey") || undefined,
      authHeaderName: str(config, "authHeaderName") || undefined,
      fetchImpl,
    });
  }

  throw new CourierProviderError(`Unsupported courier code: ${code}`, { retryable: false });
}
