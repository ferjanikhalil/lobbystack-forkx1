/**
 * Converts numeric Tunisian Dinar (TND) amounts into natural Tunisian spoken Arabic
 * words for Dograh Workflow #2 (`total_price_spoken`).
 *
 * Rules aligned with Workflow #2:
 * - Always uses "دينار" (never "مليون" or mixing millimes into dinars).
 * - Uses "ميتين" for 200 and "ألفين" for 2000 for natural Tunisian pronunciation.
 * - Supports optional millimes (3 decimal places, e.g. 59.500 -> "تسعة وخمسين دينار وخمس مية مليم").
 */

const ONES = [
  "صفر",
  "واحد",
  "ثنين",
  "ثلاثة",
  "أربعة",
  "خمسة",
  "ستة",
  "سبعة",
  "ثمانية",
  "تسعة",
] as const;

const TEENS = [
  "عشرة",
  "احداش",
  "ثناش",
  "ثلاثة عشر",
  "أربعة عشر",
  "خمسة عشر",
  "ستة عشر",
  "سبعة عشر",
  "ثمانية عشر",
  "تسعة عشر",
] as const;

const TENS = [
  "",
  "عشرة",
  "عشرين",
  "ثلاثين",
  "أربعين",
  "خمسين",
  "ستين",
  "سبعين",
  "ثمانين",
  "تسعين",
] as const;

const HUNDREDS = [
  "",
  "مية",
  "ميتين",
  "ثلاث مية",
  "أربع مية",
  "خمس مية",
  "ست مية",
  "سبع مية",
  "ثماني مية",
  "تسع مية",
] as const;

function underThousandToTunisianArabic(n: number): string {
  if (n === 0) return ONES[0];

  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rem = n % 100;

  if (h > 0) {
    parts.push(HUNDREDS[h]!);
  }

  if (rem > 0) {
    if (rem < 10) {
      parts.push(ONES[rem]!);
    } else if (rem < 20) {
      parts.push(TEENS[rem - 10]!);
    } else {
      const ones = rem % 10;
      const tens = Math.floor(rem / 10);
      if (ones === 0) {
        parts.push(TENS[tens]!);
      } else {
        parts.push(`${ONES[ones]!} و${TENS[tens]!}`);
      }
    }
  }

  return parts.join(" و");
}

/** Convert a non-negative integer (0..999,999) into Tunisian spoken Arabic words. */
export function integerToTunisianArabic(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 999_999) {
    throw new RangeError(`Expected integer between 0 and 999999, got ${value}.`);
  }
  if (value < 1000) {
    return underThousandToTunisianArabic(value);
  }

  const thousands = Math.floor(value / 1000);
  const rest = value % 1000;

  let thousandPart: string;
  if (thousands === 1) {
    thousandPart = "ألف";
  } else if (thousands === 2) {
    thousandPart = "ألفين";
  } else if (thousands <= 10) {
    thousandPart = `${underThousandToTunisianArabic(thousands)} آلاف`;
  } else {
    thousandPart = `${underThousandToTunisianArabic(thousands)} ألف`;
  }

  if (rest === 0) {
    return thousandPart;
  }
  return `${thousandPart} و${underThousandToTunisianArabic(rest)}`;
}

/**
 * Format a numeric TND amount (number or numeric string) into spoken Tunisian Arabic
 * suitable for Dograh's `total_price_spoken` variable.
 */
export function formatTndPriceSpoken(amount: number | string): string {
  const numeric = typeof amount === "number" ? amount : Number(String(amount).trim().replace(",", "."));
  if (!Number.isFinite(numeric) || numeric < 0 || numeric > 999_999.999) {
    throw new RangeError(`Invalid TND amount: ${String(amount)}`);
  }

  const totalMillimes = Math.round(numeric * 1000);
  const dinars = Math.floor(totalMillimes / 1000);
  const millimes = totalMillimes % 1000;

  if (dinars === 0 && millimes === 0) {
    return "صفر دينار";
  }

  const dinarPhrase =
    dinars === 0
      ? ""
      : dinars === 1
        ? "دينار"
        : dinars === 2
          ? "دينارين"
          : `${integerToTunisianArabic(dinars)} دينار`;

  if (millimes === 0) {
    return dinarPhrase;
  }

  const millimePhrase = `${integerToTunisianArabic(millimes)} مليم`;
  return dinarPhrase ? `${dinarPhrase} و${millimePhrase}` : millimePhrase;
}
