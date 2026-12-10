"use client";

import * as React from "react";
import type { PeriodMetrics, TimeFrame } from "@mc-tracker/shared-types";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VarianceBadge } from "@/components/dashboard/variance-badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowUpRight, ArrowDownRight, ArrowRight, TrendingUp, Receipt, Scale, Target, Eye, EyeOff, Calculator } from "lucide-react";

function ChangeBadge({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null) {
    return <span className="text-xs text-muted-foreground/50">—</span>;
  }
  
  const isPositive = value > 0;
  const isGood = invert ? !isPositive : isPositive;

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
        isGood
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
      }`}
    >
      {value > 0 ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : value < 0 ? (
        <ArrowDownRight className="h-3 w-3" />
      ) : (
        <ArrowRight className="h-3 w-3" />
      )}
      <span>{formatPercent(value)}</span>
    </div>
  );
}

interface SummaryCardsProps {
  metrics: PeriodMetrics;
  showBalances?: boolean;
  onToggleShowBalances?: () => void;
  filterLabel?: string | null;
  /** Which transaction types the dashboard is showing. Defaults to everything. */
  viewType?: "all" | "income" | "cost";
  /** The dashboard's selected timeframe (daily/weekly/monthly/yearly). */
  timeframe?: TimeFrame;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Days of the period that have elapsed: from its start to today, or to its end if it is over. */
function elapsedDays(range: { start: Date | string; end: Date | string }): number {
  const start = new Date(range.start).getTime();
  const end = Math.min(new Date(range.end).getTime(), Date.now());
  return Math.max(1, Math.floor((end - start) / DAY_MS) + 1);
}

export function SummaryCards({
  metrics,
  showBalances = true,
  onToggleShowBalances,
  filterLabel,
  viewType = "all",
}: SummaryCardsProps) {
  const displayVal = (val: number) => (showBalances ? formatCurrency(val) : "••••••");
  const showIncome = viewType !== "cost";
  const showCosts = viewType !== "income";
  const showCombined = viewType === "all";
  // Averages follow the view: income in the Income view, expenses otherwise.
  const averageOfIncome = viewType === "income";
  const dailyAverage = (averageOfIncome ? metrics.totalIncome : metrics.totalCosts) / elapsedDays(metrics.range);
  const averages = [
    { label: "Daily", value: dailyAverage },
    { label: "Weekly", value: dailyAverage * 7 },
    { label: "Monthly", value: dailyAverage * 30 },
    { label: "Yearly", value: dailyAverage * 365 },
  ];
  const [averageUnit, setAverageUnit] = React.useState("Daily");
  // Income is always shown as a monthly average; expenses can pick the period.
  const effectiveUnit = averageOfIncome ? "Monthly" : averageUnit;
  const selectedAverage = averages.find((a) => a.label === effectiveUnit)?.value ?? dailyAverage;

  return (
    <div className="flex flex-col gap-3">
      {onToggleShowBalances ? (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleShowBalances}
            className="h-8 rounded-xl gap-2 text-xs font-medium text-muted-foreground hover:text-foreground border-border/60"
          >
            {showBalances ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 text-emerald-500" />}
            <span>{showBalances ? "Hide Balances" : "Show Balances"}</span>
          </Button>
        </div>
      ) : null}

      <div
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
          showCombined ? "lg:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-3"
        }`}
      >
        {/* Total Income */}
        {showIncome && (
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Income</CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <TrendingUp className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {displayVal(metrics.totalIncome)}
            </p>
            <div className="pt-1">
              <ChangeBadge value={metrics.percentChangeIncome} />
            </div>
          </CardContent>
        </Card>
        )}

        {/* Total Costs */}
        {showCosts && (
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Expenses
              </CardTitle>
              {filterLabel && (
                <span className="text-[10px] font-semibold text-primary truncate max-w-[120px]">
                  {filterLabel}
                </span>
              )}
            </div>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Receipt className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {displayVal(metrics.totalCosts)}
            </p>
            <div className="pt-1">
              <ChangeBadge value={metrics.percentChangeCosts} invert />
            </div>
          </CardContent>
        </Card>
        )}

        {/* Net Balance */}
        {showCombined && (
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Net Balance</CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Scale className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <p
              className={`text-2xl font-bold tracking-tight tabular-nums ${
                metrics.netProfitLoss >= 0 ? "text-primary" : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {displayVal(metrics.netProfitLoss)}
            </p>
            <div className="pt-1">
              <ChangeBadge value={metrics.percentChangeNet} />
            </div>
          </CardContent>
        </Card>
        )}

        {/* Budget Variance */}
        {viewType !== "income" && (
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Budget Variance</CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <Target className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 pt-1">
            {showCosts && <VarianceBadge label="Cost budget" value={metrics.costVariance} />}
            {showCombined && <VarianceBadge label="Savings goal" value={metrics.savingsVariance} />}
          </CardContent>
        </Card>
        )}
        {/* Average cost (or income): one card, period picked from the dropdown */}
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Average {averageOfIncome ? "Income" : "Expense"}
            </CardTitle>
            {averageOfIncome ? (
              <span className="flex items-center gap-1.5 rounded-lg border border-border/60 px-2 py-1 text-xs text-muted-foreground">
                <Calculator className="h-3.5 w-3.5 text-primary" />
                Monthly
              </span>
            ) : (
            <Select value={averageUnit} onValueChange={setAverageUnit}>
              <SelectTrigger className="h-7 w-[100px] rounded-lg text-xs" aria-label="Average period">
                <div className="flex items-center gap-1.5">
                  <Calculator className="h-3.5 w-3.5 text-primary" />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent>
                {averages.map(({ label }) => (
                  <SelectItem key={label} value={label} className="text-xs">
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            )}
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {displayVal(selectedAverage)}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
