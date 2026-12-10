"use client";

import * as React from "react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { IncomeRow, IncomeSourceType } from "@mc-tracker/shared-types";
import { INCOME_SOURCE_TYPES, INCOME_SOURCE_TYPE_LABELS } from "@mc-tracker/shared-types";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SOURCE_COLORS: Record<IncomeSourceType, string> = {
  monthly: "var(--series-1)",
  other: "var(--series-3)",
};

interface IncomeSourcePieChartProps {
  incomes: IncomeRow[];
}

export function IncomeSourcePieChart({ incomes }: IncomeSourcePieChartProps) {
  const chartData = React.useMemo(
    () =>
      INCOME_SOURCE_TYPES.map((source) => ({
        source,
        label: INCOME_SOURCE_TYPE_LABELS[source],
        value: incomes
          .filter((i) => i.source_type === source)
          .reduce((sum, i) => sum + Number(i.amount), 0),
      })).filter((d) => d.value > 0),
    [incomes],
  );
  const total = chartData.reduce((sum, d) => sum + d.value, 0);

  return (
    <Card className="viz-root" style={{ background: "var(--surface-1)" }}>
      <CardHeader>
        <CardTitle style={{ color: "var(--text-secondary)" }}>Income by Source</CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="text-sm text-muted-foreground/60">—</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart margin={{ top: 20, right: 25, left: 25, bottom: 10 }}>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="42%"
                outerRadius={72}
                paddingAngle={2}
                labelLine={true}
                label={({ label, value }) => `${label}: ${formatCurrency(value)}`}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.source}
                    fill={SOURCE_COLORS[entry.source]}
                    stroke="var(--surface-1)"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Legend verticalAlign="bottom" wrapperStyle={{ paddingTop: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
