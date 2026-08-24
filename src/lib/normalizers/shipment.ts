import type { ShipmentStatus } from "@prisma/client";

export type CanonicalField =
  | "trackingNumber"
  | "vendorCode"
  | "vendorName"
  | "originHub"
  | "destinationHub"
  | "status"
  | "shippedAt"
  | "deliveredAt"
  | "slaTargetDays"
  | "issueType"
  | "issueDescription"
  | "locationName"
  | "latitude"
  | "longitude";

const HEADER_ALIASES: Readonly<Record<CanonicalField, readonly string[]>> = {
  trackingNumber: ["tracking number", "no resi", "nomor resi", "resi", "awb", "waybill"],
  vendorCode: ["vendor code", "kode vendor", "kode ekspedisi"],
  vendorName: ["vendor name", "nama vendor", "vendor", "ekspedisi", "kurir", "courier"],
  originHub: ["origin hub", "hub asal", "kota asal", "origin", "asal"],
  destinationHub: [
    "destination hub",
    "hub tujuan",
    "kota tujuan",
    "destination",
    "destinasi",
    "tujuan",
  ],
  status: ["shipment status", "status kiriman", "status"],
  shippedAt: [
    "tanggal kirim",
    "tgl kirim",
    "tanggal pickup",
    "ship date",
    "pickup date",
    "shipped at",
  ],
  deliveredAt: [
    "tanggal terima",
    "tgl terima",
    "tanggal selesai",
    "delivery date",
    "delivered at",
    "delivered date",
  ],
  slaTargetDays: ["sla target days", "sla target", "target sla", "sla hari", "sla", "estimasi hari"],
  issueType: ["issue type", "jenis isu", "tipe masalah"],
  issueDescription: ["issue description", "deskripsi isu", "keterangan isu", "keterangan", "catatan"],
  locationName: ["location name", "nama lokasi", "nama gudang", "lokasi"],
  latitude: ["latitude", "lat"],
  longitude: ["longitude", "lng", "long", "lon"],
};

export const REQUIRED_FIELDS: readonly CanonicalField[] = [
  "trackingNumber",
  "destinationHub",
];

const EXCEL_EPOCH_UTC_MS = Date.UTC(1899, 11, 30);
const DAY_MS = 86_400_000;

export class RowParseError extends Error {
  public constructor(
    message: string,
    public readonly rowIndex: number
  ) {
    super(message);
    this.name = "RowParseError";
  }
}

export function normalizeHeaderKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildHeaderMap(headers: string[]): Partial<Record<CanonicalField, number>> {
  const map: Partial<Record<CanonicalField, number>> = {};

  headers.forEach((header, index) => {
    const normalized = normalizeHeaderKey(header);
    if (!normalized) return;

    for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [
      CanonicalField,
      readonly string[],
    ][]) {
      if (map[field] !== undefined) continue;
      if (aliases.some((alias) => alias === normalized)) {
        map[field] = index;
        return;
      }
    }
  });

  return map;
}

