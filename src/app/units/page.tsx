"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import WheelDiagram, { DiagramTyre } from "@/components/WheelDiagram";
import TyreHistoryModal from "@/components/TyreHistoryModal";
import {
  formatIdr,
  formatNumber,
  UNIT_TYPE_PRESETS,
  UnitTypeKey,
} from "@/lib/ttc";
import {
  Truck,
  Plus,
  RefreshCw,
  ArrowDownToLine,
  ArrowUpFromLine,
  Gauge,
  History,
} from "lucide-react";

interface UnitListItem {
  id: string;
  unitCode: string;
  unitType: string;
  model: string;
  wheelCount: number;
  currentHm: number;
  status: string;
  site: string;
  tyres: DiagramTyre[];
}

interface UnitDetail extends UnitListItem {
  movements: {
    id: string;
    movementType: string;
    fromPosition: number | null;
    toPosition: number | null;
    unitHm: number;
    tyreHmDelta: number;
    rtd: number;
    reason: string | null;
    movementDate: string;
    tyre: { id: string; serialNumber: string; brand: string };
    performedBy: { name: string };
  }[];
}

interface AvailableTyre {
  id: string;
  serialNumber: string;
  brand: string;
  size: string;
  pattern: string;
  currentRtd: number;
  status: string;
}

