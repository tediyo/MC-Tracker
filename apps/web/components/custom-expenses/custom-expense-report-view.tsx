"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { addMonths, subMonths, addYears, subYears } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  WalletCards,
  PlusCircle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Receipt,
  TrendingUp,
  Award,
  Hash,
} from "lucide-react";
import {
  getEthiopianDate,
  toGregorianDate,
  getPeriodRange,
  summarizeCustomExpenses,
  ETHIOPIAN_MONTHS,
  type CustomExpenseRow,
} from "@mc-tracker/shared-types";
import { createClient } from "@/lib/supabase/client";
import { fetchCustomExpenses } from "@/lib/data/custom-expenses";
import { useCalendarPreference, type CalendarMode } from "@/components/providers/calendar-provider";
import { useCustomExpensePreference } from "@/components/providers/custom-expense-provider";
import { formatCurrency, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type ReportScope = "monthly" | "yearly" | "all";

const PIE_COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
];

function stepReportDate(scope: ReportScope, date: Date, dir: 1 | -1, mode: CalendarMode): Date {
  if (scope === "all") return date;
  if (mode === "gregorian") {
    return scope === "monthly"
      ? dir === 1
        ? addMonths(date, 1)
        : subMonths(date, 1)
      : dir === 1
        ? addYears(date, 1)
        : subYears(date, 1);
  }
  const eth = getEthiopianDate(date);
  if (scope === "yearly") {
    return toGregorianDate(eth.year + dir, 1, 1);
  }
  let nextYear = eth.year;
  let nextMonth = eth.month + dir;
  if (nextMonth < 1) {
    nextMonth = 13;
    nextYear -= 1;
  } else if (nextMonth > 13) {
    nextMonth = 1;
    nextYear += 1;
  }
  return toGregorianDate(nextYear, nextMonth, 1);
}

function toLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function CustomExpenseReportView({ userId }: { userId: string }) {
  const supabase = React.useMemo(() => createClient(), []);
  const { calendarMode } = useCalendarPreference();
  const { isCustomExpenseEnabled, setCustomExpenseEnabled, mounted } = useCustomExpensePreference();

  const [scope, setScope] = React.useState<ReportScope>("all");
  const [referenceDate, setReferenceDate] = React.useState<Date>(() => new Date());
  const [showBalances, setShowBalances] = React.useState<boolean>(true);

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ["custom-expenses", userId],
    queryFn: () => fetchCustomExpenses(supabase, userId),
    enabled: !!userId,
  });

  const periodRange = React.useMemo(() => {
    if (scope === "all") return null;
    return getPeriodRange(scope, referenceDate, calendarMode);
  }, [scope, referenceDate, calendarMode]);

  const filteredExpenses = React.useMemo(() => {
    if (!periodRange) return expenses;
    const startIso = toLocalIso(periodRange.start);
    const endIso = toLocalIso(periodRange.end);
    return expenses.filter((item) => item.date >= startIso && item.date <= endIso);
  }, [expenses, periodRange]);

  const summary = React.useMemo(
    () => summarizeCustomExpenses(filteredExpenses, calendarMode),
    [filteredExpenses, calendarMode],
  );

  const topReasonsChartData = React.useMemo(() => {
    const top = summary.topReasons.slice(0, 5);
    const rest = summary.topReasons.slice(5);
    if (rest.length === 0) return top;
    const restTotal = rest.reduce((s, r) => s + r.total, 0);
    const restCount = rest.reduce((s, r) => s + r.count, 0);
    return [
      ...top,
      {
        reason: "Other Reasons",
        total: restTotal,
        count: restCount,
        percentage:
          summary.totalAmount > 0 ? Math.round((restTotal / summary.totalAmount) * 100) : 0,
      },
    ];
  }, [summary]);

  const displayAmt = (val: number) => (showBalances ? formatCurrency(val) : "••••••");

  if (mounted && !isCustomExpenseEnabled) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4 py-10">
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <WalletCards className="h-5 w-5 text-primary" />
              <span>Custom Expense is Turned Off</span>
            </CardTitle>
            <CardDescription>
              Turn on the Custom Expense toggle in your Profile settings to view its dashboard report.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button onClick={() => setCustomExpenseEnabled(true)} className="rounded-xl gap-2">
              <WalletCards className="h-4 w-4" />
              <span>Turn On Custom Expense</span>
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/profile">Go to Profile Settings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="viz-root mx-auto flex max-w-6xl flex-col gap-6">
      {/* Header + Navigation Tabs */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            <span>Custom Expense Report</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Analytics and breakdown of your non-constant one-time custom expenses.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button variant="outline" size="sm" className="rounded-xl gap-2" asChild>
            <Link href="/custom-expenses" prefetch={true}>
              <PlusCircle className="h-4 w-4 text-primary" />
              <span>Log &amp; Edit</span>
            </Link>
          </Button>
          <Button variant="default" size="sm" className="rounded-xl gap-2" asChild>
            <Link href="/custom-expenses/report">
              <BarChart3 className="h-4 w-4" />
              <span>Dashboard Report</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Controls Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            {(["all", "yearly", "monthly"] as ReportScope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                  scope === s
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s === "all" ? "All Time" : s}
              </button>
            ))}
          </div>

          {scope !== "all" && periodRange && (
            <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card px-2 py-1">
              <button
                type="button"
                onClick={() => setReferenceDate((d) => stepReportDate(scope, d, -1, calendarMode))}
                className="p-1 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground"
                aria-label="Previous period"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-semibold px-2 min-w-[120px] text-center">
                {periodRange.label}
              </span>
              <button
                type="button"
                onClick={() => setReferenceDate((d) => stepReportDate(scope, d, 1, calendarMode))}
                className="p-1 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground"
                aria-label="Next period"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowBalances(!showBalances)}
          className="h-8 rounded-xl gap-2 text-xs font-medium text-muted-foreground hover:text-foreground self-start sm:self-auto"
        >
          {showBalances ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 text-emerald-500" />}
          <span>{showBalances ? "Hide Balances" : "Show Balances"}</span>
        </Button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Custom Costs
            </CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Receipt className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {displayAmt(summary.totalAmount)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Entries
            </CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Hash className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {summary.entryCount}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Average Cost
            </CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <TrendingUp className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {displayAmt(summary.averageAmount)}
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Largest One-Time Cost
            </CardTitle>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <Award className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-bold tracking-tight tabular-nums text-foreground">
              {summary.largestExpense ? displayAmt(Number(summary.largestExpense.amount)) : "—"}
            </p>
            {summary.largestExpense && (
              <p className="text-xs text-muted-foreground truncate">
                {summary.largestExpense.reason}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="viz-root" style={{ background: "var(--surface-1)" }}>
          <CardHeader>
            <CardTitle style={{ color: "var(--text-secondary)" }}>
              Custom Expenses Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground py-12 text-center">Loading...</p>
            ) : summary.monthlySeries.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">
                No custom expenses in this period.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={summary.monthlySeries} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid stroke="var(--gridline)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={{ stroke: "var(--baseline)" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                    axisLine={{ stroke: "var(--baseline)" }}
                    tickLine={false}
                    tickFormatter={(v: number) => (showBalances ? formatCurrency(v) : "•••")}
                    width={80}
                  />
                  <Tooltip
                    formatter={(value: number) => (showBalances ? formatCurrency(value) : "••••••")}
                    contentStyle={{
                      background: "var(--surface-1)",
                      borderColor: "var(--gridline)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <Bar dataKey="total" name="Custom Cost" fill="var(--series-1)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="viz-root" style={{ background: "var(--surface-1)" }}>
          <CardHeader>
            <CardTitle style={{ color: "var(--text-secondary)" }}>
              Breakdown by Reason
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground py-12 text-center">Loading...</p>
            ) : topReasonsChartData.length === 0 ? (
              <p className="text-sm text-muted-foreground py-12 text-center">
                No custom expenses in this period.
              </p>
            ) : (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="h-[220px] w-full sm:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={topReasonsChartData}
                        dataKey="total"
                        nameKey="reason"
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={78}
                        paddingAngle={2}
                      >
                        {topReasonsChartData.map((entry, index) => (
                          <Cell
                            key={entry.reason}
                            fill={PIE_COLORS[index % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => (showBalances ? formatCurrency(value) : "••••••")}
                        contentStyle={{
                          background: "var(--surface-1)",
                          borderColor: "var(--gridline)",
                          color: "var(--text-primary)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex-1 space-y-2.5">
                  {topReasonsChartData.map((r, idx) => (
                    <div key={r.reason} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ background: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="font-medium text-foreground truncate">{r.reason}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <span className="text-muted-foreground">{r.percentage}%</span>
                        <span className="font-semibold text-foreground">{displayAmt(r.total)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Detailed Report Table */}
      <Card className="border-border shadow-sm overflow-hidden">
        <CardHeader className="pb-3 border-b border-border/40">
          <CardTitle className="text-base font-bold text-foreground">
            Detailed Custom Expenses
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredExpenses.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No entries recorded for this period.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/50">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filteredExpenses.map((row: CustomExpenseRow) => {
                    const eth = getEthiopianDate(row.date);
                    const dateDisplay =
                      calendarMode === "gregorian"
                        ? row.date
                        : `${ETHIOPIAN_MONTHS[eth.month - 1]?.nameEn || eth.month} ${eth.day}, ${eth.year} E.C.`;
                    return (
                      <tr key={row.id} className="hover:bg-accent/20 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                          {dateDisplay}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{row.reason}</td>
                        <td className="px-4 py-3 text-right font-semibold text-foreground tabular-nums">
                          {displayAmt(Number(row.amount))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
