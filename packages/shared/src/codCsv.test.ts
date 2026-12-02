import { describe, expect, it } from "vitest";
import { formatConfirmedOrdersCsv, isCodModeEnabled, parseCodOrdersCsv } from "./codCsv";

describe("codCsv", () => {
  it("parses French semicolon CSV with Tunisian phone normalization and formula fallback", () => {
    const csv = [
      "Ref;Nom;Téléphone;Adresse;Ville;Produit;Quantité;Prix_unitaire;Frais_livraison",
      "CMD-101;Amine Ben Ali;20 123 456;12 Rue de la Liberté;Tunis;Montre Sport;2;45;7",
      "CMD-102;Sami Trabelsi;12345;Avenue Bourguiba;Sfax;Casque;1;80;7",
    ].join("\n");

    const parsed = parseCodOrdersCsv(csv);
    expect(parsed.delimiter).toBe(";");
    expect(parsed.validCount).toBe(1);
    expect(parsed.invalidCount).toBe(1);

    expect(parsed.rows[0]).toMatchObject({
      externalRef: "CMD-101",
      customerName: "Amine Ben Ali",
      normalizedPhone: "+21620123456",
      phoneValid: true,
      quantity: 2,
      unitPriceTnd: 45,
      deliveryFeeTnd: 7,
      totalAmountTnd: 97,
      errors: [],
    });

    expect(parsed.rows[1]?.phoneValid).toBe(false);
    expect(parsed.rows[1]?.errors.length).toBeGreaterThan(0);
  });

  it("formats confirmed orders CSV with UTF-8 BOM and neutralizes formula injection", () => {
    const csv = formatConfirmedOrdersCsv([
      {
        externalRef: "CMD-101",
        customerName: "=SUM(A1:A2)",
        phone: "+21620123456",
        secondaryPhone: null,
        address: "12 Rue, Tunis",
        city: "Tunis",
        governorate: "Tunis",
        productDetails: "Montre Sport",
        finalCodAmount: "96.000",
        courierNotes: "Appeler avant",
        trackingNumber: null,
        confirmedAt: "2026-12-02T10:00:00.000Z",
      },
    ]);

    expect(csv.startsWith("\uFEFFexternal_ref,")).toBe(true);
    expect(csv).toContain("'=SUM(A1:A2)");
    expect(csv).toContain("+21620123456");
    expect(csv).toContain('"12 Rue, Tunis"');
  });

  it("reads COD_MODE_ENABLED flag accurately", () => {
    expect(isCodModeEnabled({ COD_MODE_ENABLED: "true" })).toBe(true);
    expect(isCodModeEnabled({ COD_MODE_ENABLED: "1" })).toBe(true);
    expect(isCodModeEnabled({ COD_MODE_ENABLED: "false" })).toBe(false);
    expect(isCodModeEnabled({})).toBe(false);
  });
});
