"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CheckCircle2, FileSpreadsheet, FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { importShipmentsAction } from "@/actions/import";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/constants";

const ACCEPTED_TYPES = ".xlsx,.csv";
const MAX_BYTES = 20 * 1024 * 1024;

function formatMaxSize(): string {
  return `${Math.round(MAX_BYTES / (1024 * 1024))} MB`;
}

export function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPending, startTransition] = useTransition();

  function acceptFile(selected: File | null | undefined) {
    if (!selected) return;
    if (selected.size > MAX_BYTES) {
      toast.error(`Ukuran file melebihi batas maksimal ${formatMaxSize()}.`);
      return;
    }
    setFile(selected);
  }

  function clearFile() {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function startUpload() {
    if (!file || isPending) return;

    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      try {
        const result = await importShipmentsAction(formData);

        if (result.success) {
          const data = result.data;
          toast.success("Impor selesai", {
            description: `${formatNumber(data.processedRows)} baris diproses · ${data.vendorsUpserted} vendor · ${data.locationsUpserted} lokasi · ${data.anomaliesFlagged} anomali terdeteksi${data.skippedRows > 0 ? ` · ${data.skippedRows} baris dilewati` : ""}`,
          });
          router.refresh();
        } else {
          toast.error("Impor gagal", { description: result.error });
        }
      } catch {
        toast.error("Impor gagal", {
          description: "Terjadi kesalahan jaringan atau server. Silakan coba lagi.",
        });
      } finally {
        clearFile();
      }
    });
  }

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        aria-label="Area unggah file Excel"
        onClick={() => !isPending && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!isPending) inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (!isPending) acceptFile(event.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-10 text-center transition-colors",
          isDragging
            ? "border-primary bg-primary/5"
            : "border-border hover:border-muted-foreground/40 hover:bg-accent/40",
          isPending && "pointer-events-none opacity-60"
        )}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <FileUp className="h-6 w-6" />
        </span>
        <div>
          <p className="text-sm font-medium">
            Tarik & letakkan file di sini, atau klik untuk memilih
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Format .xlsx atau .csv, maksimal {formatMaxSize()}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          className="hidden"
          onChange={(event) => acceptFile(event.target.files?.[0])}
        />
      </div>

      {file ? (
        <div className="flex items-center gap-3 rounded-md border bg-card px-4 py-3">
          <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">
              {(file.size / 1024).toFixed(1)} KB
            </p>
          </div>
          {!isPending ? (
            <Button variant="ghost" size="icon" onClick={clearFile} aria-label="Hapus file terpilih">
              <X className="h-4 w-4" />
            </Button>
          ) : null}
          <Button onClick={startUpload} disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Mulai Impor
              </>
            )}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
