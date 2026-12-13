"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { formatIdr, formatNumber } from "@/lib/ttc";
import {
  Disc3,
  Truck,
  AlertTriangle,
  TrendingDown,
  Activity,
  FileSpreadsheet,
  Wrench,
  CheckCircle2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

interface DashboardData {
  summary: {
    totalTyres: number;
    totalUnits: number;
    operatingUnits: number;
    statusCounts: {
      NEW: number;
      INSTALLED: number;
      REPAIR: number;
      SCRAP: number;
    };
    totalInventoryValueIdr: number;
    avgScrapHm: number;
    avgScrapCphIdr: number;
    prematureCount: number;
    prematureRatePct: number;
  };
  brandComparison: {
    brand: string;
    count: number;
    avgActualCphIdr: number;
    avgProjectedCphIdr: number;
    avgProjectedLifeHm: number;
  }[];
  scrapByDamage: { code: string; name: string; count: number }[];
  alerts: {
    tyreId: string;
    serialNumber: string;
    unitCode: string;
    position: number | null;
    type: "LOW_RTD" | "PRESSURE";
    severity: "WARNING" | "CRITICAL";
    detail: string;
  }[];
  recentInspections: {
    id: string;
    inspectedAt: string;
    position: number;
    pressurePsi: number;
    pressureStatus: string;
    rtdAvg: number;
    rtdStatus: string;
    condition: string;
    tyre: { serialNumber: string; brand: string };
    unit: { unitCode: string };
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((d) => {
        if (d.summary) setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Dashboard Tyre Management System
            </h1>
            <p className="text-sm text-slate-400">
              Ringkasan performa ban OTR, CPH (IDR/HM), Projected Life, dan peringatan lapangan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/inspections"
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              + Inspeksi Cepat
            </Link>
            <a
              href="/api/excel/export?type=report"
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              Export Excel
            </a>
          </div>
        </div>

        {loading || !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Ban Terpasang / Total</span>
                  <Disc3 className="w-4 h-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.summary.statusCounts.INSTALLED}{" "}
                  <span className="text-sm font-normal text-slate-400">
                    / {data.summary.totalTyres}
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Stok Baru: <strong className="text-sky-400">{data.summary.statusCounts.NEW}</strong>{" "}
                  • Repair: <strong className="text-amber-400">{data.summary.statusCounts.REPAIR}</strong>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Armada Aktif</span>
                  <Truck className="w-4 h-4 text-amber-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.summary.operatingUnits}{" "}
                  <span className="text-sm font-normal text-slate-400">
                    / {data.summary.totalUnits} Unit
                  </span>
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Nilai Aset Ban: <strong className="text-slate-200">{formatIdr(data.summary.totalInventoryValueIdr)}</strong>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Rata-rata CPH Scrap</span>
                  <TrendingDown className="w-4 h-4 text-sky-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {formatIdr(data.summary.avgScrapCphIdr)}
                  <span className="text-xs font-normal text-slate-400">/HM</span>
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Rata-rata Umur Scrap:{" "}
                  <strong className="text-emerald-400">
                    {formatNumber(data.summary.avgScrapHm)} HM
                  </strong>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
                  <span>Premature Failure</span>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-white">
                  {data.summary.prematureRatePct}%
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {data.summary.prematureCount} dari {data.summary.statusCounts.SCRAP} ban scrap prematur
                </p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Brand CPH & Projected Life Chart */}
              <div className="lg:col-span-2 p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Perbandingan Performa Brand (Projected CPH vs Actual CPH)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Dalam Rupiah per Hour Meter (Rp/HM) — semakin rendah semakin ekonomis
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.brandComparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="brand" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                        formatter={(val: number) => formatIdr(val) + "/HM"}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar
                        dataKey="avgActualCphIdr"
                        name="Actual CPH (Rp/HM)"
                        fill="#f59e0b"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="avgProjectedCphIdr"
                        name="Projected CPH (Rp/HM)"
                        fill="#10b981"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Mini Brand Table */}
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2">Brand</th>
                        <th className="py-2 text-right">Qty</th>
                        <th className="py-2 text-right">Projected Life</th>
                        <th className="py-2 text-right">Projected CPH</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {data.brandComparison.map((b) => (
                        <tr key={b.brand} className="text-slate-200">
                          <td className="py-2 font-semibold">{b.brand}</td>
                          <td className="py-2 text-right">{b.count}</td>
                          <td className="py-2 text-right text-emerald-400 font-medium">
                            {b.avgProjectedLifeHm > 0
                              ? `${formatNumber(b.avgProjectedLifeHm)} HM`
                              : "-"}
                          </td>
                          <td className="py-2 text-right font-semibold text-amber-400">
                            {b.avgProjectedCphIdr > 0
                              ? `${formatIdr(b.avgProjectedCphIdr)}/HM`
                              : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Alerts & Scrap Pareto */}
              <div className="space-y-6">
                {/* Active Field Alerts */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <Activity className="w-4 h-4 text-amber-400" />
                      Peringatan Lapangan ({data.alerts.length})
                    </h2>
                  </div>

                  {data.alerts.length === 0 ? (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Semua ban terpasang dalam kondisi normal.
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                      {data.alerts.map((a, idx) => (
                        <div
                          key={`${a.tyreId}-${a.type}-${idx}`}
                          className={`p-3 rounded-xl border text-xs ${
                            a.severity === "CRITICAL"
                              ? "bg-red-950/50 border-red-500/40 text-red-200"
                              : "bg-amber-950/40 border-amber-500/40 text-amber-200"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>
                              {a.unitCode} • POS {a.position}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30">
                              {a.type === "LOW_RTD" ? "LOW RTD" : "PSI"}
                            </span>
                          </div>
                          <p className="text-[11px] opacity-80 mt-0.5">
                            SN: {a.serialNumber}
                          </p>
                          <p className="text-[11px] mt-1">{a.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scrap Pareto */}
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                    <Wrench className="w-4 h-4 text-red-400" />
                    Penyebab Scrap Terbanyak
                  </h2>
                  {data.scrapByDamage.length === 0 ? (
                    <p className="text-xs text-slate-400">Belum ada data scrap.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.scrapByDamage.map((d) => (
                        <div key={d.code} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-300 truncate pr-2">
                              <strong className="text-amber-400">{d.code}</strong>{" "}
                              {d.name}
                            </span>
                            <span className="font-bold text-white">{d.count}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-red-500 rounded-full"
                              style={{
                                width: `${Math.min(
                                  100,
                                  (d.count /
                                    Math.max(1, data.summary.statusCounts.SCRAP)) *
                                    100
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
