"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { VendorPerformanceRow } from "@/types";

interface VendorPerformanceChartProps {
  data: VendorPerformanceRow[];
}

export function VendorPerformanceChart({ data }: VendorPerformanceChartProps) {
  const chartData = data.map((row) => ({
    vendor: row.vendorCode,
    onTime: Math.round(row.onTimeRate * 1000) / 10,
    delayedPercent:
      row.totalShipments > 0
        ? Math.round((row.delayed / row.totalShipments) * 1000) / 10
        : 0,
  }));

  return (
    <div className="h-72 w-full" role="img" aria-label="Grafik performa vendor">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tickFormatter={(value: number) => `${value}%`}
          />
          <YAxis
            type="category"
            dataKey="vendor"
            tickLine={false}
            axisLine={false}
            fontSize={12}
            width={48}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.4 }}
            formatter={(value) => [`${Number(value)}%`]}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid var(--border)",
              backgroundColor: "var(--card)",
              color: "var(--card-foreground)",
              fontSize: 12,
            }}
          />
          <Bar dataKey="onTime" name="On-Time" fill="var(--chart-2)" radius={[0, 4, 4, 0]} maxBarSize={18} />
          <Bar dataKey="delayedPercent" name="Delay" fill="#f59e0b" radius={[0, 4, 4, 0]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
