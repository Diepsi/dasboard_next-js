import { FileSpreadsheet } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { BatchStatusBadge } from "@/components/shared/status-badge";
import { UploadDropzone } from "@/components/imports/upload-dropzone";
import { db } from "@/lib/db";
import { formatDate, formatNumber, IMPORT_TYPE_LABEL } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function ImportsPage() {
  const batches = await db.importBatch.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      filename: true,
      importType: true,
      totalRows: true,
      processedRows: true,
      status: true,
      errorMessage: true,
      createdAt: true,
      _count: { select: { shipments: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import Hub</h1>
        <p className="text-sm text-muted-foreground">
          Unggah file log Excel dan pantau riwayat pemrosesan batch.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unggah File Excel</CardTitle>
          <CardDescription>
            Sistem akan memetakan kolom secara otomatis (contoh: &quot;No Resi&quot; → Tracking
            Number), menghitung delay SLA, dan mendeteksi anomali.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UploadDropzone />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Batch Import</CardTitle>
          <CardDescription>20 batch terakhir beserta status pemrosesannya</CardDescription>
        </CardHeader>
        <CardContent>
          {batches.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed py-14">
              <FileSpreadsheet className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">Belum ada riwayat impor</p>
              <p className="text-xs text-muted-foreground">
                Unggah file pertama Anda melalui form di atas.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama File</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead className="text-right">Baris Diproses</TableHead>
                  <TableHead className="min-w-36">Progres</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((batch) => {
                  const percent =
                    batch.totalRows > 0
                      ? Math.round((batch.processedRows / batch.totalRows) * 100)
                      : 0;
                  return (
                    <TableRow key={batch.id}>
                      <TableCell className="max-w-52">
                        <p className="truncate text-sm font-medium">{batch.filename}</p>
                        {batch.errorMessage ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-red-600 dark:text-red-400">
                            {batch.errorMessage}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {IMPORT_TYPE_LABEL[batch.importType]}
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums">
                        {formatNumber(batch.processedRows)} / {formatNumber(batch.totalRows)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={percent} className="h-2 w-full max-w-28" />
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {percent}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <BatchStatusBadge status={batch.status} />
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {formatDate(batch.createdAt)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
