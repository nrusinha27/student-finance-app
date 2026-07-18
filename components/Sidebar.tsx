"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Receipt, GraduationCap, PiggyBank, LogOut, Sparkles, LineChart } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Receipt },
  { href: "/analytics", label: "Analytics", icon: LineChart },
  { href: "/grants", label: "Grants", icon: GraduationCap },
  { href: "/savings", label: "Savings goals", icon: PiggyBank },
  { href: "/ai-coach", label: "AI Coach", icon: Sparkles },
];

import { ThemeToggle } from "./ThemeToggle";
import CalendarWidget from "./CalendarWidget";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <aside className="w-64 bg-sand border-r border-mint flex flex-col p-6 z-10 shadow-sm">
      <h1 className="font-display text-3xl mb-10 text-moss font-bold">Wealth</h1>
      <nav className="flex flex-col gap-1">
        {links.map((link) => {
          const Icon = link.icon;
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`group flex items-center gap-3 text-sm px-3 py-2.5 rounded-lg transition-colors ${
                active
                  ? "bg-paper text-moss font-semibold"
                  : "text-clay hover:text-ink hover:bg-paper"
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
      
      <div className="flex-shrink-0 mt-4 mb-4">
        <CalendarWidget />
      </div>

      <div className="flex flex-col gap-1 mt-auto">
        <ThemeToggle />
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-clay hover:text-ink transition-colors text-left px-3 py-2"
        >
          <LogOut size={16} />
          Log out
        </button>
      </div>
    </aside>
  );
}
