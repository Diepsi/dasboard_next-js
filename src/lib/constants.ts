import type {
  BatchStatus,
  ImportType,
  IssueStatus,
  ShipmentStatus,
} from "@prisma/client";

export interface StatusMeta {
  readonly label: string;
  readonly className: string;
}

export const SHIPMENT_STATUS_META: Readonly<Record<ShipmentStatus, StatusMeta>> = {
  PENDING: {
    label: "Pending",
    className: "border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-400",
  },
  INBOUND: {
    label: "Inbound",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  IN_TRANSIT: {
    label: "In Transit",
    className: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  DELIVERED: {
    label: "Delivered",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  FAILED: {
    label: "Failed",
    className: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
  },
  DELAYED: {
    label: "Delayed",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
};

export const ISSUE_STATUS_META: Readonly<Record<IssueStatus, StatusMeta>> = {
  OPEN: {
    label: "Open",
    className: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  RESOLVED: {
    label: "Resolved",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

export const BATCH_STATUS_META: Readonly<Record<BatchStatus, StatusMeta>> = {
  PENDING: {
    label: "Pending",
    className: "border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-400",
  },
  PROCESSING: {
    label: "Processing",
    className: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  COMPLETED: {
    label: "Completed",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  FAILED: {
    label: "Failed",
    className: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
  },
};

export const IMPORT_TYPE_LABEL: Readonly<Record<ImportType, string>> = {
  FIRST_MILE: "First Mile",
  MIDDLE_MILE: "Middle Mile",
  LAST_MILE: "Last Mile",
  SLA_ALL: "SLA All",
  ISSUES: "Issues",
};

export const DASHBOARD_ROUTES = [
  { href: "/", label: "Overview" },
  { href: "/shipments", label: "Shipments" },
  { href: "/imports", label: "Imports" },
  { href: "/issues", label: "Issues" },
  { href: "/analytics", label: "Analytics" },
] as const;

export const IMPORT_MAX_FILE_BYTES = 20 * 1024 * 1024;
export const IMPORT_ALLOWED_EXTENSIONS = [".xlsx", ".csv"] as const;
export const IMPORT_CHUNK_SIZE = 500;

export const ANOMALY_TRANSIT_MULTIPLIER = 1.5;
export const ANOMALY_HUB_BOTTLENECK_MIN = 3;

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatPercent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(
    typeof date === "string" ? new Date(date) : date
  );
}
