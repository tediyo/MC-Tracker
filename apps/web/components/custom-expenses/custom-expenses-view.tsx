"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  WalletCards,
  BarChart3,
  Pencil,
  Trash2,
  Save,
  Search,
  Calendar,
  PlusCircle,
} from "lucide-react";
import {
  customExpenseSchema,
  getEthiopianDate,
  ETHIOPIAN_MONTHS,
  type CustomExpenseRow,
} from "@mc-tracker/shared-types";
import { createClient } from "@/lib/supabase/client";
import {
  fetchCustomExpenses,
  createCustomExpense,
  updateCustomExpense,
  deleteCustomExpense,
} from "@/lib/data/custom-expenses";
import { useCustomExpensePreference } from "@/components/providers/custom-expense-provider";
import { useCalendarPreference } from "@/components/providers/calendar-provider";
import { formatCurrency, todayIsoDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { EthiopianDatePicker } from "@/components/ui/ethiopian-date-picker";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function formatDisplayDate(isoDate: string, calendarMode: "ethiopian" | "gregorian"): string {
  if (calendarMode === "gregorian") return isoDate;
  try {
    const eth = getEthiopianDate(isoDate);
    const monthName = ETHIOPIAN_MONTHS[eth.month - 1]?.nameEn ?? `Month ${eth.month}`;
    return `${monthName} ${eth.day}, ${eth.year} E.C.`;
  } catch {
    return isoDate;
  }
}

export function CustomExpensesView({ userId }: { userId: string }) {
  const supabase = React.useMemo(() => createClient(), []);
  const queryClient = useQueryClient();
  const { isCustomExpenseEnabled, setCustomExpenseEnabled, mounted } = useCustomExpensePreference();
  const { calendarMode } = useCalendarPreference();

  // Add form state
  const [amount, setAmount] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [date, setDate] = React.useState(todayIsoDate());
  const [search, setSearch] = React.useState("");

  // Edit dialog state
  const [editing, setEditing] = React.useState<CustomExpenseRow | null>(null);
  const [editAmount, setEditAmount] = React.useState("");
  const [editReason, setEditReason] = React.useState("");
  const [editDate, setEditDate] = React.useState(todayIsoDate());

  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ["custom-expenses", userId],
    queryFn: () => fetchCustomExpenses(supabase, userId),
    enabled: !!userId,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      createCustomExpense(supabase, userId, {
        amount: parseFloat(amount),
        reason: reason.trim(),
        date,
      }),
    onSuccess: () => {
      toast.success("Custom expense saved");
      setAmount("");
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["custom-expenses", userId] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to save custom expense");
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editing) throw new Error("No entry selected");
      return updateCustomExpense(supabase, userId, editing.id, {
        amount: parseFloat(editAmount),
        reason: editReason.trim(),
        date: editDate,
      });
    },
    onSuccess: () => {
      toast.success("Custom expense updated");
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["custom-expenses", userId] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update custom expense");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCustomExpense(supabase, userId, id),
    onSuccess: () => {
      toast.success("Custom expense deleted");
      queryClient.invalidateQueries({ queryKey: ["custom-expenses", userId] });
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to delete custom expense");
    },
  });

  const handleSaveNew = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customExpenseSchema.safeParse({
      amount: parseFloat(amount),
      reason,
      date,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Check your inputs");
      return;
    }
    createMutation.mutate();
  };

  const openEditDialog = (item: CustomExpenseRow) => {
    setEditing(item);
    setEditAmount(String(item.amount));
    setEditReason(item.reason);
    setEditDate(item.date);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = customExpenseSchema.safeParse({
      amount: parseFloat(editAmount),
      reason: editReason,
      date: editDate,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || "Check your inputs");
      return;
    }
    updateMutation.mutate();
  };

  const filteredExpenses = React.useMemo(() => {
    if (!search.trim()) return expenses;
    const term = search.toLowerCase();
    return expenses.filter(
      (item) =>
        item.reason.toLowerCase().includes(term) ||
        item.date.includes(term) ||
        String(item.amount).includes(term),
    );
  }, [expenses, search]);

  const totalFiltered = filteredExpenses.reduce((sum, item) => sum + Number(item.amount), 0);

  if (mounted && !isCustomExpenseEnabled) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-4 py-10">
        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <WalletCards className="h-5 w-5 text-primary" />
              <span>Custom Expense is Turned Off</span>
            </CardTitle>
            <CardDescription>
              Enable the Custom Expense toggle in your Profile settings to register and track one-time non-constant costs.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button onClick={() => setCustomExpenseEnabled(true)} className="rounded-xl gap-2">
              <WalletCards className="h-4 w-4" />
              <span>Turn On Custom Expense</span>
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/profile">Go to Profile Settings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      {/* Header + Section Switcher */}
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <WalletCards className="h-6 w-6 text-primary" />
            <span>Custom Expenses</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Register one-time, non-constant custom costs separately from your recurring budget.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button variant="default" size="sm" className="rounded-xl gap-2" asChild>
            <Link href="/custom-expenses">
              <PlusCircle className="h-4 w-4" />
              <span>Log &amp; Edit</span>
            </Link>
          </Button>
          <Button variant="outline" size="sm" className="rounded-xl gap-2" asChild>
            <Link href="/custom-expenses/report" prefetch={true}>
              <BarChart3 className="h-4 w-4 text-primary" />
              <span>Dashboard Report</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Add Custom Expense Form */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3 border-b border-border/40">
          <CardTitle className="text-base font-bold text-foreground">
            Register Custom Cost
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <form onSubmit={handleSaveNew} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="custom-cost-amount">Cost (Amount)</Label>
                <Input
                  id="custom-cost-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="rounded-xl"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <EthiopianDatePicker
                  label="Date"
                  value={date}
                  onChange={setDate}
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="custom-cost-reason">Reason</Label>
              <Textarea
                id="custom-cost-reason"
                placeholder="Describe this one-time custom cost (e.g., Laptop repair, Emergency travel, Gift)..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="rounded-xl min-h-[84px]"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <Button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-xl gap-2"
              >
                <Save className="h-4 w-4" />
                <span>{createMutation.isPending ? "Saving..." : "Save"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Registered Custom Expenses List */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3 border-b border-border/40 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base font-bold text-foreground">
              Registered Custom Costs
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              {filteredExpenses.length} {filteredExpenses.length === 1 ? "entry" : "entries"} • Total:{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {formatCurrency(totalFiltered)}
              </span>
            </CardDescription>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search reason or amount..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 rounded-xl"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Loading custom expenses...
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {search.trim()
                ? "No custom expenses match your search."
                : "No one-time custom expenses registered yet."}
            </div>
          ) : (
            <div className="divide-y divide-border/50">
              {filteredExpenses.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-accent/20 transition-colors"
                >
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      <span>{formatDisplayDate(item.date, calendarMode)}</span>
                    </div>
                    <p className="text-sm font-medium text-foreground break-words">
                      {item.reason}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-base font-bold text-foreground tabular-nums">
                      {formatCurrency(Number(item.amount))}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog(item)}
                        className="h-8 rounded-lg gap-1.5 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5 text-primary" />
                        <span>Edit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          if (confirm("Delete this custom expense?")) {
                            deleteMutation.mutate(item.id);
                          }
                        }}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Custom Expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-custom-amount">Cost (Amount)</Label>
              <Input
                id="edit-custom-amount"
                type="number"
                step="0.01"
                min="0"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                className="rounded-xl"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <EthiopianDatePicker
                label="Date"
                value={editDate}
                onChange={setEditDate}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-custom-reason">Reason</Label>
              <Textarea
                id="edit-custom-reason"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                className="rounded-xl min-h-[84px]"
                required
              />
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="rounded-xl gap-2"
              >
                <Save className="h-4 w-4" />
                <span>{updateMutation.isPending ? "Saving..." : "Save"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
