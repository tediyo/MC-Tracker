"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { CalendarProvider } from "@/components/providers/calendar-provider";
import { LiveModeProvider } from "@/components/providers/live-mode-provider";
import { CategoryProvider } from "@/components/providers/category-provider";
import { CustomExpenseProvider } from "@/components/providers/custom-expense-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  }));

  return (
    <ThemeProvider>
      <CalendarProvider>
        <LiveModeProvider>
          <CustomExpenseProvider>
            <QueryClientProvider client={queryClient}>
              <CategoryProvider>
                {children}
                <Toaster richColors position="top-right" />
              </CategoryProvider>
            </QueryClientProvider>
          </CustomExpenseProvider>
        </LiveModeProvider>
      </CalendarProvider>
    </ThemeProvider>
  );
}
