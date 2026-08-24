"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeeklyTrendPoint } from "@/types";

interface WeeklyTrendChartProps {
  data: WeeklyTrendPoint[];
}

function formatWeekLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(date);
}

export function WeeklyTrendChart({ data }: WeeklyTrendChartProps) {
  const chartData = data.map((point) => ({
    ...point,
    label: formatWeekLabel(point.weekStart),
  }));

  return (
    <div className="h-72 w-full" role="img" aria-label="Grafik tren pengiriman mingguan">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="fillDelayed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            fontSize={12}
            tickMargin={8}
          />
          <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
          <Tooltip
            cursor={{ strokeDasharray: "4 4" }}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid var(--border)",
              backgroundColor: "var(--card)",
              color: "var(--card-foreground)",
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey="total"
            name="Total"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#fillTotal)"
          />
          <Area
            type="monotone"
            dataKey="delayed"
            name="Delay"
            stroke="#f59e0b"
            strokeWidth={2}
            fill="url(#fillDelayed)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