export function parseFlexibleDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    const serial = Number(trimmed);
    if (serial > 20_000 && serial < 80_000) {
      return new Date(EXCEL_EPOCH_UTC_MS + Math.round(serial * DAY_MS));
    }
    return null;
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmyMatch) {
    const [, day, month, year] = dmyMatch;
    const parsed = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/);
  if (isoMatch) {
    const [, year, month, day, rest] = isoMatch;
    const parsed =
      rest.trim().length > 0
        ? new Date(trimmed)
        : new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function parsePositiveInt(value: string): number | null {
  const parsed = Number.parseInt(value.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function parseCoordinate(
  value: string,
  bounds: { min: number; max: number }
): number | null {
  const parsed = Number.parseFloat(value.trim().replace(",", "."));
  if (!Number.isFinite(parsed) || parsed < bounds.min || parsed > bounds.max) {
    return null;
  }
  return parsed;
}

const STATUS_KEYWORDS: ReadonlyArray<readonly [ShipmentStatus, readonly string[]]> = [
  ["DELIVERED", ["delivered", "terkirim", "selesai", "sukses", "success"]],
  ["IN_TRANSIT", ["in transit", "transit", "perjalanan", "dalam pengiriman"]],
  ["INBOUND", ["inbound", "masuk gudang", "masuk", "arrived"]],
  ["DELAYED", ["delayed", "terlambat", "delay"]],
  ["FAILED", ["failed", "gagal", "batal", "cancelled", "return"]],
  ["PENDING", ["pending", "menunggu", "waiting", "baru"]],
];

export function mapShipmentStatus(raw: string): ShipmentStatus {
  const normalized = normalizeHeaderKey(raw);
  if (!normalized) return "PENDING";

  for (const [status, keywords] of STATUS_KEYWORDS) {
    if (keywords.some((keyword) => normalized.includes(keyword))) {
      return status;
    }
  }
  return "PENDING";
}

export function deriveVendorCode(vendorCodeRaw: string, vendorNameRaw: string): string {
  const code = vendorCodeRaw.trim();
  if (code) return code.toUpperCase().replace(/\s+/g, "-").slice(0, 12);

  const slug = normalizeHeaderKey(vendorNameRaw).replace(/\s+/g, "");
  return (slug || "UNKNOWN").slice(0, 5).toUpperCase();
}

export interface NormalizedShipmentRow {
  rowIndex: number;
  trackingNumber: string;
  vendorCode: string;
  vendorName: string;
  originHub: string;
  destinationHub: string;
  status: ShipmentStatus;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  slaTargetDays: number | null;
  leadTimeDays: number | null;
  isDelayed: boolean;
  locationName: string;
  latitude: number | null;
  longitude: number | null;
}

export interface ComputeDelayInput {
  status: ShipmentStatus;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  leadTimeDays: number | null;
  slaTargetDays: number | null;
  now?: Date;
}

export interface DelayStatusResult {
  leadTimeDays: number | null;
  isDelayed: boolean;
}

export function computeDelayStatus(input: ComputeDelayInput): DelayStatusResult {
  const { status, shippedAt, deliveredAt, slaTargetDays } = input;
  const reference = input.now ?? new Date();

  if (status === "DELIVERED") {
    let leadTime = input.leadTimeDays;
    if (leadTime === null && shippedAt && deliveredAt) {
      leadTime = Math.max(1, Math.round((deliveredAt.getTime() - shippedAt.getTime()) / DAY_MS));
    }
    return {
      leadTimeDays: leadTime,
      isDelayed:
        leadTime !== null && slaTargetDays !== null && leadTime > slaTargetDays,
    };
  }

  if (status === "FAILED" || status === "DELAYED") {
    return { leadTimeDays: input.leadTimeDays, isDelayed: true };
  }

  if (
    (status === "IN_TRANSIT" || status === "INBOUND") &&
    slaTargetDays !== null &&
    shippedAt &&
    (reference.getTime() - shippedAt.getTime()) / DAY_MS > slaTargetDays
  ) {
    return { leadTimeDays: null, isDelayed: true };
  }

  return { leadTimeDays: input.leadTimeDays, isDelayed: false };
}

export interface NormalizeRowContext {
  headerMap: Partial<Record<CanonicalField, number>>;
  cells: string[];
  rowIndex: number;
}

export function normalizeShipmentRow(context: NormalizeRowContext): NormalizedShipmentRow {
  const { headerMap, cells, rowIndex } = context;
  const get = (field: CanonicalField): string => {
    const index = headerMap[field];
    return index === undefined ? "" : (cells[index] ?? "").trim();
  };

  const trackingNumber = get("trackingNumber");
  if (!trackingNumber) {
    throw new RowParseError("Kolom nomor resi kosong atau tidak ditemukan.", rowIndex);
  }

  const destinationHub = get("destinationHub");
  if (!destinationHub) {
    throw new RowParseError(`Resi ${trackingNumber}: kolom tujuan kosong.`, rowIndex);
  }

  const vendorName = get("vendorName");
  const vendorCodeRaw = get("vendorCode");
  if (!vendorName && !vendorCodeRaw) {
    throw new RowParseError(`Resi ${trackingNumber}: vendor tidak diketahui.`, rowIndex);
  }

  const slaRaw = parsePositiveInt(get("slaTargetDays"));
  const shippedAtRaw = parseFlexibleDate(get("shippedAt"));
  const deliveredAtRaw = parseFlexibleDate(get("deliveredAt"));

  if (get("shippedAt") && !shippedAtRaw) {
    throw new RowParseError(
      `Resi ${trackingNumber}: format tanggal kirim tidak valid ("${get("shippedAt")}").`,
      rowIndex
    );
  }

  const slaTargetDays = slaRaw;
  const status = mapShipmentStatus(get("status"));
  const delay = computeDelayStatus({
    status,
    shippedAt: shippedAtRaw,
    deliveredAt: deliveredAtRaw,
    leadTimeDays: null,
    slaTargetDays,
  });

  return {
    rowIndex,
    trackingNumber: trackingNumber.replace(/\s+/g, ""),
    vendorCode: deriveVendorCode(vendorCodeRaw, vendorName),
    vendorName: vendorName || vendorCodeRaw,
    originHub: get("originHub") || "UNKNOWN",
    destinationHub,
    status,
    shippedAt: shippedAtRaw,
    deliveredAt: deliveredAtRaw,
    slaTargetDays,
    leadTimeDays: delay.leadTimeDays,
    isDelayed: delay.isDelayed,
    locationName: get("locationName"),
    latitude: parseCoordinate(get("latitude"), { min: -90, max: 90 }),
    longitude: parseCoordinate(get("longitude"), { min: -180, max: 180 }),
  };
}
