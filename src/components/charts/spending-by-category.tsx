"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { CategoryBreakdown } from "@/lib/dashboard";

const COLORS = [
  "hsl(221, 83%, 53%)",  // blue
  "hsl(262, 83%, 58%)",  // purple
  "hsl(142, 71%, 45%)",  // green
  "hsl(38, 92%, 50%)",   // orange
  "hsl(346, 77%, 50%)",  // red
  "hsl(199, 89%, 48%)",  // cyan
  "hsl(47, 96%, 53%)",   // yellow
  "hsl(280, 65%, 60%)",  // violet
  "hsl(160, 60%, 45%)",  // teal
  "hsl(14, 84%, 56%)",   // coral
];

type Props = {
  data: CategoryBreakdown[];
};

function formatDollar(value: number) {
  return `$${value.toFixed(0)}`;
}

export function SpendingByCategory({ data }: Props) {
  // Take top 10 categories
  const chartData = data.slice(0, 10);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={chartData}
        margin={{ top: 5, right: 10, left: 10, bottom: 5 }}
        layout="vertical"
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tickFormatter={formatDollar} fontSize={12} />
        <YAxis
          type="category"
          dataKey="category"
          width={100}
          fontSize={12}
          tickLine={false}
        />
        <Tooltip
          formatter={(value) => [
            `$${Number(value).toFixed(2)}`,
            "Amount",
          ]}
          contentStyle={{
            borderRadius: "8px",
            border: "1px solid hsl(var(--border))",
            backgroundColor: "hsl(var(--popover))",
            color: "hsl(var(--popover-foreground))",
          }}
        />
        <Bar dataKey="total" radius={[0, 4, 4, 0]}>
          {chartData.map((_, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
