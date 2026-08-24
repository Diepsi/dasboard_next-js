import { db } from "@/lib/db";
import { formatPercent } from "@/lib/constants";
import type {
  OverviewKpis,
  RoutePerformanceRow,
  VendorPerformanceRow,
  WeeklyTrendPoint,
} from "@/types";

const WEEKS_IN_TREND = 8;

export async function getOverviewKpis(): Promise<OverviewKpis> {
  const [totalShipments, statusGroups, delayedSlas, deliveredStats] = await Promise.all([
    db.shipment.count(),
    db.shipment.groupBy({ by: ["status"], _count: { _all: true } }),
    db.shipment.count({ where: { isDelayed: true } }),
    db.$queryRaw<{ onTime: number; delivered: number }[]>`
      SELECT
        COUNT(*) FILTER (
          WHERE "leadTimeDays" IS NOT NULL AND "leadTimeDays" <= "slaTargetDays"
        )::int AS "onTime",
        COUNT(*)::int AS "delivered"
      FROM "Shipment"
      WHERE status = 'DELIVERED'
    `,
  ]);

  const countOf = (status: string) =>
    statusGroups.find((group) => group.status === status)?._count._all ?? 0;

  const delivered = deliveredStats[0]?.delivered ?? 0;
  const onTime = deliveredStats[0]?.onTime ?? 0;
  const onTimeRate = delivered > 0 ? onTime / delivered : 0;

  return {
    totalShipments,
    inTransit: countOf("IN_TRANSIT") + countOf("INBOUND"),
    delivered,
    delayedSlas,
    onTimeRate,
  };
}

export async function getWeeklyTrend(weeks: number = WEEKS_IN_TREND): Promise<WeeklyTrendPoint[]> {
  const rows = await db.$queryRaw<{ weekStart: string; total: number; delayed: number }[]>`
    SELECT
      TO_CHAR(DATE_TRUNC('week', "shippedAt"), 'YYYY-MM-DD') AS "weekStart",
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE "isDelayed")::int AS delayed
    FROM "Shipment"
    WHERE "shippedAt" IS NOT NULL
      AND "shippedAt" >= DATE_TRUNC('week', NOW()) - CAST((${weeks} || ' weeks') AS interval)
    GROUP BY 1
    ORDER BY 1 ASC
  `;
  return rows;
}

export async function getVendorPerformance(): Promise<VendorPerformanceRow[]> {
  const rows = await db.$queryRaw<{
    vendorId: string;
    vendorCode: string;
    vendorName: string;
    totalShipments: number;
    delivered: number;
    delayed: number;
    onTimeRate: number;
  }[]>`
    SELECT
      v.id AS "vendorId",
      v.code AS "vendorCode",
      v.name AS "vendorName",
      COUNT(*)::int AS "totalShipments",
      COUNT(*) FILTER (WHERE s.status = 'DELIVERED')::int AS delivered,
      COUNT(*) FILTER (WHERE s."isDelayed")::int AS delayed,
      COALESCE(
        AVG(
          CASE
            WHEN s.status = 'DELIVERED' AND s."leadTimeDays" IS NOT NULL
              THEN CASE WHEN s."leadTimeDays" <= s."slaTargetDays" THEN 1.0 ELSE 0.0 END
          END
        ),
        0.0
      )::float AS "onTimeRate"
    FROM "Shipment" s
    JOIN "Vendor" v ON v.id = s."vendorId"
    GROUP BY v.id, v.code, v.name
    ORDER BY "totalShipments" DESC
  `;
  return rows;
}

export async function getRoutePerformance(limit: number = 10): Promise<RoutePerformanceRow[]> {
  const rows = await db.$queryRaw<{
    originHub: string;
    destinationHub: string;
    totalShipments: number;
    avgLeadTimeDays: number | null;
    avgSlaTargetDays: number;
    delayRate: number;
  }[]>`
    SELECT
      s."originHub",
      s."destinationHub",
      COUNT(*)::int AS "totalShipments",
      AVG(s."leadTimeDays")::float AS "avgLeadTimeDays",
      COALESCE(AVG(s."slaTargetDays"), 0.0)::float AS "avgSlaTargetDays",
      COALESCE(
        AVG(CASE WHEN s."isDelayed" THEN 1.0 ELSE 0.0 END),
        0.0
      )::float AS "delayRate"
    FROM "Shipment" s
    WHERE s."originHub" <> 'UNKNOWN'
    GROUP BY s."originHub", s."destinationHub"
    HAVING COUNT(*) >= 3
    ORDER BY "totalShipments" DESC
    LIMIT ${limit}
  `;
  return rows;
}

export interface VendorPerformanceWithLabel extends VendorPerformanceRow {
  onTimeLabel: string;
}

export function decorateVendorRows(rows: VendorPerformanceRow[]): VendorPerformanceWithLabel[] {
  return rows.map((row) => ({ ...row, onTimeLabel: formatPercent(row.onTimeRate) }));
}
