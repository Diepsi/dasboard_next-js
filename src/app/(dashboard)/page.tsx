import Link from "next/link";
import { Boxes, Target, TimerReset, Truck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/dashboard/kpi-card";
import { WeeklyTrendChart } from "@/components/dashboard/weekly-trend-chart";
import { VendorPerformanceChart } from "@/components/dashboard/vendor-performance-chart";
import { getOverviewKpis, getVendorPerformance, getWeeklyTrend } from "@/lib/services/analytics";
import { formatNumber, formatPercent } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const [kpis, weeklyTrend, vendorPerformance] = await Promise.all([
    getOverviewKpis(),
    getWeeklyTrend(),
    getVendorPerformance(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Ringkasan performa operasional logistik secara real-time.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Shipments"
          value={formatNumber(kpis.totalShipments)}
          description="Seluruh pengiriman tercatat"
          icon={Boxes}
        />
        <KpiCard
          title="In-Transit"
          value={formatNumber(kpis.inTransit)}
          description="Sedang dalam perjalanan / inbound"
          icon={Truck}
          tone="neutral"
        />
        <KpiCard
          title="SLA Breaches"
          value={formatNumber(kpis.delayedSlas)}
          description="Pengiriman melewati target SLA"
          icon={TimerReset}
          tone="danger"
        />
        <KpiCard
          title="On-Time Rate"
          value={kpis.delivered > 0 ? formatPercent(kpis.onTimeRate) : "-"}
          description={`${formatNumber(kpis.delivered)} pengiriman terkirim`}
          icon={Target}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tren Pengiriman Mingguan</CardTitle>
            <CardDescription>Total pengiriman vs delay dalam 8 minggu terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            {weeklyTrend.length > 0 ? (
              <WeeklyTrendChart data={weeklyTrend} />
            ) : (
              <EmptyChartState message="Belum ada data tren. Impor file Excel untuk memulai." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Performa Vendor</CardTitle>
            <CardDescription>Persentase on-time vs delay per vendor</CardDescription>
          </CardHeader>
          <CardContent>
            {vendorPerformance.length > 0 ? (
              <VendorPerformanceChart data={vendorPerformance} />
            ) : (
              <EmptyChartState message="Belum ada data vendor." />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Aksi Cepat</CardTitle>
          <CardDescription>Kelola operasional harian Anda</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href="/imports"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Impor Data Excel
          </Link>
          <Link
            href="/shipments"
            className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            Lihat Semua Shipments
          </Link>
          <Link
            href="/issues"
            className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent"
          >
            Tangani Isu Terbuka
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-72 items-center justify-center rounded-md border border-dashed">
      <p className="max-w-xs text-center text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
