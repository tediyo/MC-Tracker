import { describe, it, expect } from "vitest";
import { calculatePlanSuccess } from "./plan-success";
import type { PlanRow } from "../db";

function mockPlan(costLimit: number, savingsGoal: number, month = 1, year = 2017): PlanRow {
  return {
    id: "plan-1",
    user_id: "user-1",
    month,
    year,
    target_cost_limit: costLimit,
    target_savings_goal: savingsGoal,
    created_at: new Date().toISOString(),
    over_budget_alert_sent_at: null,
  };
}

describe("calculatePlanSuccess", () => {
  it("returns zero success when no plan is provided", () => {
    const res = calculatePlanSuccess(null, 1000, 2000, "completed");
    expect(res.successRate).toBe(0);
    expect(res.targetCostLimit).toBeNull();
    expect(res.targetSavingsGoal).toBeNull();
  });

  it("calculates 100% success when savings goal is met and costs are within budget", () => {
    // Limit: 5000, Goal: 2000
    // Income: 7000, Costs: 5000 -> Savings: 2000 (100% goal)
    // Budget: 5000 / 5000 -> 100% adherence
    const plan = mockPlan(5000, 2000);
    const res = calculatePlanSuccess(plan, 5000, 7000, "completed");
    expect(res.savingsGoalPct).toBe(100);
    expect(res.budgetAdherencePct).toBe(100);
    expect(res.costUsagePct).toBe(100);
    expect(res.successRate).toBe(100);
  });

  it("calculates over 100% success when savings exceed target and budget is respected", () => {
    // Limit: 5000, Goal: 2000
    // Costs: 4000, Income: 7000 -> Savings: 3000 (150% of savings goal)
    // Budget adherence: 100%
    // Combined: (150 + 100) / 2 = 125%
    const plan = mockPlan(5000, 2000);
    const res = calculatePlanSuccess(plan, 4000, 7000, "completed");
    expect(res.savingsGoalPct).toBe(150);
    expect(res.budgetAdherencePct).toBe(100);
    expect(res.costUsagePct).toBe(80);
    expect(res.successRate).toBe(125);
  });

  it("decreases score when costs exceed budget and savings fall short", () => {
    // Limit: 5000, Goal: 2000
    // Costs: 6000 (exceeded limit), Income: 6500 -> Savings: 500 (25% goal)
    // Budget adherence: 5000 / 6000 = 83%
    // Combined: (25 + 83) / 2 = 54%
    const plan = mockPlan(5000, 2000);
    const res = calculatePlanSuccess(plan, 6000, 6500, "completed");
    expect(res.savingsGoalPct).toBe(25);
    expect(res.budgetAdherencePct).toBe(83);
    expect(res.costUsagePct).toBe(120);
    expect(res.successRate).toBe(54);
  });

  it("handles net loss with zero savings progress", () => {
    // Limit: 5000, Goal: 2000
    // Costs: 6000, Income: 4000 -> Savings: -2000 (negative)
    // Savings score: 0
    // Budget adherence: 5000 / 6000 = 83%
    // Combined: (0 + 83) / 2 = 42%
    const plan = mockPlan(5000, 2000);
    const res = calculatePlanSuccess(plan, 6000, 4000, "completed");
    expect(res.actualSavings).toBe(-2000);
    expect(res.savingsGoalPct).toBe(-100);
    expect(res.successRate).toBe(42);
  });

  it("calculates success when only cost limit is set", () => {
    const plan = mockPlan(4000, 0);
    const res = calculatePlanSuccess(plan, 3000, 0, "completed");
    expect(res.costUsagePct).toBe(75);
    expect(res.budgetAdherencePct).toBe(100);
    expect(res.successRate).toBe(100);
  });

  it("calculates success when only savings goal is set", () => {
    const plan = mockPlan(0, 3000);
    const res = calculatePlanSuccess(plan, 1000, 3400, "completed");
    expect(res.actualSavings).toBe(2400);
    expect(res.savingsGoalPct).toBe(80);
    expect(res.successRate).toBe(80);
  });
});
