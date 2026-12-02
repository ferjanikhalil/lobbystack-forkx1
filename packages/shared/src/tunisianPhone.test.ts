import { describe, expect, it } from "vitest";

import { normalizeArabicDigits, normalizeTunisianPhone } from "./tunisianPhone";

describe("normalizeArabicDigits", () => {
  it("converts Arabic-Indic and Extended Arabic-Indic numerals to ASCII digits", () => {
    expect(normalizeArabicDigits("٢٠١٢٣٤٥٦")).toBe("20123456");
    expect(normalizeArabicDigits("۵۵۱۲۳۴۵۶")).toBe("55123456");
  });
});

describe("normalizeTunisianPhone", () => {
  it("accepts and normalizes valid Tunisian mobile numbers in all common formats", () => {
    for (const input of [
      "20123456",
      "20 123 456",
      "+216 20 123 456",
      "+216-20-123-456",
      "0021620123456",
      "21620123456",
      "\u200e+٢١٦ ٢٠ ١٢٣ ٤٥٦",
    ]) {
      expect(normalizeTunisianPhone(input)).toEqual({
        ok: true,
        e164: "+21620123456",
        national: "20123456",
        lineType: "mobile",
      });
    }
  });

  it("supports Ooredoo (2), MVNO (4), Orange (5), and Tunisie Telecom (9) mobile prefixes", () => {
    for (const n of ["22111222", "41111222", "55111222", "98111222"]) {
      const res = normalizeTunisianPhone(n);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.lineType).toBe("mobile");
        expect(res.e164).toBe(`+216${n}`);
      }
    }
  });

  it("accepts 7x fixed-line numbers with a landline_number warning by default", () => {
    expect(normalizeTunisianPhone("71 234 567")).toEqual({
      ok: true,
      e164: "+21671234567",
      national: "71234567",
      lineType: "landline",
      warning: "landline_number",
    });

    const strictMobile = normalizeTunisianPhone("71 234 567", { allowLandline: false });
    expect(strictMobile.ok).toBe(false);
    if (!strictMobile.ok) {
      expect(strictMobile.errorCode).toBe("invalid_prefix");
    }
  });

  it("rejects empty, wrong-length, foreign country code, and invalid prefix inputs", () => {
    expect(normalizeTunisianPhone("")).toMatchObject({ ok: false, errorCode: "empty_phone" });
    expect(normalizeTunisianPhone("1234567")).toMatchObject({ ok: false, errorCode: "invalid_length" });
    expect(normalizeTunisianPhone("+216201234567")).toMatchObject({ ok: false, errorCode: "invalid_length" });
    expect(normalizeTunisianPhone("+33612345678")).toMatchObject({ ok: false, errorCode: "unsupported_country_code" });
    expect(normalizeTunisianPhone("00212612345678")).toMatchObject({ ok: false, errorCode: "unsupported_country_code" });
    expect(normalizeTunisianPhone("10123456")).toMatchObject({ ok: false, errorCode: "invalid_prefix" });
    expect(normalizeTunisianPhone("80100100")).toMatchObject({ ok: false, errorCode: "invalid_prefix" });
  });
});
