import { db } from "../src/lib/db";

const args = process.argv.slice(2);
const includeVendors = args.includes("--vendors");

async function main(): Promise<void> {
  console.log(
    includeVendors
      ? "Reset data operasional + master vendor..."
      : "Reset data operasional (shipment, isu, batch)..."
  );

  const issues = await db.shipmentIssue.deleteMany();
  const shipments = await db.shipment.deleteMany();
  const batches = await db.importBatch.deleteMany();

  console.log(`- ShipmentIssue dihapus : ${issues.count}`);
  console.log(`- Shipment dihapus      : ${shipments.count}`);
  console.log(`- ImportBatch dihapus   : ${batches.count}`);

  if (includeVendors) {
    const vendors = await db.vendor.deleteMany();
    console.log(`- Vendor dihapus        : ${vendors.count}`);
  }

  const [remainingShipments, remainingIssues, remainingBatches, remainingVendors] =
    await Promise.all([
      db.shipment.count(),
      db.shipmentIssue.count(),
      db.importBatch.count(),
      db.vendor.count(),
    ]);

  console.log("\n=== SISA DATA ===");
  console.log(`Shipment     : ${remainingShipments}`);
  console.log(`Issue        : ${remainingIssues}`);
  console.log(`ImportBatch  : ${remainingBatches}`);
  console.log(`Vendor       : ${remainingVendors}`);

  if (
    remainingShipments > 0 ||
    remainingIssues > 0 ||
    remainingBatches > 0 ||
    (includeVendors && remainingVendors > 0)
  ) {
    throw new Error("Reset tidak tuntas!");
  }

  console.log("\nRESET SELESAI ✔");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => void db.$disconnect());
