import type { Prisma } from "@prisma/client";
import { PackageSearch, TimerReset } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ShipmentFilters } from "@/components/shipments/shipment-filters";
import { ShipmentPagination } from "@/components/shipments/shipment-pagination";
import { ShipmentStatusBadge } from "@/components/shared/status-badge";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/constants";
import type { PaginatedResult, ShipmentListFilters } from "@/types";

export const dynamic = "force-dynamic";

const DEFAULT_PAGE_SIZE = 15;
const VALID_STATUSES = [
  "PENDING",
  "INBOUND",
  "IN_TRANSIT",
  "DELIVERED",
  "FAILED",
  "DELAYED",
] as const;

function parseFilters(params: Record<string, string | undefined>): ShipmentListFilters {
  const query = (params.q ?? "").trim().slice(0, 64);
  const rawStatus = params.status ?? "ALL";
  const status = VALID_STATUSES.includes(rawStatus as (typeof VALID_STATUSES)[number])
    ? (rawStatus as ShipmentListFilters["status"])
    : "ALL";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  return { query, status, page, pageSize: DEFAULT_PAGE_SIZE };
}

async function getShipments(
  filters: ShipmentListFilters
): Promise<PaginatedResult<Prisma.ShipmentGetPayload<{ select: ShipmentListSelect }>>> {
  const where: Prisma.ShipmentWhereInput = {
    ...(filters.query ? { trackingNumber: { contains: filters.query } } : {}),
    ...(filters.status !== "ALL" ? { status: filters.status } : {}),
  };

  const [items, total] = await Promise.all([
    db.shipment.findMany({
      where,
      select: shipmentListSelect,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }),
    db.shipment.count({ where }),
  ]);

  return {
    items,
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

const shipmentListSelect = {
  id: true,
  trackingNumber: true,
  originHub: true,
  destinationHub: true,
  status: true,
  leadTimeDays: true,
  slaTargetDays: true,
  isDelayed: true,
  hasAnomaly: true,
  shippedAt: true,
  deliveredAt: true,
  vendor: { select: { code: true, name: true } },
  location: { select: { code: true, name: true } },
} satisfies Prisma.ShipmentSelect;

type ShipmentListSelect = typeof shipmentListSelect;

export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const result = await getShipments(filters);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Shipments</h1>
        <p className="text-sm text-muted-foreground">
          Master data pengiriman beserta status dan kepatuhan SLA.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Pengiriman</CardTitle>
          <CardDescription>
            {formatNumber(result.total)} pengiriman ditemukan
            {filters.query ? ` untuk resi "${filters.query}"` : ""}
          </CardDescription>
          <ShipmentFilters />
        </CardHeader>
        <CardContent className="space-y-4">
          {result.items.length === 0 ? (
            <EmptyState query={filters.query} />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Resi</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Rute</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Lokasi Terkini</TableHead>
                    <TableHead className="text-right">SLA Target → Lead Time</TableHead>
                    <TableHead className="text-center">Delay</TableHead>
                    <TableHead className="text-right">Tgl Kirim</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.items.map((shipment) => (
                    <TableRow key={shipment.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        {shipment.trackingNumber}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{shipment.vendor.code}</span>
                        <span className="block text-xs text-muted-foreground">
                          {shipment.vendor.name}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">
                        {shipment.originHub}
                        <span className="mx-1 text-muted-foreground">→</span>
                        {shipment.destinationHub}
                      </TableCell>
                      <TableCell>
                        <ShipmentStatusBadge status={shipment.status} />
                      </TableCell>
                      <TableCell className="text-sm">
                        {shipment.location ? (
                          <>
                            {shipment.location.name}
                            <span className="block font-mono text-xs text-muted-foreground">
                              {shipment.location.code}
                            </span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-sm tabular-nums">
                        {shipment.slaTargetDays !== null ? (
                          <>
                            {shipment.slaTargetDays} hari
                            <span className="mx-1 text-muted-foreground">→</span>
                            {shipment.leadTimeDays !== null
                              ? `${shipment.leadTimeDays} hari`
                              : "berjalan"}
                          </>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {shipment.isDelayed ? (
                          <Badge
                            variant="outline"
                            className="border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          >
                            <TimerReset className="mr-1 h-3 w-3" />
                            Delayed
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                        {shipment.hasAnomaly ? (
                          <Badge variant="destructive" className="ml-1 text-[10px]">
                            Anomali
                          </Badge>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {formatDate(shipment.shippedAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <ShipmentPagination
                page={result.page}
                totalPages={result.totalPages}
                total={result.total}
                searchParams={{ q: filters.query, status: filters.status }}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyState({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed py-16">
      <PackageSearch className="h-8 w-8 text-muted-foreground" />
      <p className="text-sm font-medium">Tidak ada pengiriman ditemukan</p>
      <p className="max-w-xs text-center text-xs text-muted-foreground">
        {query
          ? `Tidak ada data yang cocok dengan pencarian "${query}". Coba kata kunci lain.`
          : "Impor file Excel terlebih dahulu atau ubah filter status."}
      </p>
    </div>
  );
}
