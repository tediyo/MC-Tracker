import type { PlanRow } from "../db";

export type MonthStatus = "completed" | "in_progress" | "upcoming";

export interface PlanSuccessMetrics {
  /** Overall plan success rate from 0% upwards (e.g. 85%, 100%, 120%). */
  successRate: number;
  /** Actual total costs spent in this month. */
  actualCosts: number;
  /** Actual total income received in this month. */
  actualIncome: number;
  /** Actual net savings (income - costs) in this month. */
  actualSavings: number;
  /** Target cost limit from the plan, or null if not set. */
  targetCostLimit: number | null;
  /** Target savings goal from the plan, or null if not set. */
  targetSavingsGoal: number | null;
  /** Percentage of savings goal reached: (actualSavings / targetSavingsGoal) * 100. null if no savings goal. */
  savingsGoalPct: number | null;
  /** Percentage of budget cost limit used: (actualCosts / targetCostLimit) * 100. null if no cost limit. */
  costUsagePct: number | null;
  /** Adherence score for budget limit (100% if under/equal to limit, decreased proportionally if over budget). */
  budgetAdherencePct: number | null;
  /** Status indicating whether the month is completed, in progress, or upcoming. */
  status: MonthStatus;
}

/**
 * Calculates how much a budget plan succeeded for a specific month.
 *
 * Evaluation rules:
 * - Savings Goal Success: (actualSavings / targetSavingsGoal) * 100.
 *   If actual savings < 0 (net loss), the savings success rate is 0%.
 * - Cost Limit Adherence: If costs are at or below target_cost_limit, 100% adherence.
 *   If exceeded, score scales down proportionally (target_cost_limit / actualCosts * 100).
 * - Overall Plan Success:
 *   - When both targets exist: equal 50/50 weighting of savings goal progress (capped at 100% for baseline, but can exceed if over-performing) and budget limit adherence.
 *   - When only savings goal exists: 100% based on savings achievement.
 *   - When only cost limit exists: 100% based on budget adherence.
 *   - When no targets are set or no plan: 0%.
 */
export function calculatePlanSuccess(
  plan: PlanRow | undefined | null,
  actualCosts: number,
  actualIncome: number,
  status: MonthStatus = "completed",
): PlanSuccessMetrics {
  const targetCostLimit = plan ? Number(plan.target_cost_limit) : null;
  const targetSavingsGoal = plan ? Number(plan.target_savings_goal) : null;
  const actualSavings = actualIncome - actualCosts;

  if (!plan) {
    return {
      successRate: 0,
      actualCosts,
      actualIncome,
      actualSavings,
      targetCostLimit: null,
      targetSavingsGoal: null,
      savingsGoalPct: null,
      costUsagePct: null,
      budgetAdherencePct: null,
      status,
    };
  }

  // Savings goal progress percentage
  let savingsGoalPct: number | null = null;
  if (targetSavingsGoal !== null && targetSavingsGoal > 0) {
    savingsGoalPct = Math.round((actualSavings / targetSavingsGoal) * 100);
  } else if (targetSavingsGoal === 0) {
    savingsGoalPct = actualSavings >= 0 ? 100 : 0;
  }

  // Cost limit usage percentage
  let costUsagePct: number | null = null;
  let budgetAdherencePct: number | null = null;
  if (targetCostLimit !== null && targetCostLimit > 0) {
    costUsagePct = Math.round((actualCosts / targetCostLimit) * 100);
    if (actualCosts <= targetCostLimit) {
      budgetAdherencePct = 100;
    } else {
      budgetAdherencePct = Math.max(0, Math.round((targetCostLimit / actualCosts) * 100));
    }
  } else if (targetCostLimit === 0) {
    costUsagePct = actualCosts === 0 ? 0 : 100;
    budgetAdherencePct = actualCosts === 0 ? 100 : 0;
  }

  // Overall Plan Success Rate
  let successRate = 0;
  const hasSavingsGoal = targetSavingsGoal !== null && targetSavingsGoal > 0;
  const hasCostLimit = targetCostLimit !== null && targetCostLimit > 0;

  if (hasSavingsGoal && hasCostLimit) {
    const savingsScore = Math.max(0, savingsGoalPct ?? 0);
    const adherenceScore = budgetAdherencePct ?? 100;
    successRate = Math.round((savingsScore + adherenceScore) / 2);
  } else if (hasSavingsGoal) {
    successRate = Math.max(0, savingsGoalPct ?? 0);
  } else if (hasCostLimit) {
    successRate = budgetAdherencePct ?? 100;
  }

  return {
    successRate,
    actualCosts,
    actualIncome,
    actualSavings,
    targetCostLimit,
    targetSavingsGoal,
    savingsGoalPct,
    costUsagePct,
    budgetAdherencePct,
    status,
  };
}
