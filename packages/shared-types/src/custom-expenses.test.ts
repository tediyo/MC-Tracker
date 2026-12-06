import { describe, it, expect } from "vitest";
import { customExpenseSchema, summarizeCustomExpenses, type CustomExpenseRow } from "./custom-expenses";

function row(id: string, amount: number, reason: string, date: string): CustomExpenseRow {
  return {
    id,
    user_id: "user-1",
    amount,
    reason,
    date,
    created_at: "2026-01-01T00:00:00.000Z",
  };
}

describe("customExpenseSchema", () => {
  it("accepts a valid custom expense", () => {
    const parsed = customExpenseSchema.safeParse({
      amount: "1250.5",
      reason: "Laptop repair",
      date: "2026-05-10",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty reason or non-positive amount", () => {
    expect(
      customExpenseSchema.safeParse({ amount: 0, reason: "Test", date: "2026-05-10" }).success,
    ).toBe(false);
    expect(
      customExpenseSchema.safeParse({ amount: 500, reason: "   ", date: "2026-05-10" }).success,
    ).toBe(false);
  });
});

describe("summarizeCustomExpenses", () => {
  it("returns zeros for empty list", () => {
    const summary = summarizeCustomExpenses([], "gregorian");
    expect(summary.totalAmount).toBe(0);
    expect(summary.entryCount).toBe(0);
    expect(summary.averageAmount).toBe(0);
    expect(summary.largestExpense).toBeNull();
  });

  it("aggregates totals, largest item, monthly series, and top reasons", () => {
    const items = [
      row("1", 1000, "Car Repair", "2026-03-10"),
      row("2", 500, "car repair", "2026-04-02"),
      row("3", 2500, "Medical Visit", "2026-04-15"),
    ];

    const summary = summarizeCustomExpenses(items, "gregorian");
    expect(summary.totalAmount).toBe(4000);
    expect(summary.entryCount).toBe(3);
    expect(summary.averageAmount).toBeCloseTo(4000 / 3);
    expect(summary.largestExpense?.id).toBe("3");
    expect(summary.monthlySeries).toHaveLength(2);
    expect(summary.monthlySeries[0]?.key).toBe("2026-03");
    expect(summary.monthlySeries[1]?.total).toBe(3000);
    expect(summary.topReasons[0]?.reason).toBe("Medical Visit");
    expect(summary.topReasons[0]?.percentage).toBe(63);
    expect(summary.topReasons[1]?.count).toBe(2);
  });
});
