import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchPlansForYear } from "@/lib/data/plans";
import { fetchCostsInRange } from "@/lib/data/costs";
import { fetchIncomesInRange } from "@/lib/data/incomes";
import { PlanYearGrid } from "@/components/plans/plan-year-grid";
import {
  getEthiopianDate,
  toGregorianDate,
  getDaysInEthiopianMonth,
} from "@mc-tracker/shared-types";

export default async function PlansPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const userCalendarMode: "ethiopian" | "gregorian" =
    (user.user_metadata?.calendar_mode as any) === "gregorian" ? "gregorian" : "ethiopian";

  const { year: yearParam } = await searchParams;
  const currentEth = getEthiopianDate(new Date());
  const currentGregYear = new Date().getFullYear();
  const defaultYear = userCalendarMode === "gregorian" ? currentGregYear : currentEth.year;
  const year = yearParam ? Number(yearParam) : defaultYear;

  let startIso: string;
  let endIso: string;

  if (userCalendarMode === "gregorian") {
    startIso = `${year}-01-01`;
    endIso = `${year}-12-31`;
  } else {
    const daysInPagume = getDaysInEthiopianMonth(year, 13);
    const startDate = toGregorianDate(year, 1, 1);
    const endDate = toGregorianDate(year, 13, daysInPagume);
    startIso = startDate.toISOString().slice(0, 10);
    endIso = endDate.toISOString().slice(0, 10);
  }

  const [plans, costs, incomes] = await Promise.all([
    fetchPlansForYear(supabase, user.id, year),
    fetchCostsInRange(supabase, user.id, startIso, endIso),
    fetchIncomesInRange(supabase, user.id, startIso, endIso),
  ]);

  const costsByMonth: Record<number, number> = {};
  const incomesByMonth: Record<number, number> = {};

  for (const c of costs) {
    let m: number;
    if (userCalendarMode === "gregorian") {
      m = new Date(c.date).getMonth() + 1;
    } else {
      m = getEthiopianDate(c.date).month;
    }
    costsByMonth[m] = (costsByMonth[m] || 0) + Number(c.amount);
  }

  for (const inc of incomes) {
    let m: number;
    if (userCalendarMode === "gregorian") {
      m = new Date(inc.date).getMonth() + 1;
    } else {
      m = getEthiopianDate(inc.date).month;
    }
    incomesByMonth[m] = (incomesByMonth[m] || 0) + Number(inc.amount);
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-1 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Annual Budget Plans
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track monthly budget limits, savings targets, and actual achievement rates.
          </p>
        </div>
      </div>

      <PlanYearGrid
        year={year}
        plans={plans}
        costsByMonth={costsByMonth}
        incomesByMonth={incomesByMonth}
        calendarMode={userCalendarMode}
      />
    </div>
  );
}
