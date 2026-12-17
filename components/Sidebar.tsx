"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Receipt, GraduationCap, PiggyBank, LogOut, Sparkles, LineChart, Repeat, ArrowUpRight, ShieldCheck } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Receipt },
  { href: "/analytics", label: "Analytics", icon: LineChart },
  { href: "/subscriptions", label: "Subscriptions", icon: Repeat },
  { href: "/grants", label: "Grants", icon: GraduationCap },
  { href: "/savings", label: "Savings goals", icon: PiggyBank },
  { href: "/ai-coach", label: "AI Coach", icon: Sparkles },
];

import { ThemeToggle } from "./ThemeToggle";
import CalendarWidget from "./CalendarWidget";

export default function Sidebar({ onNavClick }: { onNavClick?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Logout failed");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
      setLoggingOut(false);
    }
  }

  return (
    <aside className="flex h-full w-64 flex-col overflow-y-auto p-4 md:p-5">
      <div className="mb-7 hidden items-center justify-between md:flex"><div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.12)]" /><h1 className="font-display text-3xl font-bold text-moss">Wealth</h1></div><span className="text-[10px] font-bold uppercase tracking-widest text-clay">OS</span></div>
      <div className="mb-3 flex items-center justify-between px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-clay"><span>Workspace</span><ArrowUpRight size={13} /></div>
      <nav className="flex flex-col gap-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavClick}
              className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition-all ${
                active
                  ? "bg-paper font-semibold text-moss shadow-sm ring-1 ring-mint"
                  : "text-clay hover:bg-paper/80 hover:text-ink"
              }`}
            >
              <Icon
                size={18}
                className={active ? "text-moss" : "text-clay group-hover:text-ink"}
              />
              <span className="tracking-wide">{link.label}</span>
            </Link>
          );
        })}
      </nav>
      
      <div className="flex-shrink-0 mt-4 mb-4 hidden md:block">
        <CalendarWidget />
      </div>

      <div className="mb-4 hidden rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/10 md:block">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400"><ShieldCheck size={15} /> Money pulse</div>
        <p className="mt-1 text-[11px] leading-relaxed text-clay">Your spending rhythm is looking steady this week.</p>
      </div>

      <div className="flex flex-col gap-1 mt-auto">
        <ThemeToggle />
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex items-center gap-2 px-3 py-2 text-left text-sm text-clay transition-colors hover:text-ink disabled:cursor-wait disabled:opacity-50"
        >
          <LogOut size={16} />
          {loggingOut ? "Logging out..." : "Log out"}
        </button>
      </div>
    </aside>
  );
}
