"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { formatIdr, formatNumber } from "@/lib/ttc";
import {
  Plus,
  Search,
  Upload,
  Download,
  FileSpreadsheet,
  X,
  History,
  Truck,
  ClipboardCheck,
  AlertTriangle,
} from "lucide-react";

interface TyreDetail extends TyreRow {
  notes: string | null;
  purchaseDate: string;
  movements: {
    id: string;
    movementType: string;
    fromPosition: number | null;
    toPosition: number | null;
    unitHm: number;
    tyreHmDelta: number;
    rtd: number;
    reason: string | null;
    notes: string | null;
    movementDate: string;
    unit: { id: string; unitCode: string; model: string };
    performedBy: { name: string };
  }[];
  inspections: {
    id: string;
    position: number;
    unitHm: number;
    pressurePsi: number;
    recommendedPsi: number;
    pressureStatus: string;
    rtdLeft: number;
    rtdCenter: number;
    rtdRight: number;
    rtdAvg: number;
    rtdStatus: string;
    condition: string;
    findings: string | null;
    inspectedAt: string;
    unit: { unitCode: string };
    inspector: { name: string };
  }[];
  scrapRecord: {
    scrapDate: string;
    finalRtd: number;
    finalHm: number;
    finalCphIdr: number;
    isPremature: boolean;
    rootCause: string;
    photoUrl: string | null;
    position: number | null;
    damageCode: { code: string; name: string };
    unit: { unitCode: string } | null;
    recordedBy: { name: string };
  } | null;
}

interface TyreRow {
  id: string;
  serialNumber: string;
  brand: string;
  size: string;
  pattern: string;
  compound: string;
  otd: number;
  minRtd: number;
  currentRtd: number;
  recommendedPsi: number;
  purchasePriceIdr: number;
  status: string;
  currentPosition: number | null;
  currentUnit: { id: string; unitCode: string; model: string; currentHm: number } | null;
  metrics: {
    liveHm: number;
    remainingPct: number;
    rtdStatus: "GOOD" | "WARNING" | "CRITICAL";
    actualCphIdr: number | null;
    projectedLifeHm: number | null;
    projectedCphIdr: number | null;
  };
}

