import type {
  BatchStatus,
  ImportType,
  IssueStatus,
  ShipmentStatus,
} from "@prisma/client";

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

export interface OverviewKpis {
  totalShipments: number;
  inTransit: number;
  delivered: number;
  delayedSlas: number;
  onTimeRate: number;
}

export interface WeeklyTrendPoint {
  weekStart: string;
  total: number;
  delayed: number;
}

export interface VendorPerformanceRow {
  vendorId: string;
  vendorName: string;
  vendorCode: string;
  totalShipments: number;
  delivered: number;
  delayed: number;
  onTimeRate: number;
}

export interface RoutePerformanceRow {
  originHub: string;
  destinationHub: string;
  totalShipments: number;
  avgLeadTimeDays: number | null;
  avgSlaTargetDays: number;
  delayRate: number;
}

export interface AnomalyScanResult {
  scanned: number;
  transitAnomalies: number;
  hubBottlenecks: number;
  issuesCreated: number;
}

export interface RowError {
  row: number;
  message: string;
}

export interface ImportProcessResult {
  batchId: string;
  filename: string;
  importType: ImportType;
  totalRows: number;
  processedRows: number;
  skippedRows: number;
  vendorsUpserted: number;
  locationsUpserted: number;
  shipmentsUpserted: number;
  anomaliesFlagged: number;
  errors: RowError[];
}

export interface ShipmentListFilters {
  query: string;
  status: ShipmentStatus | "ALL";
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type { BatchStatus, ImportType, IssueStatus, ShipmentStatus };
