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
import { VendorPerformanceChart } from "@/components/dashboard/vendor-performance-chart";
import { getRoutePerformance, getVendorPerformance } from "@/lib/services/analytics";
import { formatNumber, formatPercent } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const [vendors, routes] = await Promise.all([
    getVendorPerformance(),
    getRoutePerformance(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Analisis kepatuhan SLA per vendor dan per rute pengiriman.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Performa SLA per Vendor</CardTitle>
          <CardDescription>Perbandingan tingkat on-time dan delay antar vendor</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {vendors.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Belum ada data vendor untuk dianalisis.
            </p>
          ) : (
            <>
              <VendorPerformanceChart data={vendors} />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Delivered</TableHead>
                    <TableHead className="text-right">Delayed</TableHead>
                    <TableHead className="text-right">On-Time Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vendors.map((vendor) => (
                    <TableRow key={vendor.vendorId}>
                      <TableCell>
                        <span className="text-sm font-medium">{vendor.vendorName}</span>
                        <span className="block font-mono text-xs text-muted-foreground">
                          {vendor.vendorCode}
                        </span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatNumber(vendor.totalShipments)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatNumber(vendor.delivered)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-amber-600 dark:text-amber-400">
                        {formatNumber(vendor.delayed)}
                      </TableCell>
                      <TableCell
                        className={`text-right font-medium tabular-nums ${
                          vendor.onTimeRate >= 0.8
                            ? "text-emerald-600 dark:text-emerald-400"
                            : vendor.onTimeRate >= 0.6
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {formatPercent(vendor.onTimeRate)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Performa per Rute / Hub</CardTitle>
          <CardDescription>
            Rata-rata lead time vs target SLA pada rute tersibuk (min. 3 pengiriman)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {routes.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Belum ada data rute yang cukup untuk dianalisis.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rute</TableHead>
                  <TableHead className="text-right">Volume</TableHead>
                  <TableHead className="text-right">Rata-rata Lead Time</TableHead>
                  <TableHead className="text-right">Target SLA</TableHead>
                  <TableHead className="text-right">Delay Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {routes.map((route) => (
                  <TableRow key={`${route.originHub}-${route.destinationHub}`}>
                    <TableCell className="font-mono text-sm font-medium">
                      {route.originHub}
                      <span className="mx-1 font-sans text-muted-foreground">→</span>
                      {route.destinationHub}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(route.totalShipments)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {route.avgLeadTimeDays !== null ? `${route.avgLeadTimeDays.toFixed(1)} hari` : "-"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      ~{route.avgSlaTargetDays.toFixed(1)} hari
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium tabular-nums ${
                        route.delayRate >= 0.3
                          ? "text-red-600 dark:text-red-400"
                          : route.delayRate >= 0.15
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {formatPercent(route.delayRate)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
