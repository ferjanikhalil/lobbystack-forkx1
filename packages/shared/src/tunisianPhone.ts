/**
 * Tunisian (+216) phone number normalization and validation for COD orders.
 *
 * Accepts local 8-digit forms ("20123456"), international forms ("+216 20 123 456",
 * "00216-20-123-456", "21620123456"), and Arabic-Indic / Eastern Arabic numerals.
 * Always normalizes valid numbers to E.164 "+216XXXXXXXX".
 */

export const DEFAULT_TUNISIAN_MOBILE_PREFIXES = ["2", "4", "5", "9"] as const;
export const TUNISIAN_LANDLINE_PREFIX = "7" as const;

export type TunisianPhoneLineType = "mobile" | "landline";
export type TunisianPhoneErrorCode =
  | "empty_phone"
  | "unsupported_country_code"
  | "invalid_length"
  | "invalid_prefix";

export type TunisianPhoneValidationOptions = {
  /** Single-digit mobile prefixes allowed as mobile numbers (default: 2, 4, 5, 9). */
  mobilePrefixes?: ReadonlyArray<string> | undefined;
  /** Whether fixed-line 7x numbers are accepted with a warning (default: true). */
  allowLandline?: boolean | undefined;
};

export type TunisianPhoneResult =
  | {
      ok: true;
      e164: string;
      national: string;
      lineType: TunisianPhoneLineType;
      warning?: "landline_number";
    }
  | {
      ok: false;
      errorCode: TunisianPhoneErrorCode;
      message: string;
    };

/** Convert Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to ASCII 0-9. */
export function normalizeArabicDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

export function normalizeTunisianPhone(
  rawInput: string | null | undefined,
  options: TunisianPhoneValidationOptions = {},
): TunisianPhoneResult {
  const mobilePrefixes = new Set(options.mobilePrefixes ?? DEFAULT_TUNISIAN_MOBILE_PREFIXES);
  const allowLandline = options.allowLandline ?? true;

  if (rawInput === null || rawInput === undefined) {
    return { ok: false, errorCode: "empty_phone", message: "Phone number is required." };
  }

  // Strip directional formatting marks and whitespace/separators, normalize Arabic digits.
  const cleaned = normalizeArabicDigits(String(rawInput))
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim();

  if (!cleaned) {
    return { ok: false, errorCode: "empty_phone", message: "Phone number is required." };
  }

  const hasLeadingPlus = cleaned.startsWith("+");
  const digits = cleaned.replace(/\D+/g, "");

  if (!digits) {
    return { ok: false, errorCode: "empty_phone", message: "Phone number contains no digits." };
  }

  let national: string;
  if (hasLeadingPlus) {
    if (!digits.startsWith("216")) {
      return {
        ok: false,
        errorCode: "unsupported_country_code",
        message: "Only Tunisian (+216) phone numbers are supported.",
      };
    }
    national = digits.slice(3);
  } else if (digits.startsWith("00216")) {
    national = digits.slice(5);
  } else if (digits.startsWith("00")) {
    return {
      ok: false,
      errorCode: "unsupported_country_code",
      message: "Only Tunisian (+216) phone numbers are supported.",
    };
  } else if (digits.startsWith("216") && digits.length === 11) {
    national = digits.slice(3);
  } else {
    national = digits;
  }

  if (national.length !== 8) {
    return {
      ok: false,
      errorCode: "invalid_length",
      message: `Tunisian phone numbers must have exactly 8 national digits (got ${national.length}).`,
    };
  }

  const firstDigit = national[0]!;
  if (mobilePrefixes.has(firstDigit)) {
    return {
      ok: true,
      e164: `+216${national}`,
      national,
      lineType: "mobile",
    };
  }

  if (firstDigit === TUNISIAN_LANDLINE_PREFIX && allowLandline) {
    return {
      ok: true,
      e164: `+216${national}`,
      national,
      lineType: "landline",
      warning: "landline_number",
    };
  }

  return {
    ok: false,
    errorCode: "invalid_prefix",
    message: `Unsupported Tunisian phone prefix '${firstDigit}'. Expected mobile (${[...mobilePrefixes].join("/")})${allowLandline ? " or landline (7)" : ""}.`,
  };
}
