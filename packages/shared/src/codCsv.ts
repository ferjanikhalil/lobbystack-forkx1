import { normalizeTunisianPhone } from "./tunisianPhone";

export function isCodModeEnabled(env: Record<string, string | undefined> = process.env): boolean {
  const raw = env.COD_MODE_ENABLED?.trim().toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes";
}

export type ParsedCodCsvRow = {
  rowNumber: number;
  externalRef: string;
  customerName: string;
  rawPhone: string;
  normalizedPhone: string | null;
  phoneValid: boolean;
  phoneError: string | null;
  addressLine: string | null;
  city: string | null;
  governorate: string | null;
  productDetails: string | null;
  quantity: number;
  unitPriceTnd: number | null;
  deliveryFeeTnd: number | null;
  totalAmountTnd: number;
  notes: string | null;
  errors: string[];
};

export type ParsedCodCsvResult = {
  delimiter: "," | ";";
  headers: string[];
  rows: ParsedCodCsvRow[];
  validCount: number;
  invalidCount: number;
};

const HEADER_ALIASES: Record<string, string[]> = {
  externalRef: ["external_ref", "order_ref", "order_reference", "reference", "ref", "order_id", "order_number", "numero", "num", "id", "commande", "n_commande"],
  customerName: ["customer_name", "name", "client", "nom", "nom_client", "full_name", "destinataire", "client_name", "buyer"],
  phone: ["phone", "customer_phone", "telephone", "tel", "mobile", "gsm", "numero_tel", "num_tel", "whatsapp"],
  addressLine: ["address", "address_line", "adresse", "adresse_livraison", "shipping_address", "rue", "street"],
  city: ["city", "ville", "delegation", "commune", "localite"],
  governorate: ["governorate", "gouvernorat", "region", "state", "wilaya", "province"],
  productDetails: ["product", "product_details", "product_name", "produit", "produits", "article", "articles", "items", "item", "description"],
  quantity: ["quantity", "qty", "quantite", "qte", "nb", "pieces"],
  unitPriceTnd: ["unit_price", "unit_price_tnd", "prix_unitaire", "prix_u"],
  deliveryFeeTnd: ["delivery_fee", "delivery_fee_tnd", "shipping", "shipping_fee", "frais_livraison", "livraison", "frais"],
  totalAmountTnd: ["total", "total_amount", "total_tnd", "cod_amount", "cod", "prix", "price", "montant", "montant_cod", "amount"],
  notes: ["notes", "note", "remarque", "remarques", "commentaire", "comment", "courier_notes"],
};

function normalizeHeaderKey(header: string): string {
  return header
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function detectDelimiter(firstLine: string): "," | ";" {
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;
  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ",") commas += 1;
    else if (!inQuotes && ch === ";") semicolons += 1;
  }
  return semicolons > commas ? ";" : ",";
}

