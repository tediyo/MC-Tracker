"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EthiopianDatePicker } from "@/components/ui/ethiopian-date-picker";
import { useCalendarPreference } from "@/components/providers/calendar-provider";
import { cn } from "@/lib/utils";
import { ETHIOPIAN_MONTHS, getEthiopianDate } from "@mc-tracker/shared-types";

export const PAGE_SIZE = 10;

/**
 * Formats a row's ISO date (yyyy-mm-dd) in the user's calendar:
 * "Hidar 1, 2019 E.C." for Ethiopian, the ISO date itself for Gregorian.
 */
export function useFormatRowDate(): (isoDate: string) => string {
  const { calendarMode } = useCalendarPreference();
  return React.useCallback(
    (isoDate: string) => {
      if (calendarMode === "gregorian") return isoDate;
      try {
        const eth = getEthiopianDate(isoDate);
        const month = ETHIOPIAN_MONTHS.find((m) => m.number === eth.month);
        return `${month?.nameEn || "Month"} ${eth.day}, ${eth.year} E.C.`;
      } catch {
        return isoDate;
      }
    },
    [calendarMode],
  );
}

export type DateFilterMode = "all" | "date" | "range";

export interface DateFilter {
  mode: DateFilterMode;
  /** yyyy-mm-dd, used when mode is "date" */
  date: string;
  /** yyyy-mm-dd, inclusive, used when mode is "range" (either end may be empty) */
  from: string;
  to: string;
}

export const EMPTY_DATE_FILTER: DateFilter = { mode: "all", date: "", from: "", to: "" };

export function isDateFilterActive(f: DateFilter): boolean {
  if (f.mode === "date") return Boolean(f.date);
  if (f.mode === "range") return Boolean(f.from || f.to);
  return false;
}

/** Row dates are ISO yyyy-mm-dd strings, so plain string comparison is a date comparison. */
export function matchesDateFilter(rowDate: string, f: DateFilter): boolean {
  if (f.mode === "date") return !f.date || rowDate === f.date;
  if (f.mode === "range") {
    // Tolerate the two ends being picked in either order
    const [lo, hi] = f.from && f.to && f.from > f.to ? [f.to, f.from] : [f.from, f.to];
    if (lo && rowDate < lo) return false;
    if (hi && rowDate > hi) return false;
  }
  return true;
}

/** Most recent first: by date, then by when the row was created. */
export function sortNewestFirst<T extends { date: string; created_at?: string | null }>(rows: readonly T[]): T[] {
  return [...rows].sort(
    (a, b) => b.date.localeCompare(a.date) || (b.created_at ?? "").localeCompare(a.created_at ?? ""),
  );
}

const selectClass =
  "h-9 rounded-xl border border-input bg-card px-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20";

export function DateFilterControls({
  value,
  onChange,
}: {
  value: DateFilter;
  onChange: (next: DateFilter) => void;
}) {
  const { calendarMode } = useCalendarPreference();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5">
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
        <select
          value={value.mode}
          onChange={(e) => onChange({ ...value, mode: e.target.value as DateFilterMode })}
          className={selectClass}
          aria-label="Date filter"
        >
          <option value="all">Any date</option>
          <option value="date">On date</option>
          <option value="range">Date range</option>
        </select>
      </div>

      {value.mode === "date" && (
        <EthiopianDatePicker
          label=""
          value={value.date}
          onChange={(date) => onChange({ ...value, date })}
          calendarMode={calendarMode}
          placeholder="Pick a date"
          className="w-[200px]"
        />
      )}

      {value.mode === "range" && (
        <div className="flex items-center gap-1.5">
          <EthiopianDatePicker
            label=""
            value={value.from}
            onChange={(from) => onChange({ ...value, from })}
            calendarMode={calendarMode}
            placeholder="From"
            className="w-[200px]"
          />
          <span className="text-xs text-muted-foreground">to</span>
          <EthiopianDatePicker
            label=""
            value={value.to}
            onChange={(to) => onChange({ ...value, to })}
            calendarMode={calendarMode}
            placeholder="To"
            className="w-[200px]"
          />
        </div>
      )}
    </div>
  );
}

export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="h-9 gap-1 rounded-xl text-xs text-muted-foreground">
      <X className="h-3.5 w-3.5" /> Clear filters
    </Button>
  );
}

export { selectClass as filterSelectClass };

/** Clamp a page number into range and slice the rows for it. */
export function usePagination<T>(rows: readonly T[], page: number) {
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageRows = React.useMemo(
    () => rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [rows, currentPage],
  );
  return { totalPages, currentPage, pageRows };
}

/**
 * Page numbers to show: always the first and last page, the current page and
 * its neighbours, with "…" where pages are skipped. E.g. 1 … 4 5 6 … 12
 */
function pageItems(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const items: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) items.push("…");
    items.push(p);
  });
  return items;
}

export function ListPagination({
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}) {
  if (totalItems === 0) return null;
  const first = (currentPage - 1) * PAGE_SIZE + 1;
  const last = Math.min(currentPage * PAGE_SIZE, totalItems);

  return (
    <div className="flex flex-col gap-2 border-t border-border/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs text-muted-foreground">
        Showing {first}–{last} of {totalItems}
      </span>
      <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 rounded-lg px-2.5 text-xs"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </Button>
        {pageItems(currentPage, totalPages).map((item, i) =>
          item === "…" ? (
            <span key={`gap-${i}`} className="px-1.5 text-xs text-muted-foreground">
              …
            </span>
          ) : (
            <Button
              key={item}
              variant={item === currentPage ? "default" : "outline"}
              size="sm"
              aria-current={item === currentPage ? "page" : undefined}
              className={cn("h-8 min-w-8 rounded-lg px-2.5 text-xs", item === currentPage && "font-bold")}
              onClick={() => onPageChange(item)}
            >
              {item}
            </Button>
          ),
        )}
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 rounded-lg px-2.5 text-xs"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </nav>
    </div>
  );
}
