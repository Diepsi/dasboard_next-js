import ExcelJS from "exceljs";
import { processShipmentWorkbook } from "../src/lib/import/processor";
import { db } from "../src/lib/db";

const TOTAL_ROWS = 30_000;

function dmy(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}/${date.getFullYear()}`;
}

async function buildLargeWorkbook(): Promise<Buffer> {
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
    "Keterangan",
  ]);

  const day = 86_400_000;
  const now = Date.now();
  const vendors = ["JNE Express", "J&T Cargo", "SiCepat Ekspres"];
  const hubs = ["CGK", "BDO", "SUB", "SMG", "KNO", "DPS"];

  for (let i = 0; i < TOTAL_ROWS; i++) {
    const origin = hubs[i % hubs.length];
    const destination = hubs[(i + 3) % hubs.length];
    const sla = (i % 4) + 2;
    const shippedAt = new Date(now - ((i % 56) + 1) * day);
    const roll = i % 10;
    let status = "Terkirim";
    let deliveredAt: string | null = null;

    if (roll < 6) {
      deliveredAt = dmy(new Date(shippedAt.getTime() + (sla + (i % 5) - 1) * day));
    } else if (roll < 8) {
      status = "Perjalanan";
    } else if (roll === 8) {
      status = "Terlambat";
    } else {
      status = "Gagal";
    }

    sheet.addRow([
      `STR-10000${i}`,
      vendors[i % vendors.length],
      origin,
      destination,
      status,
      dmy(shippedAt),
      deliveredAt,
      sla,
      i % 50 === 0 ? `catatan operasional baris ${i}` : null,
    ]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

async function main(): Promise<void> {
  console.log(`Generating ${TOTAL_ROWS} rows xlsx...`);
  const buildStart = performance.now();
  const buffer = await buildLargeWorkbook();
  console.log(
    `File dibuat: ${(buffer.byteLength / (1024 * 1024)).toFixed(2)} MB dalam ${((performance.now() - buildStart) / 1000).toFixed(1)}s`
  );

  console.log("Processing...\n");
  const processStart = performance.now();
  const result = await processShipmentWorkbook(buffer, "stress-test.xlsx");
  const elapsedSeconds = (performance.now() - processStart) / 1000;

  console.log("=== STRESS RESULT ===");
  console.log(`Total rows        : ${result.totalRows}`);
  console.log(`Processed         : ${result.processedRows}`);
  console.log(`Skipped           : ${result.skippedRows}`);
  console.log(`Vendors upserted  : ${result.vendorsUpserted}`);
  console.log(`Shipments upserted: ${result.shipmentsUpserted}`);
  console.log(`Anomalies flagged : ${result.anomaliesFlagged}`);
  console.log(`Durasi proses     : ${elapsedSeconds.toFixed(1)} detik`);

  const batchCount = await db.importBatch.count({ where: { filename: "stress-test.xlsx" } });
  await db.$disconnect();

  if (result.processedRows !== TOTAL_ROWS || batchCount !== 1) {
    throw new Error("Stress test gagal: jumlah baris tidak sesuai!");
  }
  console.log("\nSTRESS TEST PASSED ✔");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
