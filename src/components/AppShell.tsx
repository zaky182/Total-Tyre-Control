"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Truck,
  Disc3,
  ClipboardCheck,
  AlertTriangle,
  Settings,
  LogOut,
  FileSpreadsheet,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TYREMAN" | "VIEWER";
}

interface AppShellProps {
  children: React.ReactNode;
  onUserLoaded?: (user: CurrentUser) => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/units", label: "Unit & Posisi", icon: Truck },
  { href: "/tyres", label: "Master Ban", icon: Disc3 },
  { href: "/inspections", label: "Inspeksi", icon: ClipboardCheck },
  { href: "/scrap", label: "Scrap & Analisa", icon: AlertTriangle },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

export default function AppShell({ children, onUserLoaded }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [company, setCompany] = useState<{
    companyName: string;
    siteName: string;
    logoUrl: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/company")
      .then((r) => r.json())
      .then((d) => {
        if (active && d.company) setCompany(d.company);
      })
      .catch(() => {});

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (!data.user) {
          router.replace("/login");
          return;
        }
        setUser(data.user);
        setDemoMode(Boolean(data.demoMode));
        onUserLoaded?.(data.user);
        setLoading(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router, onUserLoaded]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <Disc3 className="w-10 h-10 text-amber-500 animate-spin" />
          <p className="text-sm font-medium">Memuat Tyre Management System...</p>
        </div>
      </div>
    );
  }

  const visibleNav = NAV_ITEMS;

  const roleBadgeColor =
    user.role === "ADMIN"
      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
      : user.role === "TYREMAN"
      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
      : "bg-sky-500/20 text-sky-300 border-sky-500/40";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 border-r border-slate-800">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          {company?.logoUrl ? (
            <img
              src={company.logoUrl}
              alt={company.companyName}
              className="w-10 h-10 rounded-xl object-contain bg-white/95 p-1 border border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
              <Disc3 className="w-6 h-6 text-amber-400" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-bold text-slate-100 leading-tight tracking-tight truncate">
              Tyre Management
            </h1>
            <p className="text-xs text-slate-400 truncate">
              {company?.companyName || "System — Mining & OTR"}
            </p>
            {demoMode && (
              <span className="inline-block mt-1 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold uppercase tracking-wider">
                Demo Mode
              </span>
            )}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-3">
          <a
            href="/api/excel/export?type=report"
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Laporan Excel (.xlsx)
          </a>

          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-200 truncate">
                {user.name}
              </p>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${roleBadgeColor}`}
              >
                {user.role}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">
              {user.email}
            </p>
            <button
              onClick={handleLogout}
              className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-400 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Disc3 className="w-6 h-6 text-amber-400" />
          <div>
            <p className="font-bold text-sm text-slate-100 leading-none">
              Tyre Management System
            </p>
            <p className="text-[11px] text-slate-400">{user.role}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/excel/export?type=report"
            className="p-2 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30"
            title="Export Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
          </a>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-800 text-slate-200"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-72 h-full bg-slate-900 border-r border-slate-800 p-4 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">{user.name}</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium ${
                      active
                        ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Mobile Bottom Nav Bar (for fast field access by Tyreman) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-900/95 backdrop-blur border-t border-slate-800 grid grid-cols-5">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-2 text-[10px] font-medium ${
                active ? "text-amber-400" : "text-slate-400"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
