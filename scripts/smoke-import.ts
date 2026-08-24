import ExcelJS from "exceljs";
import { processShipmentWorkbook } from "../src/lib/import/processor";
import { db } from "../src/lib/db";

function dmy(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${date.getFullYear()}`;
}

async function buildSampleWorkbook(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Log");

  sheet.addRow([
    "No Resi",
    "Nama Vendor",
    "Kota Asal",
    "Kota Tujuan",
    "Status Kiriman",
    "Tanggal Kirim",
    "Tanggal Terima",
    "SLA Target",
    "Nama Lokasi",
    "Latitude",
    "Longitude",
    "Keterangan",
  ]);

  const day = 86_400_000;
  const now = Date.now();

  const rows: Array<Array<string | number | Date>> = [
    ["SMK-001", "JNE Express", "CGK", "BDO", "Terkirim", dmy(new Date(now - 10 * day)), dmy(new Date(now - 8 * day)), 3, ""],
    ["SMK-002", "JNE Express", "CGK", "SUB", "Terkirim", dmy(new Date(now - 9 * day)), dmy(new Date(now - 5 * day)), 3, "terlambat dikit"],
    ["SMK-003", "SiCepat Ekspres", "BDO", "SMG", "Perjalanan", new Date(now - 9 * day), "", 2, "transit lama -> anomali"],
    ["SMK-004", "J&T Cargo", "SUB", "DPS", "Perjalanan", new Date(now - 12 * day), "", 2, ""],
    ["SMK-005", "J&T Cargo", "CGK", "KNO", "Terlambat", dmy(new Date(now - 7 * day)), "", 2, ""],
    ["SMK-006", "SiCepat Ekspres", "SMG", "CGK", "Gagal", dmy(new Date(now - 6 * day)), "", 3, "alamat tidak valid"],
    ["SMK-007", "Ninja Xpress", "CGK", "SMG", "Masuk Gudang", new Date(now - 1 * day), "", 2, "", "", "", "vendor baru"],
    ["SMK-008", "Ninja Xpress", "CGK", "BJM", "Menunggu", "", "", 3, "Banjarmasin Hub", "-3,3186", "114,5909", "hub baru + koordinat"],
    ["SMK-009", "JNE Express", "BDO", "DPS", "Terkirim", dmy(new Date(now - 15 * day)), dmy(new Date(now - 12 * day)), 4, ""],
    ["SMK-010", "SiCepat Ekspres", "CGK", "SMG", "Perjalanan", dmy(new Date(now - 6 * day)), "", 2, ""],
    ["", "JNE Express", "CGK", "SUB", "Pending", "", "", 3, "baris tanpa resi -> skip"],
    ["SMK-011", "J&T Cargo", "KNO", "CGK", "Terkirim", "tanggal-rusak", dmy(new Date(now - 4 * day)), 3, "format tanggal invalid -> skip"],
    ["SMK-012", "SiCepat Ekspres", "SUB", "SMG", "Perjalanan", new Date(now - 8 * day), "", 2, "delay hub SMG"],
    ["SMK-013", "J&T Cargo", "CGK", "SMG", "Perjalanan", new Date(now - 7 * day), "", 2, "delay hub SMG"],
    ["SMK-014", "JNE Express", "BDO", "SMG", "Perjalanan", new Date(now - 6 * day), "", 2, "delay hub SMG"],
  ];

  for (const row of rows) {
    const normalized = row.map((cell) => (cell === "" ? null : cell));
    sheet.addRow(normalized);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

async function main(): Promise<void> {
  console.log("Building sample xlsx...");
  const buffer = await buildSampleWorkbook();

  console.log("Processing workbook...\n");
  const result = await processShipmentWorkbook(buffer, "smoke-test.xlsx");

  console.log("=== IMPORT RESULT ===");
  console.log(JSON.stringify(result, null, 2));

  const delayedCount = await db.shipment.count({
    where: { trackingNumber: { startsWith: "SMK-" }, isDelayed: true },
  });
  const anomalyCount = await db.shipment.count({
    where: { trackingNumber: { startsWith: "SMK-" }, hasAnomaly: true },
  });
  const issueCount = await db.shipmentIssue.count({
    where: { shipment: { trackingNumber: { startsWith: "SMK-" } } },
  });

  console.log("\n=== VERIFICATION ===");
  console.log(`Delayed SMK shipments : ${delayedCount}`);
  console.log(`Anomalous SMK shipments: ${anomalyCount}`);
  console.log(`Issues created        : ${issueCount}`);

  const kpis = await db.$queryRaw<{ status: string; total: number }[]>`
    SELECT status, COUNT(*)::int AS total FROM "Shipment"
    WHERE "trackingNumber" LIKE 'SMK-%' GROUP BY status ORDER BY status`;
  console.log("\nStatus breakdown:", kpis);

  const withLocation = await db.shipment.count({
    where: { trackingNumber: { startsWith: "SMK-" }, locationId: { not: null } },
  });
  const bjmLocation = await db.location.findUnique({
    where: { code: "BJM" },
    select: { name: true, latitude: true, longitude: true },
  });

  console.log(`Shipment dengan lokasi : ${withLocation}`);
  console.log(`Lokasi BJM             :`, bjmLocation);

  await db.$disconnect();

  if (result.processedRows !== 13 || result.skippedRows !== 2) {
    throw new Error("Unexpected processed/skipped counts!");
  }
  if (withLocation !== 13) {
    throw new Error("Not all shipments linked to a location!");
  }
  if (!bjmLocation || bjmLocation.name !== "Banjarmasin Hub" || bjmLocation.latitude !== -3.3186) {
    throw new Error("BJM location upsert with coordinates failed!");
  }
  if (anomalyCount === 0 || issueCount === 0 || delayedCount === 0) {
    throw new Error("Expected delayed/anomaly/issues to be detected!");
  }
  console.log("\nSMOKE TEST PASSED ✔");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
