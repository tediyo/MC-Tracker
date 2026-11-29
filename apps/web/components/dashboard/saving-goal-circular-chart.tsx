"use client";

import * as React from "react";
import Link from "next/link";
import { Target, Plus } from "lucide-react";
import { formatCurrency, cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface SavingGoalCircularChartProps {
  targetSavingsGoal: number | null;
  netSavings: number;
  showBalances?: boolean;
}

export function SavingGoalCircularChart({
  targetSavingsGoal,
  netSavings,
  showBalances = true,
}: SavingGoalCircularChartProps) {
  const hasGoal = targetSavingsGoal !== null && targetSavingsGoal > 0;

  const percentage = React.useMemo(() => {
    if (!hasGoal) return 0;
    const net = Math.max(netSavings, 0);
    return (net / (targetSavingsGoal as number)) * 100;
  }, [hasGoal, targetSavingsGoal, netSavings]);

  const clampedPct = Math.min(Math.max(percentage, 0), 100);

  // SVG parameters - compact size
  const size = 120;
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * clampedPct) / 100;

  // Ring color
  let ringColor = "#10b981"; // emerald
  if (percentage >= 100) {
    ringColor = "#10b981";
  } else if (percentage >= 60) {
    ringColor = "#3b82f6";
  } else if (percentage > 0) {
    ringColor = "#f59e0b";
  } else {
    ringColor = "#ef4444";
  }

  const displayAmt = (val: number) => (showBalances ? formatCurrency(val) : "••••••");

  return (
    <Card
      className="viz-root relative flex flex-col items-center justify-center w-full max-w-[260px] h-[220px] p-4 rounded-2xl shadow-xs border-border/80"
      style={{ background: "var(--surface-1)" }}
    >
      {/* Top Header - Absolutely positioned to avoid offsetting center */}
      <div className="absolute top-3 left-0 right-0 flex items-center justify-center gap-1.5 text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
        <Target className="h-3.5 w-3.5 text-emerald-500" />
        <span>Savings Goal</span>
      </div>

      {hasGoal ? (
        <>
          {/* Circular Progress Ring - EXACTLY in the center of the card */}
          <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="transform -rotate-90">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="currentColor"
                strokeWidth={strokeWidth}
                fill="transparent"
                className="text-muted/30"
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={ringColor}
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                className="transition-all duration-700 ease-out"
              />
            </svg>

            {/* Centered text inside the circle */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none">
              <span className="text-xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                {percentage.toFixed(0)}%
              </span>
              <span className="text-[10px] font-medium text-muted-foreground mt-0.5">Saved</span>
            </div>
          </div>

          {/* Bottom Metric - Absolutely positioned at bottom */}
          <div className="absolute bottom-3 left-0 right-0 text-center px-3">
            <p className="text-[11px] text-muted-foreground truncate">
              <span className="font-semibold text-foreground tabular-nums">{displayAmt(netSavings)}</span>
              {" / "}
              <span className="font-semibold text-foreground tabular-nums">{displayAmt(targetSavingsGoal as number)}</span>
            </p>
          </div>
        </>
      ) : (
        /* Empty state - also centered */
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <div className="relative flex items-center justify-center" style={{ width: size - 30, height: size - 30 }}>
            <svg width={size - 30} height={size - 30} className="transform -rotate-90">
              <circle
                cx={(size - 30) / 2}
                cy={(size - 30) / 2}
                r={(size - 30 - strokeWidth) / 2}
                stroke="currentColor"
                strokeWidth={strokeWidth}
                strokeDasharray="4 4"
                fill="transparent"
                className="text-muted/30"
              />
            </svg>
            <Target className="absolute h-5 w-5 text-muted-foreground/50" />
          </div>

          <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">No goal</span>
            <Button asChild size="sm" variant="ghost" className="h-6 px-2 text-[10px] gap-1 text-primary hover:text-primary">
              <Link href="/plans">
                <Plus className="h-3 w-3" />
                <span>Set Goal</span>
              </Link>
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
