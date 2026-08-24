-- AlterEnum
BEGIN;
CREATE TYPE "ImportType_new" AS ENUM ('FIRST_MILE', 'MIDDLE_MILE', 'LAST_MILE', 'SLA_ALL', 'ISSUES');
ALTER TABLE "public"."ImportBatch" ALTER COLUMN "importType" DROP DEFAULT;
ALTER TABLE "ImportBatch" ALTER COLUMN "importType" TYPE "ImportType_new" USING ("importType"::text::"ImportType_new");
ALTER TYPE "ImportType" RENAME TO "ImportType_old";
ALTER TYPE "ImportType_new" RENAME TO "ImportType";
DROP TYPE "public"."ImportType_old";
ALTER TABLE "ImportBatch" ALTER COLUMN "importType" SET DEFAULT 'SLA_ALL';
COMMIT;

-- AlterTable
ALTER TABLE "ImportBatch" ALTER COLUMN "importType" SET DEFAULT 'SLA_ALL';

-- AlterTable
ALTER TABLE "Shipment" ALTER COLUMN "slaTargetDays" DROP NOT NULL,
ALTER COLUMN "slaTargetDays" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "Shipment_status_idx" ON "Shipment"("status");

-- CreateIndex
CREATE INDEX "Shipment_trackingNumber_idx" ON "Shipment"("trackingNumber");

-- CreateIndex
CREATE INDEX "Shipment_isDelayed_idx" ON "Shipment"("isDelayed");

-- CreateIndex
CREATE INDEX "Shipment_vendorId_idx" ON "Shipment"("vendorId");

-- CreateIndex
CREATE UNIQUE INDEX "Vendor_name_key" ON "Vendor"("name");