function parseCsvLines(text: string, delimiter: "," | ";"): string[][] {
  const cleaned = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\r") {
      if (cleaned[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function parseNumberCell(raw: string | undefined): number | null {
  if (!raw) return null;
  const normalized = raw
    .replace(/tnd|dt|dinars?/gi, "")
    .replace(/\s+/g, "")
    .replace(",", ".")
    .trim();
  if (!normalized) return null;
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function resolveFieldIndex(normalizedHeaders: string[], field: keyof typeof HEADER_ALIASES): number {
  const aliases = HEADER_ALIASES[field] ?? [];
  for (const alias of aliases) {
    const idx = normalizedHeaders.indexOf(alias);
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseCodOrdersCsv(csvText: string, options?: { defaultDeliveryFeeTnd?: number; refPrefix?: string }): ParsedCodCsvResult {
  const trimmed = csvText.replace(/^\uFEFF/, "").trim();
  if (!trimmed) {
    return { delimiter: ",", headers: [], rows: [], validCount: 0, invalidCount: 0 };
  }

  const firstNewline = trimmed.search(/\r?\n/);
  const firstLine = firstNewline === -1 ? trimmed : trimmed.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);
  const matrix = parseCsvLines(trimmed, delimiter);
  if (matrix.length === 0) {
    return { delimiter, headers: [], rows: [], validCount: 0, invalidCount: 0 };
  }

  const headers = matrix[0]!;
  const normalizedHeaders = headers.map(normalizeHeaderKey);
  const idx = {
    externalRef: resolveFieldIndex(normalizedHeaders, "externalRef"),
    customerName: resolveFieldIndex(normalizedHeaders, "customerName"),
    phone: resolveFieldIndex(normalizedHeaders, "phone"),
    addressLine: resolveFieldIndex(normalizedHeaders, "addressLine"),
    city: resolveFieldIndex(normalizedHeaders, "city"),
    governorate: resolveFieldIndex(normalizedHeaders, "governorate"),
    productDetails: resolveFieldIndex(normalizedHeaders, "productDetails"),
    quantity: resolveFieldIndex(normalizedHeaders, "quantity"),
    unitPriceTnd: resolveFieldIndex(normalizedHeaders, "unitPriceTnd"),
    deliveryFeeTnd: resolveFieldIndex(normalizedHeaders, "deliveryFeeTnd"),
    totalAmountTnd: resolveFieldIndex(normalizedHeaders, "totalAmountTnd"),
    notes: resolveFieldIndex(normalizedHeaders, "notes"),
  };

  const refPrefix = options?.refPrefix ?? "CSV";
  const defaultFee = options?.defaultDeliveryFeeTnd ?? 0;
  const rows: ParsedCodCsvRow[] = [];

  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r]!;
    const cell = (index: number): string => (index >= 0 && index < cells.length ? (cells[index] ?? "").trim() : "");
    const rowNumber = r + 1;
    const errors: string[] = [];

    const customerName = cell(idx.customerName);
    if (!customerName) errors.push("Missing customer name");

    const rawPhone = cell(idx.phone);
    const phoneCheck = normalizeTunisianPhone(rawPhone);
    if (!phoneCheck.ok) {
      errors.push(phoneCheck.message || "Invalid Tunisian phone number");
    }

    const quantityParsed = parseNumberCell(cell(idx.quantity));
    const quantity = quantityParsed && quantityParsed >= 1 ? Math.floor(quantityParsed) : 1;
    const unitPriceTnd = parseNumberCell(cell(idx.unitPriceTnd));
    const deliveryFeeCell = parseNumberCell(cell(idx.deliveryFeeTnd));
    const totalCell = parseNumberCell(cell(idx.totalAmountTnd));

    const deliveryFeeTnd = deliveryFeeCell ?? (unitPriceTnd !== null ? defaultFee : null);
    let totalAmountTnd = totalCell ?? 0;
    if (totalCell === null && unitPriceTnd !== null) {
      totalAmountTnd = Math.round((unitPriceTnd * quantity + (deliveryFeeTnd ?? 0)) * 1000) / 1000;
    }
    if (totalAmountTnd <= 0) {
      errors.push("Missing or invalid total amount (TND)");
    }

    const externalRef = cell(idx.externalRef) || `${refPrefix}-${rowNumber}`;

    rows.push({
      rowNumber,
      externalRef,
      customerName,
      rawPhone,
      normalizedPhone: phoneCheck.ok ? phoneCheck.e164 : null,
      phoneValid: phoneCheck.ok,
      phoneError: phoneCheck.ok ? null : phoneCheck.message,
      addressLine: cell(idx.addressLine) || null,
      city: cell(idx.city) || null,
      governorate: cell(idx.governorate) || null,
      productDetails: cell(idx.productDetails) || null,
      quantity,
      unitPriceTnd,
      deliveryFeeTnd,
      totalAmountTnd,
      notes: cell(idx.notes) || null,
      errors,
    });
  }

  const validCount = rows.filter((row) => row.errors.length === 0).length;
  return {
    delimiter,
    headers,
    rows,
    validCount,
    invalidCount: rows.length - validCount,
  };
}

export type ConfirmedOrderExportRow = {
  externalRef: string;
  customerName: string;
  phone: string;
  secondaryPhone: string | null;
  address: string | null;
  city: string | null;
  governorate: string | null;
  productDetails: string | null;
  finalCodAmount: string;
  courierNotes: string | null;
  trackingNumber: string | null;
  confirmedAt: string | null;
};

function escapeCsvCell(value: string | null | undefined): string {
  const raw = value ?? "";
  // Neutralize spreadsheet formula injection (=, +, -, @) except valid +216 phone numbers.
  const safe = /^[=\-@]/.test(raw) || (raw.startsWith("+") && !/^\+\d+$/.test(raw)) ? `'${raw}` : raw;
  if (/[",\r\n;]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function formatConfirmedOrdersCsv(rows: ConfirmedOrderExportRow[]): string {
  const header = [
    "external_ref",
    "customer_name",
    "phone",
    "secondary_phone",
    "address",
    "city",
    "governorate",
    "product_details",
    "final_cod_tnd",
    "courier_notes",
    "tracking_number",
    "confirmed_at",
  ];

  const lines = [header.join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.externalRef,
        row.customerName,
        row.phone,
        row.secondaryPhone,
        row.address,
        row.city,
        row.governorate,
        row.productDetails,
        row.finalCodAmount,
        row.courierNotes,
        row.trackingNumber,
        row.confirmedAt,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
