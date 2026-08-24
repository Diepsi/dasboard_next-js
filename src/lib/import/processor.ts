import ExcelJS from "exceljs";
import type { Worksheet } from "exceljs";
import { Readable } from "node:stream";
import type { ImportType } from "@prisma/client";
import { db } from "@/lib/db";
import {
  buildHeaderMap,
  normalizeShipmentRow,
  REQUIRED_FIELDS,
} from "@/lib/normalizers/shipment";
import { detectAnomalies } from "@/lib/services/anomaly";
import { IMPORT_CHUNK_SIZE } from "@/lib/constants";
import type { ImportProcessResult, RowError } from "@/types";

export class ImportError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "ImportError";
  }
}

async function loadWorksheet(source: Buffer, filename: string): Promise<Worksheet> {
  const workbook = new ExcelJS.Workbook();

  if (filename.toLowerCase().endsWith(".csv")) {
    const stream = Readable.from([source.toString("utf-8")]);
    const sheet = await workbook.csv.read(stream);
    if (!sheet) throw new ImportError("File CSV tidak berisi worksheet yang valid.");
    return sheet;
  }

  try {
    await workbook.xlsx.load(source as unknown as ArrayBuffer);
  } catch {
    throw new ImportError(
      "Gagal membaca file. Pastikan format benar-benar .xlsx atau .csv dan tidak rusak."
    );
  }

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new ImportError("File Excel tidak berisi worksheet.");
  return sheet;
}

function readRowCells(sheet: Worksheet, rowNumber: number): string[] {
  const row = sheet.getRow(rowNumber);
  const values: unknown[] = Array.from({ length: row.cellCount }, (_, i) => row.getCell(i + 1).value);
  return values.map((value) => {
    if (value === null || value === undefined) return "";
    if (value instanceof Date) return value.toISOString();
    if (typeof value === "object") {
      const record = value as Record<string, unknown>;
      if ("text" in record) return String(record.text ?? "");
      if ("result" in record) return String(record.result ?? "");
      if ("richText" in record && Array.isArray(record.richText)) {
        return record.richText
          .map((part) =>
            typeof part === "object" && part !== null && "text" in part ? String(part.text) : ""
          )
          .join("");
      }
      return "";
    }
    return String(value).trim();
  });
}

