import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CustomExpensesView } from "@/components/custom-expenses/custom-expenses-view";

export default async function CustomExpensesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return <CustomExpensesView userId={user.id} />;
}