export default function UnitsPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [units, setUnits] = useState<UnitListItem[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string>("");
  const [unitDetail, setUnitDetail] = useState<UnitDetail | null>(null);
  const [selectedPos, setSelectedPos] = useState<number | null>(null);
  const [selectedTyre, setSelectedTyre] = useState<DiagramTyre | null>(null);
  const [availableTyres, setAvailableTyres] = useState<AvailableTyre[]>([]);

  // Action forms
  const [actionMode, setActionMode] = useState<"INSTALL" | "REMOVE" | "ROTATE" | null>(null);
  const [formTyreId, setFormTyreId] = useState("");
  const [formToPos, setFormToPos] = useState("1");
  const [formUnitHm, setFormUnitHm] = useState("");
  const [formRtd, setFormRtd] = useState("");
  const [formNextStatus, setFormNextStatus] = useState("NEW");
  const [formReason, setFormReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Add Unit Modal
  const [showAddUnit, setShowAddUnit] = useState(false);
  const [newUnit, setNewUnit] = useState({
    unitCode: "",
    unitType: "RIGID_DT_6" as UnitTypeKey,
    model: "",
    currentHm: "0",
    site: "Pit Utara",
  });

  // Update HM
  const [hmInput, setHmInput] = useState("");
  const [historyTyreId, setHistoryTyreId] = useState<string | null>(null);

  const loadUnits = useCallback(async () => {
    const res = await fetch("/api/units");
    const data = await res.json();
    if (data.units) {
      setUnits(data.units);
      if (!selectedUnitId && data.units.length > 0) {
        setSelectedUnitId(data.units[0].id);
      }
    }
  }, [selectedUnitId]);

  const loadUnitDetail = useCallback(async (id: string) => {
    if (!id) return;
    const res = await fetch(`/api/units/${id}`);
    const data = await res.json();
    if (data.unit) {
      setUnitDetail(data.unit);
      setHmInput(String(data.unit.currentHm));
      setSelectedPos(null);
      setSelectedTyre(null);
      setActionMode(null);
    }
  }, []);

  const loadAvailableTyres = useCallback(async () => {
    const res = await fetch("/api/tyres");
    const data = await res.json();
    if (data.tyres) {
      setAvailableTyres(
        data.tyres.filter(
          (t: AvailableTyre) => t.status === "NEW" || t.status === "REPAIR"
        )
      );
    }
  }, []);

  useEffect(() => {
    loadUnits();
    loadAvailableTyres();
  }, [loadUnits, loadAvailableTyres]);

  useEffect(() => {
    if (selectedUnitId) {
      loadUnitDetail(selectedUnitId);
    }
  }, [selectedUnitId, loadUnitDetail]);

  const canOperate = user?.role === "ADMIN" || user?.role === "TYREMAN";
  const isAdmin = user?.role === "ADMIN";

  function handleSelectPosition(pos: number, tyre: DiagramTyre | null) {
    setSelectedPos(pos);
    setSelectedTyre(tyre);
    setActionMode(null);
    setFeedback(null);
    if (unitDetail) {
      setFormUnitHm(String(unitDetail.currentHm));
    }
    if (tyre) {
      setFormRtd(String(tyre.currentRtd));
    } else {
      setFormRtd("");
    }
  }

  async function handleUpdateHm(e: React.FormEvent) {
    e.preventDefault();
    if (!unitDetail) return;
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch(`/api/units/${unitDetail.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentHm: Number(hmInput) }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error || "Gagal update HM" });
      return;
    }
    setFeedback({ type: "ok", msg: `HM ${unitDetail.unitCode} berhasil diperbarui.` });
    loadUnits();
    loadUnitDetail(unitDetail.id);
  }

  async function handleMovementSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!unitDetail || !actionMode || selectedPos === null) return;
    setSubmitting(true);
    setFeedback(null);

    const payload: Record<string, unknown> = {
      movementType: actionMode,
      unitId: unitDetail.id,
      unitHm: Number(formUnitHm),
      rtd: Number(formRtd),
      reason: formReason || undefined,
    };

    if (actionMode === "INSTALL") {
      payload.tyreId = formTyreId;
      payload.toPosition = selectedPos;
    } else if (actionMode === "REMOVE" && selectedTyre) {
      payload.tyreId = selectedTyre.id;
      payload.nextStatus = formNextStatus;
    } else if (actionMode === "ROTATE" && selectedTyre) {
      payload.tyreId = selectedTyre.id;
      payload.toPosition = Number(formToPos);
    }

    const res = await fetch("/api/movements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error || "Transaksi movement gagal." });
      return;
    }

    setFeedback({ type: "ok", msg: `Transaksi ${actionMode} berhasil dicatat.` });
    setActionMode(null);
    setFormReason("");
    loadUnits();
    loadUnitDetail(unitDetail.id);
    loadAvailableTyres();
  }

  async function handleCreateUnit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/units", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newUnit,
        currentHm: Number(newUnit.currentHm) || 0,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      alert(data.error || "Gagal menambah unit.");
      return;
    }
    setShowAddUnit(false);
    setNewUnit({
      unitCode: "",
      unitType: "RIGID_DT_6",
      model: "",
      currentHm: "0",
      site: "Pit Utara",
    });
    await loadUnits();
    setSelectedUnitId(data.unit.id);
  }

  return (
    <AppShell onUserLoaded={setUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Unit &amp; Posisi Ban Interaktif
            </h1>
            <p className="text-sm text-slate-400">
              Pilih unit, klik posisi roda pada diagram untuk Pasang, Lepas, atau Rotasi ban.
            </p>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowAddUnit(true)}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              Tambah Unit
            </button>
          )}
        </div>

        {/* Unit Selector Strip */}
        <div className="flex gap-2.5 overflow-x-auto pb-2">
          {units.map((u) => {
            const active = u.id === selectedUnitId;
            return (
              <button
                key={u.id}
                onClick={() => setSelectedUnitId(u.id)}
                className={`shrink-0 px-4 py-3 rounded-xl border text-left transition-all ${
                  active
                    ? "bg-amber-500/15 border-amber-500 text-white"
                    : "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-amber-400" />
                  <span className="font-bold text-sm">{u.unitCode}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{u.model}</p>
                <div className="mt-1.5 flex items-center gap-2 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                    HM {formatNumber(u.currentHm)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    {u.tyres.length}/{u.wheelCount} Ban
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium ${
              feedback.type === "ok"
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-red-500/15 border-red-500/40 text-red-300"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {unitDetail && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Unit Info + Interactive Wheel Diagram */}
            <div className="lg:col-span-7 space-y-4">
              {/* Unit Header & Quick HM Update */}
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white">
                      {unitDetail.unitCode}
                    </h2>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                      {unitDetail.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {unitDetail.model} • Site: {unitDetail.site}
                  </p>
                </div>

                {canOperate && (
                  <form onSubmit={handleUpdateHm} className="flex items-center gap-2">
                    <div className="relative">
                      <Gauge className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="number"
                        step="0.1"
                        value={hmInput}
                        onChange={(e) => setHmInput(e.target.value)}
                        className="w-32 pl-8 pr-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                        placeholder="Current HM"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-400"
                    >
                      Update HM
                    </button>
                  </form>
                )}
              </div>

              <WheelDiagram
                unitType={unitDetail.unitType}
                tyres={unitDetail.tyres}
                selectedPos={selectedPos}
                onSelectPosition={handleSelectPosition}
              />
            </div>

            {/* Right: Selected Position Detail & Actions */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                {selectedPos === null ? (
                  <div className="py-12 text-center text-slate-400 text-sm">
                    Klik salah satu posisi roda di diagram sebelah kiri untuk melihat detail ban atau melakukan transaksi Pasang / Lepas / Rotasi.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <p className="text-xs text-amber-400 font-bold uppercase">
                          {unitDetail.unitCode} — POSISI {selectedPos}
                        </p>
                        {selectedTyre ? (
                          <button
                            type="button"
                            onClick={() => setHistoryTyreId(selectedTyre.id)}
                            title="Klik untuk melihat riwayat lengkap ban"
                            className="group mt-0.5 flex items-center gap-2 text-left"
                          >
                            <span className="text-base font-bold font-mono text-white group-hover:text-amber-400 underline decoration-amber-500/40 underline-offset-4 transition-colors">
                              {selectedTyre.serialNumber}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold group-hover:bg-amber-500/25 flex items-center gap-1">
                              <History className="w-3 h-3" />
                              Riwayat
                            </span>
                          </button>
                        ) : (
                          <h3 className="text-base font-bold text-white mt-0.5">
                            Posisi Kosong (Belum Terpasang Ban)
                          </h3>
                        )}
                      </div>
                    </div>

                    {selectedTyre ? (
                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="text-slate-400 block">Brand / Pattern</span>
                          <strong className="text-white">
                            {selectedTyre.brand} {selectedTyre.pattern}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="text-slate-400 block">Size</span>
                          <strong className="text-white">{selectedTyre.size}</strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="text-slate-400 block">RTD Saat Ini</span>
                          <strong className="text-emerald-400">
                            {selectedTyre.currentRtd} mm ({selectedTyre.metrics.remainingPct}%)
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="text-slate-400 block">Live HM Ban</span>
                          <strong className="text-amber-400">
                            {formatNumber(selectedTyre.metrics.liveHm)} HM
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="text-slate-400 block">Actual CPH</span>
                          <strong className="text-white">
                            {selectedTyre.metrics.actualCphIdr
                              ? `${formatIdr(selectedTyre.metrics.actualCphIdr)}/HM`
                              : "-"}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                          <span className="text-slate-400 block">Projected Life</span>
                          <strong className="text-sky-400">
                            {selectedTyre.metrics.projectedLifeHm
                              ? `${formatNumber(selectedTyre.metrics.projectedLifeHm)} HM`
                              : "-"}
                          </strong>
                        </div>
                      </div>
                    ) : null}

                    {/* Action Buttons */}
                    {canOperate && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {!selectedTyre && (
                          <button
                            onClick={() => {
                              setActionMode("INSTALL");
                              setFormTyreId(availableTyres[0]?.id || "");
                              setFormRtd(
                                availableTyres[0]
                                  ? String(availableTyres[0].currentRtd)
                                  : ""
                              );
                            }}
                            className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            Pasang Ban
                          </button>
                        )}
                        {selectedTyre && (
                          <>
                            <button
                              onClick={() => setActionMode("ROTATE")}
                              className="flex-1 py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              Rotasi
                            </button>
                            <button
                              onClick={() => setActionMode("REMOVE")}
                              className="flex-1 py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                            >
                              <ArrowUpFromLine className="w-3.5 h-3.5" />
                              Lepas Ban
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {/* Action Form */}
                    {actionMode && (
                      <form
                        onSubmit={handleMovementSubmit}
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                      >
                        <p className="text-xs font-bold text-amber-400 uppercase">
                          Form {actionMode} — POS {selectedPos}
                        </p>

                        {actionMode === "INSTALL" && (
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Pilih Ban dari Stok (NEW / REPAIR)
                            </label>
                            <select
                              value={formTyreId}
                              onChange={(e) => {
                                setFormTyreId(e.target.value);
                                const found = availableTyres.find(
                                  (t) => t.id === e.target.value
                                );
                                if (found) setFormRtd(String(found.currentRtd));
                              }}
                              required
                              className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            >
                              <option value="">-- Pilih Serial Number --</option>
                              {availableTyres.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.serialNumber} ({t.brand} {t.size} • RTD {t.currentRtd}mm • {t.status})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {actionMode === "ROTATE" && (
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Posisi Tujuan (otomatis swap jika terisi)
                            </label>
                            <select
                              value={formToPos}
                              onChange={(e) => setFormToPos(e.target.value)}
                              className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            >
                              {Array.from(
                                { length: unitDetail.wheelCount },
                                (_, i) => i + 1
                              )
                                .filter((p) => p !== selectedPos)
                                .map((p) => (
                                  <option key={p} value={p}>
                                    Posisi {p}
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}

                        {actionMode === "REMOVE" && (
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              Status Ban Setelah Dilepas
                            </label>
                            <select
                              value={formNextStatus}
                              onChange={(e) => setFormNextStatus(e.target.value)}
                              className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            >
                              <option value="NEW">Kembali ke Stok (Spare)</option>
                              <option value="REPAIR">Kirim ke Repair / Vulkanisir</option>
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              HM Unit Saat Ini
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              required
                              value={formUnitHm}
                              onChange={(e) => setFormUnitHm(e.target.value)}
                              className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-slate-400 mb-1">
                              RTD Ukur (mm)
                            </label>
                            <input
                              type="number"
                              step="0.1"
                              required
                              value={formRtd}
                              onChange={(e) => setFormRtd(e.target.value)}
                              className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Alasan / Catatan
                          </label>
                          <input
                            type="text"
                            value={formReason}
                            onChange={(e) => setFormReason(e.target.value)}
                            placeholder="Contoh: Rotasi rutin 1500 HM / Luka cut"
                            className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                          />
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={submitting}
                            className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                          >
                            {submitting ? "Menyimpan..." : "Simpan Transaksi"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionMode(null)}
                            className="px-3 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Movements for Unit */}
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                  <History className="w-4 h-4 text-amber-400" />
                  Riwayat Movement ({unitDetail.unitCode})
                </h3>
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {unitDetail.movements.length === 0 ? (
                    <p className="text-xs text-slate-500">Belum ada histori movement.</p>
                  ) : (
                    unitDetail.movements.map((mv) => (
                      <div
                        key={mv.id}
                        className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-amber-400">
                            {mv.movementType}{" "}
                            {mv.fromPosition ? `POS ${mv.fromPosition}` : ""}
                            {mv.fromPosition && mv.toPosition ? " → " : ""}
                            {mv.toPosition ? `POS ${mv.toPosition}` : ""}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {mv.movementDate.slice(0, 10)}
                          </span>
                        </div>
                        <p className="text-slate-200 font-medium mt-0.5">
                          SN:{" "}
                          <button
                            type="button"
                            onClick={() => setHistoryTyreId(mv.tyre.id)}
                            className="font-mono text-amber-400 hover:text-amber-300 underline decoration-amber-500/40 underline-offset-2"
                          >
                            {mv.tyre.serialNumber}
                          </button>{" "}
                          ({mv.tyre.brand})
                        </p>
                        <p className="text-[11px] text-slate-400">
                          HM Unit: {formatNumber(mv.unitHm)} • RTD: {mv.rtd}mm
                          {mv.tyreHmDelta > 0
                            ? ` • +${formatNumber(mv.tyreHmDelta)} HM ban`
                            : ""}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tyre Lifecycle History Modal */}
        <TyreHistoryModal
          tyreId={historyTyreId}
          onClose={() => setHistoryTyreId(null)}
        />

        {/* Add Unit Modal */}
        {showAddUnit && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateUnit}
              className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-white">Tambah Unit Baru</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Kode Unit</label>
                  <input
                    required
                    value={newUnit.unitCode}
                    onChange={(e) =>
                      setNewUnit({ ...newUnit, unitCode: e.target.value })
                    }
                    placeholder="Contoh: HD-785-03"
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">
                    Tipe &amp; Konfigurasi Roda
                  </label>
                  <select
                    value={newUnit.unitType}
                    onChange={(e) =>
                      setNewUnit({
                        ...newUnit,
                        unitType: e.target.value as UnitTypeKey,
                      })
                    }
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {Object.values(UNIT_TYPE_PRESETS).map((p) => (
                      <option key={p.key} value={p.key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Model Unit</label>
                  <input
                    required
                    value={newUnit.model}
                    onChange={(e) =>
                      setNewUnit({ ...newUnit, model: e.target.value })
                    }
                    placeholder="Contoh: Komatsu HD785-7"
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">HM Awal</label>
                    <input
                      type="number"
                      value={newUnit.currentHm}
                      onChange={(e) =>
                        setNewUnit({ ...newUnit, currentHm: e.target.value })
                      }
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Area / Pit</label>
                    <input
                      value={newUnit.site}
                      onChange={(e) =>
                        setNewUnit({ ...newUnit, site: e.target.value })
                      }
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUnit(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                >
                  Simpan Unit
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppShell>
  );
}