export async function processShipmentWorkbook(
  source: Buffer,
  filename: string,
  importType: ImportType = "SLA_ALL"
): Promise<ImportProcessResult> {
  const sheet = await loadWorksheet(source, filename);

  const headers = readRowCells(sheet, 1);
  const headerMap = buildHeaderMap(headers);

  const missingFields = REQUIRED_FIELDS.filter((field) => headerMap[field] === undefined);
  if (missingFields.length > 0) {
    throw new ImportError(
      `Kolom wajib tidak ditemukan: ${missingFields.join(", ")}. Header terdeteksi: ${headers
        .filter(Boolean)
        .join(" | ")}`
    );
  }

  const batch = await db.importBatch.create({
    data: { filename, importType, status: "PROCESSING" },
  });

  try {
    const normalizedRows: ReturnType<typeof normalizeShipmentRow>[] = [];
    const errors: RowError[] = [];
    let skippedRows = 0;

    for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
      const cells = readRowCells(sheet, rowNumber);
      if (cells.every((cell) => cell === "")) continue;

      try {
        normalizedRows.push(normalizeShipmentRow({ headerMap, cells, rowIndex: rowNumber }));
      } catch (error) {
        skippedRows += 1;
        errors.push({
          row: rowNumber,
          message: error instanceof Error ? error.message : "Baris tidak valid.",
        });
      }
    }

    await db.importBatch.update({
      where: { id: batch.id },
      data: { totalRows: normalizedRows.length + skippedRows },
    });

    if (normalizedRows.length === 0) {
      throw new ImportError("Tidak ada baris data valid yang bisa diproses dari file ini.");
    }

    const vendorCodes = [...new Set(normalizedRows.map((row) => row.vendorCode))];
    const vendorNameByCode = new Map<string, string>();
    for (const row of normalizedRows) {
      if (!vendorNameByCode.has(row.vendorCode)) {
        vendorNameByCode.set(row.vendorCode, row.vendorName);
      }
    }

    const [vendorsByCode, vendorsByName] = await Promise.all([
      db.vendor.findMany({
        where: { code: { in: vendorCodes } },
        select: { id: true, code: true },
      }),
      db.vendor.findMany({
        where: { name: { in: [...vendorNameByCode.values()] } },
        select: { id: true, name: true },
      }),
    ]);

    const vendorIdByCode = new Map(vendorsByCode.map((v) => [v.code, v.id]));
    const vendorIdByName = new Map(vendorsByName.map((v) => [v.name, v.id]));

    for (const code of vendorCodes) {
      if (vendorIdByCode.has(code)) continue;

      const name = vendorNameByCode.get(code) ?? code;
      const existingId = vendorIdByName.get(name);
      if (existingId) {
        vendorIdByCode.set(code, existingId);
        continue;
      }

      const created = await db.vendor.create({ data: { code, name } });
      vendorIdByCode.set(code, created.id);
      vendorIdByName.set(name, created.id);
    }

    const vendorsUpserted = new Set(vendorIdByCode.values()).size;

    const hubCodes = [
      ...new Set(
        normalizedRows.flatMap((row) =>
          row.originHub === "UNKNOWN"
            ? [row.destinationHub]
            : [row.originHub, row.destinationHub]
        )
      ),
    ];
    const locationMetaByCode = new Map<string, { name?: string; latitude?: number | null; longitude?: number | null }>();
    for (const row of normalizedRows) {
      if (!locationMetaByCode.has(row.destinationHub)) {
        locationMetaByCode.set(row.destinationHub, {
          name: row.locationName || undefined,
          latitude: row.latitude,
          longitude: row.longitude,
        });
      }
    }

    for (const code of hubCodes) {
      const meta = locationMetaByCode.get(code);
      await db.location.upsert({
        where: { code },
        update: {},
        create: {
          code,
          name: meta?.name ?? code,
          latitude: meta?.latitude ?? null,
          longitude: meta?.longitude ?? null,
        },
      });
    }

    const locations = await db.location.findMany({
      where: { code: { in: hubCodes } },
      select: { id: true, code: true },
    });
    const locationIdByCode = new Map(locations.map((l) => [l.code, l.id]));

    let processedRows = 0;
    let shipmentsUpserted = 0;

    for (let offset = 0; offset < normalizedRows.length; offset += IMPORT_CHUNK_SIZE) {
      const chunk = normalizedRows.slice(offset, offset + IMPORT_CHUNK_SIZE);

      await db.$transaction(async (tx) => {
        for (const row of chunk) {
          const vendorId = vendorIdByCode.get(row.vendorCode);
          if (!vendorId) continue;

          const locationId = locationIdByCode.get(row.destinationHub);

          await tx.shipment.upsert({
            where: { trackingNumber: row.trackingNumber },
            update: {
              vendorId,
              locationId,
              originHub: row.originHub,
              destinationHub: row.destinationHub,
              status: row.status,
              shippedAt: row.shippedAt,
              deliveredAt: row.deliveredAt,
              leadTimeDays: row.leadTimeDays,
              slaTargetDays: row.slaTargetDays,
              isDelayed: row.isDelayed,
              importBatchId: batch.id,
            },
            create: {
              trackingNumber: row.trackingNumber,
              vendorId,
              locationId,
              originHub: row.originHub,
              destinationHub: row.destinationHub,
              status: row.status,
              shippedAt: row.shippedAt,
              deliveredAt: row.deliveredAt,
              leadTimeDays: row.leadTimeDays,
              slaTargetDays: row.slaTargetDays,
              isDelayed: row.isDelayed,
              importBatchId: batch.id,
            },
          });
          shipmentsUpserted += 1;
        }
      });

      processedRows += chunk.length;
      await db.importBatch.update({
        where: { id: batch.id },
        data: { processedRows },
      });
    }

    const anomaly = await detectAnomalies(batch.id);

    await db.importBatch.update({
      where: { id: batch.id },
      data: { status: "COMPLETED" },
    });

    return {
      batchId: batch.id,
      filename,
      importType,
      totalRows: normalizedRows.length + skippedRows,
      processedRows,
      skippedRows,
      vendorsUpserted,
      locationsUpserted: hubCodes.length,
      shipmentsUpserted,
      anomaliesFlagged: anomaly.transitAnomalies + anomaly.hubBottlenecks,
      errors,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Terjadi kesalahan saat memproses file.";
    await db.importBatch.update({
      where: { id: batch.id },
      data: { status: "FAILED", errorMessage: message.slice(0, 500) },
    }).catch(() => undefined);
    throw error instanceof ImportError ? error : new ImportError(message);
  }
}
