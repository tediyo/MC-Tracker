"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { WalletCards } from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useCustomExpensePreference } from "@/components/providers/custom-expense-provider";

interface BottomNavProps {
  userEmail?: string;
}

export function BottomNav({ userEmail }: BottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isCustomExpenseEnabled, mounted } = useCustomExpensePreference();

  const navItems = React.useMemo(() => {
    if (!mounted || !isCustomExpenseEnabled) return NAV_ITEMS;
    const costsIdx = NAV_ITEMS.findIndex((item) => item.href === "/costs");
    const customItem = { href: "/custom-expenses", label: "Custom", icon: WalletCards };
    if (costsIdx === -1) return [...NAV_ITEMS, customItem];
    return [
      ...NAV_ITEMS.slice(0, costsIdx + 1),
      customItem,
      ...NAV_ITEMS.slice(costsIdx + 1),
    ];
  }, [isCustomExpenseEnabled, mounted]);

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 flex items-center justify-center px-3 md:hidden pointer-events-none">
      {/* Floating Compact Pill Nav Container - Perfectly sized for small mobile screens */}
      <div className="pointer-events-auto flex w-full max-w-[420px] items-center justify-around rounded-full border border-border bg-card/95 px-2 py-1.5 shadow-xl backdrop-blur-md">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              prefetch={true}
              onMouseEnter={() => router.prefetch(href)}
              onPointerDown={() => router.prefetch(href)}
              className={cn(
                "flex flex-col items-center justify-center rounded-full px-2 py-1 text-center transition-colors flex-1 max-w-[64px]",
                active ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className={cn("h-4 w-4", active ? "text-emerald-500" : "text-muted-foreground")} />
              <span className="text-[10px] tracking-tight mt-0.5 whitespace-nowrap">{label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