export default function TyresPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [tyres, setTyres] = useState<TyreRow[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Add Tyre modal
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    serialNumber: "",
    brand: "Bridgestone",
    size: "27.00R49",
    pattern: "VRLS",
    compound: "E4",
    otd: "92",
    minRtd: "10",
    recommendedPsi: "100",
    purchasePriceIdr: "250000000",
  });
  const [importMsg, setImportMsg] = useState("");

  // Tyre History Modal
  const [historyTyre, setHistoryTyre] = useState<TyreDetail | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyTab, setHistoryTab] = useState<"MOVEMENTS" | "INSPECTIONS" | "SCRAP">("MOVEMENTS");

  async function openTyreHistory(id: string) {
    setHistoryLoading(true);
    setHistoryTab("MOVEMENTS");
    setHistoryTyre(null);
    try {
      const res = await fetch(`/api/tyres/${id}`);
      const data = await res.json();
      if (data.tyre) {
        setHistoryTyre(data.tyre);
      }
    } finally {
      setHistoryLoading(false);
    }
  }

  const loadTyres = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    const res = await fetch(`/api/tyres?${params.toString()}`);
    const data = await res.json();
    if (data.tyres) setTyres(data.tyres);
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => {
    loadTyres();
  }, [loadTyres]);

  const isAdmin = user?.role === "ADMIN";

  async function handleAddTyre(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tyres", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        otd: Number(form.otd),
        minRtd: Number(form.minRtd),
        currentRtd: Number(form.otd),
        recommendedPsi: Number(form.recommendedPsi),
        purchasePriceIdr: Number(form.purchasePriceIdr),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal menambah ban");
      return;
    }
    setShowAdd(false);
    setForm({ ...form, serialNumber: "" });
    loadTyres();
  }

  async function handleExcelImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg("Mengimpor file Excel...");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/excel/import", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setImportMsg(`Error: ${data.error || "Gagal import"}`);
    } else {
      setImportMsg(data.message);
      loadTyres();
    }
    e.target.value = "";
  }

  function statusBadge(status: string) {
    const map: Record<string, string> = {
      INSTALLED: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
      NEW: "bg-sky-500/20 text-sky-300 border-sky-500/30",
      REPAIR: "bg-amber-500/20 text-amber-300 border-amber-500/30",
      SCRAP: "bg-red-500/20 text-red-300 border-red-500/30",
    };
    return map[status] || "bg-slate-800 text-slate-300";
  }

  return (
    <AppShell onUserLoaded={setUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Master Ban (Serial Number)
            </h1>
            <p className="text-sm text-slate-400">
              Tracking stok, umur HM aktual, proyeksi umur, CPH (IDR/HM), dan import/export Excel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/excel/export?type=template"
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              Template Excel
            </a>
            {isAdmin && (
              <label className="cursor-pointer px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                Import Excel
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleExcelImport}
                  className="hidden"
                />
              </label>
            )}
            <a
              href="/api/excel/export?type=report"
              className="px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-xs font-semibold text-emerald-300 flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Report
            </a>
            {isAdmin && (
              <button
                onClick={() => setShowAdd(true)}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Tambah Ban
              </button>
            )}
          </div>
        </div>

        {importMsg && (
          <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs text-emerald-300 flex items-center justify-between">
            <span>{importMsg}</span>
            <button onClick={() => setImportMsg("")}>
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Serial Number, Brand, Pattern, Size..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto">
            {["ALL", "INSTALLED", "NEW", "REPAIR", "SCRAP"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  statusFilter === st
                    ? "bg-amber-500/15 border-amber-500 text-amber-400"
                    : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Serial Number</th>
                  <th className="px-4 py-3">Brand / Pattern / Size</th>
                  <th className="px-4 py-3">Status / Lokasi</th>
                  <th className="px-4 py-3 text-right">RTD (mm)</th>
                  <th className="px-4 py-3 text-right">Live HM</th>
                  <th className="px-4 py-3 text-right">Proj. Life</th>
                  <th className="px-4 py-3 text-right">Harga Beli</th>
                  <th className="px-4 py-3 text-right">Actual CPH</th>
                  <th className="px-4 py-3 text-right">Proj. CPH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      Memuat data ban...
                    </td>
                  </tr>
                ) : tyres.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      Tidak ada ban ditemukan.
                    </td>
                  </tr>
                ) : (
                  tyres.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => openTyreHistory(t.id)}
                      className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-bold text-amber-400 font-mono">
                        <div className="flex items-center gap-1.5">
                          <History className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="underline decoration-amber-500/40 underline-offset-2">
                            {t.serialNumber}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-200">
                          {t.brand} {t.pattern}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {t.size} • {t.compound}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${statusBadge(
                            t.status
                          )}`}
                        >
                          {t.status}
                        </span>
                        {t.currentUnit && (
                          <div className="text-[11px] text-slate-300 mt-1">
                            {t.currentUnit.unitCode} • POS {t.currentPosition}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="font-bold text-slate-100">
                          {t.currentRtd} / {t.otd}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            t.metrics.rtdStatus === "CRITICAL"
                              ? "text-red-400"
                              : t.metrics.rtdStatus === "WARNING"
                              ? "text-amber-400"
                              : "text-emerald-400"
                          }`}
                        >
                          Sisa {t.metrics.remainingPct}%
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-white">
                        {formatNumber(t.metrics.liveHm)} HM
                      </td>
                      <td className="px-4 py-3 text-right text-sky-400 font-medium">
                        {t.metrics.projectedLifeHm
                          ? `${formatNumber(t.metrics.projectedLifeHm)} HM`
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-300">
                        {formatIdr(t.purchasePriceIdr)}
                      </td>
                      <td className="px-4 py-3 text-right text-amber-400 font-semibold">
                        {t.metrics.actualCphIdr
                          ? `${formatIdr(t.metrics.actualCphIdr)}/HM`
                          : "-"}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-400 font-semibold">
                        {t.metrics.projectedCphIdr
                          ? `${formatIdr(t.metrics.projectedCphIdr)}/HM`
                          : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tyre Lifecycle History Modal */}
        {(historyLoading || historyTyre) && (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => {
              setHistoryTyre(null);
              setHistoryLoading(false);
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
            >
              {historyLoading || !historyTyre ? (
                <div className="p-10 text-center text-slate-400 text-sm">
                  Memuat riwayat ban...
                </div>
              ) : (
                <>
                  {/* Modal Header */}
                  <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-white font-mono">
                          {historyTyre.serialNumber}
                        </h2>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold ${statusBadge(
                            historyTyre.status
                          )}`}
                        >
                          {historyTyre.status}
                        </span>
                        {historyTyre.currentUnit && (
                          <span className="text-xs text-emerald-400 font-semibold">
                            Terpasang di {historyTyre.currentUnit.unitCode} • POS{" "}
                            {historyTyre.currentPosition}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {historyTyre.brand} {historyTyre.pattern} •{" "}
                        {historyTyre.size} ({historyTyre.compound}) • Beli:{" "}
                        {historyTyre.purchaseDate.slice(0, 10)} •{" "}
                        {formatIdr(historyTyre.purchasePriceIdr)}
                      </p>
                    </div>
                    <button
                      onClick={() => setHistoryTyre(null)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Metrics Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 px-5 py-3 bg-slate-950/60 border-b border-slate-800 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Live HM</span>
                      <strong className="text-white">
                        {formatNumber(historyTyre.metrics.liveHm)} HM
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Projected Life</span>
                      <strong className="text-sky-400">
                        {historyTyre.metrics.projectedLifeHm
                          ? `${formatNumber(historyTyre.metrics.projectedLifeHm)} HM`
                          : "-"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">RTD Saat Ini</span>
                      <strong className="text-emerald-400">
                        {historyTyre.currentRtd}/{historyTyre.otd} mm (
                        {historyTyre.metrics.remainingPct}%)
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Actual / Proj. CPH</span>
                      <strong className="text-amber-400">
                        {historyTyre.metrics.actualCphIdr
                          ? `${formatIdr(historyTyre.metrics.actualCphIdr)}`
                          : "-"}{" "}
                        /{" "}
                        {historyTyre.metrics.projectedCphIdr
                          ? `${formatIdr(historyTyre.metrics.projectedCphIdr)}`
                          : "-"}
                      </strong>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="px-5 pt-3 border-b border-slate-800 flex gap-2 text-xs">
                    <button
                      onClick={() => setHistoryTab("MOVEMENTS")}
                      className={`pb-2.5 px-2 font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                        historyTab === "MOVEMENTS"
                          ? "border-amber-500 text-amber-400"
                          : "border-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" />
                      Riwayat Pasang / Lepas ({historyTyre.movements.length})
                    </button>
                    <button
                      onClick={() => setHistoryTab("INSPECTIONS")}
                      className={`pb-2.5 px-2 font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                        historyTab === "INSPECTIONS"
                          ? "border-amber-500 text-amber-400"
                          : "border-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      Inspeksi ({historyTyre.inspections.length})
                    </button>
                    {historyTyre.scrapRecord && (
                      <button
                        onClick={() => setHistoryTab("SCRAP")}
                        className={`pb-2.5 px-2 font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                          historyTab === "SCRAP"
                            ? "border-red-500 text-red-400"
                            : "border-transparent text-slate-400 hover:text-white"
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Detail Scrap
                      </button>
                    )}
                  </div>

                  {/* Tab Content */}
                  <div className="p-5 overflow-y-auto flex-1 space-y-3">
                    {historyTab === "MOVEMENTS" && (
                      historyTyre.movements.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-8">
                          Ban ini belum memiliki riwayat pemasangan atau pelepasan di unit.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {historyTyre.movements.map((mv) => (
                            <div
                              key={mv.id}
                              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                      mv.movementType === "INSTALL"
                                        ? "bg-emerald-500/20 text-emerald-300"
                                        : mv.movementType === "REMOVE"
                                        ? "bg-amber-500/20 text-amber-300"
                                        : "bg-sky-500/20 text-sky-300"
                                    }`}
                                  >
                                    {mv.movementType}
                                  </span>
                                  <span className="font-bold text-white">
                                    {mv.unit.unitCode}
                                  </span>
                                  <span className="text-slate-400">
                                    ({mv.unit.model})
                                  </span>
                                  <span className="text-amber-400 font-semibold">
                                    {mv.fromPosition ? `POS ${mv.fromPosition}` : ""}
                                    {mv.fromPosition && mv.toPosition ? " → " : ""}
                                    {mv.toPosition ? `POS ${mv.toPosition}` : ""}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-400">
                                  {mv.movementDate.slice(0, 10)}
                                </span>
                              </div>

                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-300">
                                <span>
                                  HM Unit:{" "}
                                  <strong className="text-white">
                                    {formatNumber(mv.unitHm)}
                                  </strong>
                                </span>
                                {mv.tyreHmDelta > 0 && (
                                  <span className="text-emerald-400 font-semibold">
                                    +{formatNumber(mv.tyreHmDelta)} HM ban ditempuh
                                  </span>
                                )}
                                <span>
                                  RTD: <strong className="text-white">{mv.rtd} mm</strong>
                                </span>
                                <span className="text-slate-400">
                                  Oleh: {mv.performedBy.name}
                                </span>
                              </div>

                              {(mv.reason || mv.notes) && (
                                <p className="text-[11px] text-slate-400">
                                  {mv.reason}
                                  {mv.reason && mv.notes ? " — " : ""}
                                  {mv.notes}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )
                    )}

                    {historyTab === "INSPECTIONS" && (
                      historyTyre.inspections.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-8">
                          Belum ada riwayat inspeksi untuk ban ini.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {historyTyre.inspections.map((ins) => (
                            <div
                              key={ins.id}
                              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-white">
                                  {ins.unit.unitCode} • POS {ins.position}{" "}
                                  <span className="text-slate-400 font-normal">
                                    (HM {formatNumber(ins.unitHm)})
                                  </span>
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {ins.inspectedAt.slice(0, 10)}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                                <span>
                                  PSI:{" "}
                                  <strong
                                    className={
                                      ins.pressureStatus === "NORMAL"
                                        ? "text-emerald-400"
                                        : "text-amber-400"
                                    }
                                  >
                                    {ins.pressurePsi} PSI ({ins.pressureStatus})
                                  </strong>
                                </span>
                                <span>
                                  RTD Avg:{" "}
                                  <strong className="text-white">
                                    {ins.rtdAvg} mm
                                  </strong>{" "}
                                  ({ins.rtdLeft}/{ins.rtdCenter}/{ins.rtdRight})
                                </span>
                                <span>
                                  Kondisi:{" "}
                                  <strong className="text-amber-400">
                                    {ins.condition}
                                  </strong>
                                </span>
                                <span className="text-slate-400">
                                  Inspector: {ins.inspector.name}
                                </span>
                              </div>
                              {ins.findings && (
                                <p className="text-[11px] text-slate-400">
                                  Temuan: {ins.findings}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )
                    )}

                    {historyTab === "SCRAP" && historyTyre.scrapRecord && (
                      <div className="p-4 rounded-xl bg-slate-950 border border-red-500/30 text-xs space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-red-400">
                            {historyTyre.scrapRecord.damageCode.code} —{" "}
                            {historyTyre.scrapRecord.damageCode.name}
                          </span>
                          <span className="text-slate-400">
                            {historyTyre.scrapRecord.scrapDate.slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-slate-300">
                          {historyTyre.scrapRecord.rootCause}
                        </p>
                        <div className="flex flex-wrap gap-4 text-[11px]">
                          <span>
                            Final HM:{" "}
                            <strong className="text-white">
                              {formatNumber(historyTyre.scrapRecord.finalHm)} HM
                            </strong>
                          </span>
                          <span>
                            Final RTD:{" "}
                            <strong className="text-white">
                              {historyTyre.scrapRecord.finalRtd} mm
                            </strong>
                          </span>
                          <span>
                            Final CPH:{" "}
                            <strong className="text-amber-400">
                              {formatIdr(historyTyre.scrapRecord.finalCphIdr)}/HM
                            </strong>
                          </span>
                          {historyTyre.scrapRecord.unit && (
                            <span>
                              Unit Terakhir:{" "}
                              <strong className="text-white">
                                {historyTyre.scrapRecord.unit.unitCode} POS{" "}
                                {historyTyre.scrapRecord.position}
                              </strong>
                            </span>
                          )}
                        </div>
                        {historyTyre.scrapRecord.photoUrl && (
                          <img
                            src={historyTyre.scrapRecord.photoUrl}
                            alt="Foto Scrap"
                            className="max-h-60 rounded-lg border border-slate-700 object-cover"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Add Tyre Modal */}
        {showAdd && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleAddTyre}
              className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-white">Tambah Ban Baru</h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="col-span-2">
                  <label className="block text-slate-400 mb-1">Serial Number</label>
                  <input
                    required
                    value={form.serialNumber}
                    onChange={(e) =>
                      setForm({ ...form, serialNumber: e.target.value })
                    }
                    placeholder="Contoh: BS-2601-550"
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Brand</label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Size</label>
                  <input
                    required
                    value={form.size}
                    onChange={(e) => setForm({ ...form, size: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Pattern</label>
                  <input
                    required
                    value={form.pattern}
                    onChange={(e) =>
                      setForm({ ...form, pattern: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Compound</label>
                  <input
                    value={form.compound}
                    onChange={(e) =>
                      setForm({ ...form, compound: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">OTD (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={form.otd}
                    onChange={(e) => setForm({ ...form, otd: e.target.value })}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Min RTD (mm)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={form.minRtd}
                    onChange={(e) =>
                      setForm({ ...form, minRtd: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">
                    Tekanan Standar (PSI)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.recommendedPsi}
                    onChange={(e) =>
                      setForm({ ...form, recommendedPsi: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">
                    Harga Beli (IDR)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.purchasePriceIdr}
                    onChange={(e) =>
                      setForm({ ...form, purchasePriceIdr: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                >
                  Simpan Ban
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
