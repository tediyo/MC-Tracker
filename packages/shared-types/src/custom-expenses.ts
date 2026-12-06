import { z } from "zod";
import { getEthiopianDate, ETHIOPIAN_MONTHS } from "./ethiopian-calendar";

export interface CustomExpenseRow {
  id: string;
  user_id: string;
  amount: number;
  reason: string;
  date: string;
  created_at: string;
  updated_at?: string;
}

export const customExpenseSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Enter a valid cost amount" })
    .positive("Cost must be greater than 0"),
  reason: z.string().trim().min(1, "Please enter a reason").max(500, "Reason is too long"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format"),
});

export type CustomExpenseInput = z.infer<typeof customExpenseSchema>;

export interface CustomExpenseBucket {
  key: string;
  label: string;
  total: number;
  count: number;
}

export interface CustomExpenseReasonSummary {
  reason: string;
  total: number;
  count: number;
  percentage: number;
}

export interface CustomExpenseSummary {
  totalAmount: number;
  entryCount: number;
  averageAmount: number;
  largestExpense: CustomExpenseRow | null;
  monthlySeries: CustomExpenseBucket[];
  topReasons: CustomExpenseReasonSummary[];
}

const GREGORIAN_SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Pure aggregation helper for Custom Expense Dashboard Reports.
 */
export function summarizeCustomExpenses(
  expenses: readonly CustomExpenseRow[],
  calendarMode: "ethiopian" | "gregorian" = "ethiopian",
): CustomExpenseSummary {
  let totalAmount = 0;
  let largestExpense: CustomExpenseRow | null = null;
  const bucketMap = new Map<string, CustomExpenseBucket>();
  const reasonMap = new Map<string, { reason: string; total: number; count: number }>();

  for (const item of expenses) {
    const amt = Number(item.amount) || 0;
    totalAmount += amt;

    if (!largestExpense || amt > Number(largestExpense.amount)) {
      largestExpense = item;
    }

    // Monthly bucket
    let bucketKey: string;
    let bucketLabel: string;
    if (calendarMode === "gregorian") {
      const [yStr, mStr] = item.date.split("-");
      const y = parseInt(yStr || "0", 10);
      const m = parseInt(mStr || "1", 10);
      bucketKey = `${y}-${String(m).padStart(2, "0")}`;
      bucketLabel = `${GREGORIAN_SHORT_MONTHS[m - 1] || `M${m}`} ${y}`;
    } else {
      const eth = getEthiopianDate(item.date);
      const monthInfo = ETHIOPIAN_MONTHS[eth.month - 1];
      bucketKey = `${eth.year}-${String(eth.month).padStart(2, "0")}`;
      bucketLabel = `${monthInfo?.nameEn || `M${eth.month}`} ${eth.year}`;
    }

    const existingBucket = bucketMap.get(bucketKey);
    if (existingBucket) {
      existingBucket.total += amt;
      existingBucket.count += 1;
    } else {
      bucketMap.set(bucketKey, {
        key: bucketKey,
        label: bucketLabel,
        total: amt,
        count: 1,
      });
    }

    // Reason aggregation (case-insensitive grouping, preserving first display casing)
    const trimmedReason = item.reason.trim() || "Unspecified";
    const reasonKey = trimmedReason.toLowerCase();
    const existingReason = reasonMap.get(reasonKey);
    if (existingReason) {
      existingReason.total += amt;
      existingReason.count += 1;
    } else {
      reasonMap.set(reasonKey, {
        reason: trimmedReason,
        total: amt,
        count: 1,
      });
    }
  }

  const entryCount = expenses.length;
  const averageAmount = entryCount > 0 ? totalAmount / entryCount : 0;

  const monthlySeries = Array.from(bucketMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key),
  );

  const topReasons: CustomExpenseReasonSummary[] = Array.from(reasonMap.values())
    .sort((a, b) => b.total - a.total)
    .map((r) => ({
      reason: r.reason,
      total: r.total,
      count: r.count,
      percentage: totalAmount > 0 ? Math.round((r.total / totalAmount) * 100) : 0,
    }));

  return {
    totalAmount,
    entryCount,
    averageAmount,
    largestExpense,
    monthlySeries,
    topReasons,
  };
}
