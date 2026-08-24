"use server";

import { revalidatePath } from "next/cache";
import {
  IMPORT_ALLOWED_EXTENSIONS,
  IMPORT_MAX_FILE_BYTES,
} from "@/lib/constants";
import { ImportError, processShipmentWorkbook } from "@/lib/import/processor";
import type { ActionResult, ImportProcessResult } from "@/types";

function getFileExtension(filename: string): string {
  const index = filename.lastIndexOf(".");
  return index === -1 ? "" : filename.slice(index).toLowerCase();
}

export async function importShipmentsAction(
  formData: FormData
): Promise<ActionResult<ImportProcessResult>> {
  try {
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "File tidak ditemukan. Silakan pilih file terlebih dahulu." };
    }

    const extension = getFileExtension(file.name);
    if (!IMPORT_ALLOWED_EXTENSIONS.includes(extension as (typeof IMPORT_ALLOWED_EXTENSIONS)[number])) {
      return {
        success: false,
        error: `Format file "${extension || "tanpa ekstensi"}" tidak didukung. Gunakan .xlsx atau .csv.`,
      };
    }

    if (file.size > IMPORT_MAX_FILE_BYTES) {
      const maxMb = Math.round(IMPORT_MAX_FILE_BYTES / (1024 * 1024));
      return { success: false, error: `Ukuran file melebihi batas maksimal ${maxMb} MB.` };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await processShipmentWorkbook(buffer, file.name);

    revalidatePath("/imports");
    revalidatePath("/");
    revalidatePath("/shipments");
    revalidatePath("/issues");
    revalidatePath("/analytics");

    return { success: true, data: result };
  } catch (error) {
    if (error instanceof ImportError) {
      return { success: false, error: error.message };
    }
    console.error("[importShipmentsAction] Unexpected error:", error);
    return {
      success: false,
      error: "Terjadi kesalahan tak terduga saat memproses file. Silakan coba lagi.",
    };
  }
}
