import { db } from "@/lib/db";
import {
  ANOMALY_HUB_BOTTLENECK_MIN,
  ANOMALY_TRANSIT_MULTIPLIER,
} from "@/lib/constants";
import type { AnomalyScanResult } from "@/types";

const DAY_MS = 86_400_000;

interface DetectedAnomaly {
  shipmentId: string;
  issueType: string;
  description: string;
}

/**
 * Menandai anomali logistik dalam dua kategori:
 * 1. Transit anomaly : pengiriman aktif yang durasi transitnya melewati
 *    ambang wajar (> multiplier x SLA target).
 * 2. Hub bottleneck  : hub tujuan yang menampung volume pengiriman delay
 *    aktif melebihi ambang minimum.
 */
export async function detectAnomalies(batchId?: string): Promise<AnomalyScanResult> {
  const now = Date.now();
  const scope = batchId ? { importBatchId: batchId } : {};

  const activeShipments = await db.shipment.findMany({
    where: {
      status: { in: ["IN_TRANSIT", "INBOUND"] },
      shippedAt: { not: null },
      ...scope,
    },
    select: {
      id: true,
      destinationHub: true,
      shippedAt: true,
      slaTargetDays: true,
    },
  });

  const anomalies = new Map<string, DetectedAnomaly>();

  for (const shipment of activeShipments) {
    if (!shipment.shippedAt || shipment.slaTargetDays === null) continue;

    const transitDays = (now - shipment.shippedAt.getTime()) / DAY_MS;
    if (transitDays <= shipment.slaTargetDays * ANOMALY_TRANSIT_MULTIPLIER) continue;

    anomalies.set(shipment.id, {
      shipmentId: shipment.id,
      issueType: "TRANSIT_ANOMALY",
      description: `Durasi transit ${Math.floor(transitDays)} hari melewati ambang wajar (${ANOMALY_TRANSIT_MULTIPLIER}x SLA target ${shipment.slaTargetDays} hari).`,
    });
  }

  const delayedByHub = await db.shipment.groupBy({
    by: ["destinationHub"],
    where: {
      isDelayed: true,
      status: { in: ["DELAYED", "IN_TRANSIT", "INBOUND"] },
      ...scope,
    },
    _count: { _all: true },
  });

  const bottleneckHubs = delayedByHub.filter(
    (hub) => hub._count._all >= ANOMALY_HUB_BOTTLENECK_MIN
  );

  if (bottleneckHubs.length > 0) {
    const hubCounts = new Map(
      bottleneckHubs.map((hub) => [hub.destinationHub, hub._count._all])
    );

    const affected = await db.shipment.findMany({
      where: {
        destinationHub: { in: [...hubCounts.keys()] },
        isDelayed: true,
        ...scope,
      },
      select: { id: true, destinationHub: true },
    });

    for (const shipment of affected) {
      if (anomalies.has(shipment.id)) continue;

      const volume = hubCounts.get(shipment.destinationHub) ?? 0;
      anomalies.set(shipment.id, {
        shipmentId: shipment.id,
        issueType: "HUB_BOTTLENECK",
        description: `Hub ${shipment.destinationHub} terindikasi bottleneck dengan ${volume} pengiriman tertunda.`,
      });
    }
  }

  const transitAnomalies = [...anomalies.values()].filter(
    (a) => a.issueType === "TRANSIT_ANOMALY"
  ).length;

  if (anomalies.size === 0) {
    return { scanned: activeShipments.length, transitAnomalies, hubBottlenecks: bottleneckHubs.length, issuesCreated: 0 };
  }

  const flaggedIds = [...anomalies.keys()];
  await db.shipment.updateMany({
    where: { id: { in: flaggedIds } },
    data: { hasAnomaly: true },
  });

  const openIssues = await db.shipmentIssue.findMany({
    where: {
      shipmentId: { in: flaggedIds },
      status: { not: "RESOLVED" },
    },
    select: { shipmentId: true, issueType: true },
  });
  const existingKeys = new Set(openIssues.map((i) => `${i.shipmentId}:${i.issueType}`));

  const newIssues = [...anomalies.values()].filter(
    (a) => !existingKeys.has(`${a.shipmentId}:${a.issueType}`)
  );

  if (newIssues.length > 0) {
    await db.shipmentIssue.createMany({ data: newIssues });
  }

  return {
    scanned: activeShipments.length,
    transitAnomalies,
    hubBottlenecks: bottleneckHubs.length,
    issuesCreated: newIssues.length,
  };
}
