"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface SummationSlice {
  key: string;
  label: string;
  value: number;
  count: number;
}

const SLICE_PALETTE = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
  "#ef4444",
  "#84cc16",
];

/** Group arbitrary items into sorted `SummationSlice[]` using a key+label extractor. */
export function buildSummationSlices<T>(
  rows: readonly T[],
  getAmount: (row: T) => number,
  getGroup: (row: T) => { key: string; label: string },
): SummationSlice[] {
  const map = new Map<string, SummationSlice>();

  for (const row of rows) {
    const amt = Number(getAmount(row)) || 0;
    const { key, label } = getGroup(row);
    const existing = map.get(key);
    if (existing) {
      existing.value += amt;
      existing.count += 1;
    } else {
      map.set(key, { key, label, value: amt, count: 1 });
    }
  }

  return Array.from(map.values())
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
}

interface SingleSummationPieCardProps {
  title: string;
  data: SummationSlice[];
  totalAmount: number;
}

function SingleSummationPieCard({ title, data, totalAmount }: SingleSummationPieCardProps) {
  return (
    <Card className="viz-root border-border/70 shadow-xs" style={{ background: "var(--surface-1)" }}>
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-1">
        {data.length === 0 ? (
          <p className="text-xs text-muted-foreground py-8 text-center">No data to summarize</p>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* Donut Pie Chart with centered Total */}
            <div className="relative h-[200px] w-full sm:w-[200px] shrink-0 mx-auto sm:mx-0">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {data.map((entry, idx) => (
                      <Cell key={entry.key} fill={SLICE_PALETTE[idx % SLICE_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => {
                      const pct = totalAmount > 0 ? ((value / totalAmount) * 100).toFixed(1) : "0.0";
                      return `${formatCurrency(value)} (${pct}%)`;
                    }}
                    contentStyle={{
                      background: "var(--surface-1)",
                      borderColor: "var(--gridline)",
                      color: "var(--text-primary)",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Total
                </span>
                <span className="text-xs font-bold text-foreground tabular-nums truncate max-w-[90px]">
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>

            {/* Clean Breakdown Legend */}
            <div className="flex-1 space-y-2 max-h-[200px] overflow-y-auto pr-1">
              {data.map((slice, idx) => {
                const pct = totalAmount > 0 ? Math.round((slice.value / totalAmount) * 100) : 0;
                return (
                  <div
                    key={slice.key}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-border/30 last:border-b-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ background: SLICE_PALETTE[idx % SLICE_PALETTE.length] }}
                      />
                      <span className="font-medium text-foreground truncate" title={slice.label}>
                        {slice.label}
                      </span>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        ({slice.count})
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-[11px] text-muted-foreground">{pct}%</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(slice.value)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface FilteredSummationChartsProps {
  primaryTitle: string;
  secondaryTitle: string;
  primaryData: SummationSlice[];
  secondaryData: SummationSlice[];
  totalAmount: number;
  totalCount: number;
  searchTerm?: string;
}

export function FilteredSummationCharts({
  primaryTitle,
  secondaryTitle,
  primaryData,
  secondaryData,
  totalAmount,
  totalCount,
  searchTerm,
}: FilteredSummationChartsProps) {
  if (totalCount === 0) return null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <PieChartIcon className="h-4 w-4 text-primary" />
          <span>
            Filtered Summation{searchTerm?.trim() ? ` for "${searchTerm.trim()}"` : ""}
          </span>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
            {totalCount} {totalCount === 1 ? "entry" : "entries"}
          </span>
        </div>

        <div className="text-xs font-semibold text-muted-foreground">
          Total Sum:{" "}
          <span className="text-sm font-bold text-foreground tabular-nums">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SingleSummationPieCard
          title={primaryTitle}
          data={primaryData}
          totalAmount={totalAmount}
        />
        <SingleSummationPieCard
          title={secondaryTitle}
          data={secondaryData}
          totalAmount={totalAmount}
        />
      </div>
    </div>
  );
}
