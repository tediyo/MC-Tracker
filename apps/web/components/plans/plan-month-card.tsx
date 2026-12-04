import Link from "next/link";
import { Plus, Edit2, ShieldAlert, Target } from "lucide-react";
import {
  type PlanRow,
  ETHIOPIAN_MONTHS,
  getEthiopianDate,
  calculatePlanSuccess,
  type MonthStatus,
} from "@mc-tracker/shared-types";
import { formatCurrency, cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const GREGORIAN_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

interface PlanMonthCardProps {
  month: number;
  year: number;
  plan?: PlanRow;
  actualCosts?: number;
  actualIncome?: number;
  calendarMode?: "ethiopian" | "gregorian";
}

export function PlanMonthCard({
  month,
  year,
  plan,
  actualCosts = 0,
  actualIncome = 0,
  calendarMode = "ethiopian",
}: PlanMonthCardProps) {
  const isGregorian = calendarMode === "gregorian";
  const now = new Date();
  const currentEth = getEthiopianDate(now);
  const currentGregYear = now.getFullYear();
  const currentGregMonth = now.getMonth() + 1;

  let isCurrentMonth = false;
  let status: MonthStatus = "completed";

  if (isGregorian) {
    if (year === currentGregYear && month === currentGregMonth) {
      isCurrentMonth = true;
      status = "in_progress";
    } else if (year > currentGregYear || (year === currentGregYear && month > currentGregMonth)) {
      status = "upcoming";
    } else {
      status = "completed";
    }
  } else {
    if (year === currentEth.year && month === currentEth.month) {
      isCurrentMonth = true;
      status = "in_progress";
    } else if (year > currentEth.year || (year === currentEth.year && month > currentEth.month)) {
      status = "upcoming";
    } else {
      status = "completed";
    }
  }

  const monthLabel = isGregorian
    ? GREGORIAN_MONTH_NAMES[month - 1] ?? `Month ${month}`
    : ETHIOPIAN_MONTHS[month - 1]?.label ?? `Month ${month}`;

  const metrics = calculatePlanSuccess(plan, actualCosts, actualIncome, status);
  const successPct = metrics.successRate;

  // Clean color styling
  let colorClass = "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
  if (successPct < 40) {
    colorClass = "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20";
  } else if (successPct < 70) {
    colorClass = "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
  } else if (successPct < 100) {
    colorClass = "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20";
  }

  return (
    <Card
      className={cn(
        "relative flex flex-col justify-between border transition-all shadow-xs hover:shadow-sm overflow-hidden",
        isCurrentMonth ? "border-primary/60 bg-accent/15" : "border-border",
      )}
    >
      <div>
        {/* Card Header */}
        <CardHeader className="pb-3 pt-4 px-4 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <CardTitle className="font-semibold text-sm tracking-tight text-foreground">
              {monthLabel}
            </CardTitle>
            {isCurrentMonth && (
              <span className="rounded-full bg-primary/15 text-primary text-[10px] font-medium px-2 py-0.2">
                Current
              </span>
            )}
          </div>

          {plan && (
            <span
              className={cn(
                "text-xs font-bold px-2 py-0.5 rounded-md border tabular-nums",
                colorClass,
              )}
            >
              {successPct}%
            </span>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-2.5 p-4">
          {plan ? (
            <div className="space-y-2">
              {/* Cost Limit */}
              <div className="rounded-lg bg-muted/40 p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-primary" /> Cost Limit
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatCurrency(Number(plan.target_cost_limit))}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-muted-foreground/80 mt-1 pt-1 border-t border-border/20">
                  <span>Spent</span>
                  <span className="font-medium tabular-nums">{formatCurrency(actualCosts)}</span>
                </div>
              </div>

              {/* Savings Goal */}
              <div className="rounded-lg bg-muted/40 p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-primary" /> Savings Goal
                  </span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatCurrency(Number(plan.target_savings_goal))}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-muted-foreground/80 mt-1 pt-1 border-t border-border/20">
                  <span>Saved</span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <span className="font-medium">{formatCurrency(metrics.actualSavings)}</span>
                    {metrics.savingsGoalPct !== null && (
                      <span
                        className={cn(
                          "font-semibold px-1.5 py-0.5 rounded text-[10px] leading-none",
                          metrics.savingsGoalPct >= 100
                            ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                            : metrics.savingsGoalPct >= 60
                              ? "text-blue-600 dark:text-blue-400 bg-blue-500/10"
                              : metrics.savingsGoalPct > 0
                                ? "text-amber-600 dark:text-amber-400 bg-amber-500/10"
                                : "text-rose-600 dark:text-rose-400 bg-rose-500/10",
                        )}
                      >
                        {Math.max(0, metrics.savingsGoalPct)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-6 text-center rounded-lg bg-muted/20 border border-dashed border-border/60">
              <span className="text-xs text-muted-foreground">No plan set</span>
            </div>
          )}
        </CardContent>
      </div>

      <div className="p-4 pt-0 flex justify-center">
        {plan ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="w-full h-8 rounded-lg gap-1.5 text-xs font-medium border-border/70 hover:bg-accent"
          >
            <Link href={`/plans/${plan.id}/edit`} prefetch={true}>
              <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
              Edit Plan
            </Link>
          </Button>
        ) : (
          <Button
            asChild
            variant="default"
            size="sm"
            className="w-full h-8 rounded-lg gap-1.5 text-xs font-medium bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Link href={`/plans/new?month=${month}&year=${year}`} prefetch={true}>
              <Plus className="h-3.5 w-3.5 text-white" />
              Set Plan
            </Link>
          </Button>
        )}
      </div>
    </Card>
  );
}
