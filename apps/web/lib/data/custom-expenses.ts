import type { CustomExpenseRow, CustomExpenseInput } from "@mc-tracker/shared-types";

type Client = any;

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}

function sortExpenses(rows: CustomExpenseRow[]): CustomExpenseRow[] {
  return [...rows].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return (b.created_at || "").localeCompare(a.created_at || "");
  });
}

async function readMetadataExpenses(supabase: Client): Promise<CustomExpenseRow[]> {
  const { data: { user } } = await supabase.auth.getUser();
  const meta = user?.user_metadata?.custom_expenses;
  return Array.isArray(meta) ? sortExpenses(meta as CustomExpenseRow[]) : [];
}

async function writeMetadataExpenses(supabase: Client, rows: CustomExpenseRow[]): Promise<void> {
  const { error } = await supabase.auth.updateUser({
    data: { custom_expenses: rows },
  });
  if (error) throw error;
}

export async function fetchCustomExpenses(
  supabase: Client,
  userId: string,
): Promise<CustomExpenseRow[]> {
  const { data, error } = await supabase
    .from("custom_expenses")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (!error) {
    return (data ?? []).map((r: any) => ({ ...r, amount: Number(r.amount) })) as CustomExpenseRow[];
  }

  if (isMissingTableError(error)) {
    return readMetadataExpenses(supabase);
  }

  throw error;
}

export async function createCustomExpense(
  supabase: Client,
  userId: string,
  input: CustomExpenseInput,
): Promise<CustomExpenseRow> {
  const payload = {
    user_id: userId,
    amount: Number(input.amount),
    reason: input.reason.trim(),
    date: input.date,
  };

  const { data, error } = await supabase
    .from("custom_expenses")
    .insert(payload)
    .select()
    .single();

  if (!error) {
    return { ...data, amount: Number(data.amount) } as CustomExpenseRow;
  }

  if (isMissingTableError(error)) {
    const existing = await readMetadataExpenses(supabase);
    const now = new Date().toISOString();
    const newRow: CustomExpenseRow = {
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      user_id: userId,
      amount: payload.amount,
      reason: payload.reason,
      date: payload.date,
      created_at: now,
      updated_at: now,
    };
    await writeMetadataExpenses(supabase, [newRow, ...existing]);
    return newRow;
  }

  throw error;
}

export async function updateCustomExpense(
  supabase: Client,
  userId: string,
  id: string,
  input: CustomExpenseInput,
): Promise<CustomExpenseRow> {
  const payload = {
    amount: Number(input.amount),
    reason: input.reason.trim(),
    date: input.date,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("custom_expenses")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  if (!error) {
    return { ...data, amount: Number(data.amount) } as CustomExpenseRow;
  }

  if (isMissingTableError(error)) {
    const existing = await readMetadataExpenses(supabase);
    let updated: CustomExpenseRow | null = null;
    const next = existing.map((item) => {
      if (item.id !== id) return item;
      updated = { ...item, ...payload };
      return updated;
    });
    if (!updated) throw new Error("Custom expense not found");
    await writeMetadataExpenses(supabase, next);
    return updated;
  }

  throw error;
}

export async function deleteCustomExpense(
  supabase: Client,
  userId: string,
  id: string,
): Promise<void> {
  const { error } = await supabase
    .from("custom_expenses")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (!error) return;

  if (isMissingTableError(error)) {
    const existing = await readMetadataExpenses(supabase);
    const next = existing.filter((item) => item.id !== id);
    await writeMetadataExpenses(supabase, next);
    return;
  }

  throw error;
}
