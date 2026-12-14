"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Disc3, Lock, Mail, ArrowRight } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "Admin / Tyre Engineer",
    email: "admin@ttcmining.id",
    pass: "admin123",
    desc: "Akses penuh (Master, Movement, Inspeksi, Scrap, Import/Export, Pengaturan)",
  },
  {
    label: "Tyreman / Inspector",
    email: "tyreman@ttcmining.id",
    pass: "tyreman123",
    desc: "Input Movement, Inspeksi lapangan (PSI/RTD), Scrap & foto kerusakan",
  },
  {
    label: "Plant Manager (Viewer)",
    email: "manager@ttcmining.id",
    pass: "viewer123",
    desc: "View-only Dashboard, CPH, Histori Ban, dan Export Excel",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const [company, setCompany] = useState<{
    companyName: string;
    siteName: string;
    logoUrl: string | null;
  } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/company")
      .then((r) => r.json())
      .then((d) => {
        if (d.company) setCompany(d.company);
      })
      .catch(() => {});

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          router.replace("/");
          return;
        }
        if (data.demoMode) {
          setDemoMode(true);
          setEmail("admin@ttcmining.id");
          setPassword("admin123");
        }
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
        setLoading(false);
        return;
      }
      router.replace("/");
    } catch {
      setError("Gagal terhubung ke server.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          {company?.logoUrl ? (
            <img
              src={company.logoUrl}
              alt={company.companyName}
              className="w-16 h-16 mx-auto rounded-2xl object-contain bg-white p-1.5 border border-slate-700"
            />
          ) : (
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center">
              <Disc3 className="w-8 h-8 text-amber-400" />
            </div>
          )}
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Tyre Management System
            </h1>
            {demoMode && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold uppercase tracking-wider">
                Demo
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">
            {company?.companyName
              ? `${company.companyName} — ${company.siteName}`
              : "Sistem Manajemen Ban OTR & Alat Berat Mining (HM & CPH)"}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl"
        >
          {error && (
            <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                placeholder="nama@perusahaan.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-500"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? "Memproses..." : "Masuk ke Aplikasi"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Demo Account Quick Switcher — only visible when DEMO_MODE=true */}
        {demoMode && (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Akun Demo Bawaan (Klik untuk isi otomatis)
            </p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className="w-full text-left p-2.5 rounded-lg bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-400">
                      {acc.label}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {acc.email}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{acc.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="text-center text-xs text-slate-500 pt-2">
          © 2026 Mubarak&apos;s Project · All Rights Reserved
        </p>
      </div>
    </div>
  );
}
