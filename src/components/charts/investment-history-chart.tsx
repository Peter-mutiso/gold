"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { EmptyState } from "@/components/empty-state";

const chartConfig = {
  amount: { label: "Invested" },
} satisfies ChartConfig;

const monthFormatter = new Intl.DateTimeFormat(undefined, { month: "short", year: "2-digit" });

export function InvestmentHistoryChart({ data }: { data: { date: string; amount: number }[] }) {
  const points = useMemo(() => {
    if (data.length === 0) return [];

    const byMonth = new Map<string, number>();
    for (const { date, amount } of data) {
      const month = date.slice(0, 7); // YYYY-MM
      byMonth.set(month, (byMonth.get(month) ?? 0) + amount);
    }

    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, amount]) => ({
        month,
        label: monthFormatter.format(new Date(`${month}-01T00:00:00`)),
        amount,
      }));
  }, [data]);

  if (points.length === 0) {
    return (
      <EmptyState
        title="No investments yet"
        description="Invest in a mining package to see your investment history here."
      />
    );
  }

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <BarChart data={points} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          stroke="var(--muted-foreground)"
          fontSize={12}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={48}
          stroke="var(--muted-foreground)"
          fontSize={12}
          tickFormatter={(v: number) => v.toLocaleString()}
        />
        <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltipContent />} />
        <Bar dataKey="amount" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ChartContainer>
  );
}
