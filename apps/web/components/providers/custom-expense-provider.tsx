"use client";

import * as React from "react";
import { createClient } from "@/lib/supabase/client";

export const CUSTOM_EXPENSE_STORAGE_KEY = "mc-tracker-custom-expense-enabled";

type CustomExpenseContextValue = {
  isCustomExpenseEnabled: boolean;
  setCustomExpenseEnabled: (enabled: boolean) => void;
  mounted: boolean;
};

const CustomExpenseContext = React.createContext<CustomExpenseContextValue | null>(null);

function readStoredCustomExpenseEnabled(): boolean {
  try {
    return window.localStorage.getItem(CUSTOM_EXPENSE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function CustomExpenseProvider({ children }: { children: React.ReactNode }) {
  const [isCustomExpenseEnabled, setIsCustomExpenseEnabledState] = React.useState<boolean>(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const stored = readStoredCustomExpenseEnabled();
    setIsCustomExpenseEnabledState(stored);
    setMounted(true);

    const supabase = createClient();

    const syncFromRemote = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        const remoteVal = data?.user?.user_metadata?.custom_expense_enabled;
        if (typeof remoteVal === "boolean") {
          setIsCustomExpenseEnabledState(remoteVal);
          try {
            window.localStorage.setItem(CUSTOM_EXPENSE_STORAGE_KEY, String(remoteVal));
          } catch {}
        }
      } catch {}
    };

    syncFromRemote();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const remoteVal = session?.user?.user_metadata?.custom_expense_enabled;
      if (typeof remoteVal === "boolean") {
        setIsCustomExpenseEnabledState(remoteVal);
        try {
          window.localStorage.setItem(CUSTOM_EXPENSE_STORAGE_KEY, String(remoteVal));
        } catch {}
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const setCustomExpenseEnabled = React.useCallback((enabled: boolean) => {
    setIsCustomExpenseEnabledState(enabled);
    try {
      window.localStorage.setItem(CUSTOM_EXPENSE_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage errors
    }

    try {
      const supabase = createClient();
      supabase.auth.updateUser({ data: { custom_expense_enabled: enabled } }).catch((err) => {
        console.warn("[CustomExpenseProvider] Failed to sync custom_expense_enabled:", err);
      });
    } catch {}
  }, []);

  return (
    <CustomExpenseContext.Provider
      value={{ isCustomExpenseEnabled, setCustomExpenseEnabled, mounted }}
    >
      {children}
    </CustomExpenseContext.Provider>
  );
}

export function useCustomExpensePreference() {
  const ctx = React.useContext(CustomExpenseContext);
  if (!ctx) {
    throw new Error("useCustomExpensePreference must be used within a CustomExpenseProvider");
  }
  return ctx;
}
