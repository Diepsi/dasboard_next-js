import { PrismaClient, ShipmentStatus } from "@prisma/client";
import { createHash } from "node:crypto";

const db = new PrismaClient();

function hashPassword(plain: string): string {
  return createHash("sha256").update(plain).digest("hex");
}

class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed;
  }

  next(): number {
    this.state = (this.state * 1664525 + 1013904223) % 4294967296;
    return this.state / 4294967296;
  }

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  pick<T>(items: readonly T[]): T {
    return items[this.int(0, items.length - 1)];
  }
}

const VENDORS = [
  { code: "JNE", name: "JNE Express" },
  { code: "JNT", name: "J&T Cargo" },
  { code: "SCP", name: "SiCepat Ekspres" },
] as const;

const HUBS = [
  { code: "CGK", name: "Jakarta Hub", latitude: -6.1252, longitude: 106.6558 },
  { code: "BDO", name: "Bandung Hub", latitude: -6.9222, longitude: 107.4308 },
  { code: "SUB", name: "Surabaya Hub", latitude: -7.2492, longitude: 112.7169 },
  { code: "SMG", name: "Semarang Hub", latitude: -6.9714, longitude: 110.4283 },
  { code: "KNO", name: "Medan Hub", latitude: 3.6422, longitude: 98.8853 },
  { code: "DPS", name: "Denpasar Hub", latitude: -8.7467, longitude: 115.1671 },
] as const;

const STATUS_WEIGHTS: ReadonlyArray<readonly [ShipmentStatus, number]> = [
  ["DELIVERED", 55],
  ["IN_TRANSIT", 12],
  ["INBOUND", 10],
  ["DELAYED", 10],
  ["PENDING", 7],
  ["FAILED", 6],
];

const ISSUE_TYPES = [
  { type: "HUB_BOTTLENECK", description: "Paket menumpuk di hub origin lebih dari ambang wajar." },
  { type: "ADDRESS_ISSUE", description: "Alamat penerima tidak lengkap, perlu verifikasi ulang." },
  { type: "DAMAGE", description: "Kemasan rusak saat sortir di hub transit." },
  { type: "LOST_PACKAGE", description: "Tracking tidak update lebih dari 48 jam." },
] as const;

function weightedStatus(rng: SeededRandom): ShipmentStatus {
  const total = STATUS_WEIGHTS.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng.next() * total;
  for (const [status, weight] of STATUS_WEIGHTS) {
    roll -= weight;
    if (roll <= 0) return status;
  }
  return "DELIVERED";
}

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

async function main(): Promise<void> {
  console.log("Seeding database...");

  await db.shipmentIssue.deleteMany();
  await db.shipment.deleteMany();
  await db.importBatch.deleteMany();
  await db.user.deleteMany();
  await db.vendor.deleteMany();
  await db.location.deleteMany();

  const vendors = await Promise.all(
    VENDORS.map((v) => db.vendor.create({ data: { code: v.code, name: v.name } }))
  );

  const locations = await Promise.all(
    HUBS.map((h) =>
      db.location.create({
        data: { code: h.code, name: h.name, latitude: h.latitude, longitude: h.longitude },
      })
    )
  );

  await db.user.createMany({
    data: [
      {
        email: "admin@logistics.id",
        name: "Admin Utama",
        passwordHash: hashPassword("admin123"),
        role: "ADMIN" as const,
      },
      {
        email: "operator@logistics.id",
        name: "Operator Gudang",
        passwordHash: hashPassword("operator123"),
        role: "OPERATOR" as const,
      },
      {
        email: "ops@jne.id",
        name: "Akun Vendor JNE",
        passwordHash: hashPassword("vendor123"),
        role: "VENDOR" as const,
        vendorId: vendors[0].id,
      },
    ],
  });

  const batch = await db.importBatch.create({
    data: {
      filename: "seed-logistics-sample.xlsx",
      importType: "SLA_ALL",
      totalRows: 160,
      processedRows: 160,
      status: "COMPLETED",
    },
  });

  const rng = new SeededRandom(20260824);
  const DAY_MS = 86_400_000;
  const NOW = Date.now();
  const TOTAL_SHIPMENTS = 160;

  for (let i = 0; i < TOTAL_SHIPMENTS; i++) {
    const vendor = rng.pick(vendors);
    const origin = rng.pick(HUBS);
    let destination = rng.pick(HUBS);
    while (destination.code === origin.code) {
      destination = rng.pick(HUBS);
    }
    const location = locations.find((l) => l.code === destination.code) ?? null;
    const status = weightedStatus(rng);
    const slaTargetDays = rng.int(2, 5);

    let shippedAt: Date | null = null;
    let deliveredAt: Date | null = null;
    let leadTimeDays: number | null = null;
    let isDelayed = false;

    if (status !== "PENDING") {
      shippedAt = daysFromNow(-rng.int(1, 56));

      if (status === "DELIVERED") {
        leadTimeDays = Math.max(1, slaTargetDays + rng.int(-2, 4));
        isDelayed = leadTimeDays > slaTargetDays;
        deliveredAt = new Date(shippedAt.getTime() + leadTimeDays * DAY_MS);
        if (deliveredAt.getTime() > NOW) deliveredAt = new Date(NOW);
      } else if (status === "FAILED" || status === "DELAYED") {
        isDelayed = true;
        leadTimeDays = slaTargetDays + rng.int(2, 6);
      } else if (
        status === "IN_TRANSIT" &&
        NOW - shippedAt.getTime() > slaTargetDays * DAY_MS
      ) {
        isDelayed = rng.next() < 0.35;
      }
    }

    await db.shipment.create({
      data: {
        trackingNumber: `LGX-${String(i + 1).padStart(5, "0")}`,
        vendorId: vendor.id,
        locationId: location?.id,
        originHub: origin.code,
        destinationHub: destination.code,
        status,
        shippedAt,
        deliveredAt,
        leadTimeDays,
        slaTargetDays,
        isDelayed,
        importBatchId: batch.id,
      },
    });
  }

  const delayedShipments = await db.shipment.findMany({
    where: { status: { in: ["DELAYED", "FAILED"] } },
    select: { id: true },
  });

  for (const shipment of delayedShipments.slice(0, 18)) {
    const issue = rng.pick(ISSUE_TYPES);
    const roll = rng.next();
    const issueStatus =
      roll < 0.55 ? ("OPEN" as const) : roll < 0.85 ? ("IN_PROGRESS" as const) : ("RESOLVED" as const);

    await db.shipmentIssue.create({
      data: {
        shipmentId: shipment.id,
        issueType: issue.type,
        description: issue.description,
        status: issueStatus,
      },
    });
  }

  console.log(
    `Seeded: ${vendors.length} vendors, ${locations.length} locations, ${TOTAL_SHIPMENTS} shipments, ${Math.min(delayedShipments.length, 18)} issues.`
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => void db.$disconnect());
