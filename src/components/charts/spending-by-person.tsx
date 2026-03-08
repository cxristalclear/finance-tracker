"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { PersonBreakdown } from "@/lib/dashboard";

const COLORS = [
  "hsl(221, 83%, 53%)", // blue
  "hsl(346, 77%, 50%)", // red
  "hsl(142, 71%, 45%)", // green
  "hsl(38, 92%, 50%)",  // orange
  "hsl(262, 83%, 58%)", // purple
];

type Props = {
  data: PersonBreakdown[];
};

export function SpendingByPerson({ data }: Props) {
  const chartData = data.map((d) => ({
    name: d.label,
    value: Math.round(Math.abs(d.total) * 100) / 100,
  }));

  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
          dataKey="value"
          label={({ name, percent }) =>
            `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`
          }
          labelLine={false}
        >
          {chartData.map((_, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) => {
            const num = Number(value);
            return [
              `$${num.toFixed(2)} (${total > 0 ? ((num / total) * 100).toFixed(1) : 0}%)`,
              "Amount",
            ];
          }}
          contentStyle={{
            borderRadius: "8px",
            border: "1px solid hsl(var(--border))",
            backgroundColor: "hsl(var(--popover))",
            color: "hsl(var(--popover-foreground))",
          }}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
