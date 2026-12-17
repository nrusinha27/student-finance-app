"use client";

import { usePathname, useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import { useState } from "react";
import { Menu, X } from "lucide-react";

// Pages that should NOT show the sidebar (auth pages and hub)
const AUTH_PATHS = ["/login", "/signup", "/hub"];

export default function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = AUTH_PATHS.includes(pathname);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (isAuthPage) {
    // Clean centered layout for login/signup — no sidebar
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper p-8">
        {children}
      </div>
    );
  }

  // Normal app layout with sidebar - responsive
  return (
    <div className="app-shell flex min-h-screen flex-col gap-3 p-3 md:flex-row md:gap-5 md:p-5">
      {/* Mobile header with menu button */}
      <div className="flex items-center justify-between rounded-2xl border border-white/70 bg-sand/85 p-4 shadow-lg shadow-slate-900/5 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /><h1 className="font-display text-2xl font-bold text-moss">Wealth</h1></div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="rounded-xl border border-mint bg-paper p-2 text-ink transition hover:border-moss"
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile sidebar drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      <div
        className={`fixed bottom-3 left-3 top-3 z-50 w-64 transform overflow-hidden rounded-2xl border border-white/80 bg-sand/90 shadow-2xl shadow-slate-900/15 backdrop-blur-xl transition-transform md:static md:w-auto md:translate-x-0 md:shadow-lg ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar onNavClick={() => setMobileMenuOpen(false)} />
      </div>

      {/* Main content */}
      <main className="app-main flex-1 overflow-y-auto rounded-2xl border border-white/70 bg-paper/45 p-4 shadow-inner backdrop-blur-[2px] md:p-8">
        {children}
      </main>
    </div>
  );
}
