"use client";

import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { EmptyState } from "@/components/empty-state";

const chartConfig = {
  amount: { label: "Cumulative earnings" },
} satisfies ChartConfig;

const dayFormatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export function EarningsChart({ data }: { data: { date: string; amount: number }[] }) {
  const points = useMemo(() => {
    if (data.length === 0) return [];

    // Bucket by day and keep a running cumulative total — the story here is
    // "earnings so far," not each individual credit event.
    const byDay = new Map<string, number>();
    for (const { date, amount } of data) {
      const day = date.slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + amount);
    }

    let running = 0;
    return Array.from(byDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, amount]) => {
        running += amount;
        return { day, label: dayFormatter.format(new Date(day)), amount: running };
      });
  }, [data]);

  if (points.length === 0) {
    return (
      <EmptyState
        title="No earnings yet"
        description="Once an admin credits a demo earning to one of your investments, this chart fills in."
      />
    );
  }

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <AreaChart data={points} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="earningsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.03} />
          </linearGradient>
        </defs>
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
        <ChartTooltip
          cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
          content={<ChartTooltipContent indicator="line" />}
        />
        <Area
          dataKey="amount"
          type="monotone"
          stroke="var(--primary)"
          strokeWidth={2}
          strokeLinecap="round"
          fill="url(#earningsFill)"
          dot={{ r: 4, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }}
          activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
