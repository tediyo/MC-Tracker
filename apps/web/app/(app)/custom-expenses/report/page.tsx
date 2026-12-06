import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CustomExpenseReportView } from "@/components/custom-expenses/custom-expense-report-view";

export default async function CustomExpensesReportPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return <CustomExpenseReportView userId={user.id} />;
}
