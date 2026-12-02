import { describe, expect, it } from "vitest";

import { formatTndPriceSpoken, integerToTunisianArabic } from "./tunisianArabicPrice";

describe("integerToTunisianArabic", () => {
  it("formats key Tunisian spoken integers accurately including 200 and 2000", () => {
    expect(integerToTunisianArabic(0)).toBe("صفر");
    expect(integerToTunisianArabic(7)).toBe("سبعة");
    expect(integerToTunisianArabic(45)).toBe("خمسة وأربعين");
    expect(integerToTunisianArabic(89)).toBe("تسعة وثمانين");
    expect(integerToTunisianArabic(96)).toBe("ستة وتسعين");
    expect(integerToTunisianArabic(100)).toBe("مية");
    expect(integerToTunisianArabic(135)).toBe("مية وخمسة وثلاثين");
    expect(integerToTunisianArabic(200)).toBe("ميتين");
    expect(integerToTunisianArabic(248)).toBe("ميتين وثمانية وأربعين");
    expect(integerToTunisianArabic(318)).toBe("ثلاث مية وثمانية عشر");
    expect(integerToTunisianArabic(1000)).toBe("ألف");
    expect(integerToTunisianArabic(1390)).toBe("ألف وثلاث مية وتسعين");
    expect(integerToTunisianArabic(2000)).toBe("ألفين");
    expect(integerToTunisianArabic(2780)).toBe("ألفين وسبع مية وثمانين");
  });
});

describe("formatTndPriceSpoken", () => {
  it("formats whole TND amounts with دينار and never uses مليون", () => {
    expect(formatTndPriceSpoken(45)).toBe("خمسة وأربعين دينار");
    expect(formatTndPriceSpoken("96.000")).toBe("ستة وتسعين دينار");
    expect(formatTndPriceSpoken(135)).toBe("مية وخمسة وثلاثين دينار");
    expect(formatTndPriceSpoken(318)).toBe("ثلاث مية وثمانية عشر دينار");
    expect(formatTndPriceSpoken(1390)).toBe("ألف وثلاث مية وتسعين دينار");
    expect(formatTndPriceSpoken(1390)).not.toContain("مليون");
  });

  it("formats fractional millime amounts accurately", () => {
    expect(formatTndPriceSpoken(59.5)).toBe("تسعة وخمسين دينار وخمس مية مليم");
    expect(formatTndPriceSpoken("12.250")).toBe("ثناش دينار وميتين وخمسين مليم");
    expect(formatTndPriceSpoken(0.75)).toBe("سبع مية وخمسين مليم");
  });

  it("rejects negative and non-numeric inputs", () => {
    expect(() => formatTndPriceSpoken(-5)).toThrow(RangeError);
    expect(() => formatTndPriceSpoken("abc")).toThrow(RangeError);
  });
});
