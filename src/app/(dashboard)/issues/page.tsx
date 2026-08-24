import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { IssueStatusBadge } from "@/components/shared/status-badge";
import { IssueStatusSelect } from "@/components/issues/issue-status-select";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/constants";

export const dynamic = "force-dynamic";

const issueListSelect = {
  id: true,
  issueType: true,
  description: true,
  status: true,
  createdAt: true,
  shipment: {
    select: {
      trackingNumber: true,
      originHub: true,
      destinationHub: true,
      vendor: { select: { code: true } },
    },
  },
} satisfies Prisma.ShipmentIssueSelect;

type IssueListItem = Prisma.ShipmentIssueGetPayload<{ select: typeof issueListSelect }>;

async function getIssues(): Promise<{ open: IssueListItem[]; resolvedCount: number }> {
  const [open, resolvedCount] = await Promise.all([
    db.shipmentIssue.findMany({
      where: { status: { not: "RESOLVED" } },
      select: issueListSelect,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
    }),
    db.shipmentIssue.count({ where: { status: "RESOLVED" } }),
  ]);
  return { open, resolvedCount };
}

function formatIssueType(issueType: string): string {
  return issueType
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default async function IssuesPage() {
  const { open, resolvedCount } = await getIssues();
  const inProgressCount = open.filter((issue) => issue.status === "IN_PROGRESS").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Operational Issues</h1>
        <p className="text-sm text-muted-foreground">
          Daftar isu pengiriman terbuka beserta aksi penanganannya.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Isu Terbuka</CardTitle>
          <CardDescription>
            {open.length} isu menunggu penanganan · {inProgressCount} sedang diproses ·{" "}
            {resolvedCount} telah selesai
          </CardDescription>
        </CardHeader>
        <CardContent>
          {open.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed py-14">
              <ClipboardList className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm font-medium">Tidak ada isu terbuka</p>
              <p className="text-xs text-muted-foreground">
                Semua isu operasional telah terselesaikan. Kerja bagus!
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Resi</TableHead>
                  <TableHead>Jenis Isu</TableHead>
                  <TableHead>Deskripsi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Penanganan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {open.map((issue) => (
                  <TableRow key={issue.id}>
                    <TableCell>
                      <span className="font-mono text-xs font-medium">
                        {issue.shipment.trackingNumber}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {issue.shipment.vendor.code} · {issue.shipment.originHub}
                        <span className="mx-0.5">→</span>
                        {issue.shipment.destinationHub}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-medium">
                        {formatIssueType(issue.issueType)}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="line-clamp-2 text-sm">{issue.description}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Dilaporkan {formatDate(issue.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <IssueStatusBadge status={issue.status} />
                    </TableCell>
                    <TableCell>
                      <IssueStatusSelect issueId={issue.id} status={issue.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Butuh memeriksa detail pengiriman? Buka halaman{" "}
        <Link href="/shipments" className="underline underline-offset-4 hover:text-foreground">
          Shipments
        </Link>{" "}
        dan cari nomor resi terkait.
      </p>
    </div>
  );
}
