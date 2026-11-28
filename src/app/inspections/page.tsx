"use client";

import React, { useCallback, useEffect, useState } from "react";
import AppShell, { CurrentUser } from "@/components/AppShell";
import { formatNumber, getPressureStatus } from "@/lib/ttc";
import { ClipboardCheck, CheckCircle2, AlertTriangle } from "lucide-react";

interface UnitWithTyres {
  id: string;
  unitCode: string;
  model: string;
  currentHm: number;
  tyres: {
    id: string;
    serialNumber: string;
    brand: string;
    currentPosition: number | null;
    currentRtd: number;
    recommendedPsi: number;
  }[];
}

interface InspectionRow {
  id: string;
  inspectedAt: string;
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
  tyre: { serialNumber: string; brand: string };
  unit: { unitCode: string };
  inspector: { name: string };
}

export default function InspectionsPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [units, setUnits] = useState<UnitWithTyres[]>([]);
  const [inspections, setInspections] = useState<InspectionRow[]>([]);

  // Form state
  const [unitId, setUnitId] = useState("");
  const [tyreId, setTyreId] = useState("");
  const [unitHm, setUnitHm] = useState("");
  const [pressurePsi, setPressurePsi] = useState("100");
  const [rtdLeft, setRtdLeft] = useState("");
  const [rtdCenter, setRtdCenter] = useState("");
  const [rtdRight, setRtdRight] = useState("");
  const [condition, setCondition] = useState("OK");
  const [findings, setFindings] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const [uRes, iRes] = await Promise.all([
      fetch("/api/units"),
      fetch("/api/inspections"),
    ]);
    const uData = await uRes.json();
    const iData = await iRes.json();
    if (uData.units) {
      setUnits(uData.units);
      if (!unitId && uData.units.length > 0) {
        const first = uData.units[0];
        setUnitId(first.id);
        setUnitHm(String(first.currentHm));
        if (first.tyres.length > 0) {
          setTyreId(first.tyres[0].id);
          setPressurePsi(String(first.tyres[0].recommendedPsi));
          setRtdLeft(String(first.tyres[0].currentRtd));
          setRtdCenter(String(first.tyres[0].currentRtd));
          setRtdRight(String(first.tyres[0].currentRtd));
        }
      }
    }
    if (iData.inspections) setInspections(iData.inspections);
  }, [unitId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const canOperate = user?.role === "ADMIN" || user?.role === "TYREMAN";
  const currentUnit = units.find((u) => u.id === unitId);
  const currentTyre = currentUnit?.tyres.find((t) => t.id === tyreId);

  const livePsiStatus = currentTyre
    ? getPressureStatus(Number(pressurePsi) || 0, currentTyre.recommendedPsi)
    : "NORMAL";

  const liveRtdAvg =
    rtdLeft && rtdCenter && rtdRight
      ? Math.round(
          ((Number(rtdLeft) + Number(rtdCenter) + Number(rtdRight)) / 3) * 10
        ) / 10
      : null;

  function handleUnitChange(newUnitId: string) {
    setUnitId(newUnitId);
    const u = units.find((x) => x.id === newUnitId);
    if (u) {
      setUnitHm(String(u.currentHm));
      if (u.tyres.length > 0) {
        const first = u.tyres[0];
        setTyreId(first.id);
        setPressurePsi(String(first.recommendedPsi));
        setRtdLeft(String(first.currentRtd));
        setRtdCenter(String(first.currentRtd));
        setRtdRight(String(first.currentRtd));
      } else {
        setTyreId("");
      }
    }
  }

  function handleTyreChange(newTyreId: string) {
    setTyreId(newTyreId);
    const t = currentUnit?.tyres.find((x) => x.id === newTyreId);
    if (t) {
      setPressurePsi(String(t.recommendedPsi));
      setRtdLeft(String(t.currentRtd));
      setRtdCenter(String(t.currentRtd));
      setRtdRight(String(t.currentRtd));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    const res = await fetch("/api/inspections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        unitId,
        tyreId,
        unitHm: Number(unitHm),
        pressurePsi: Number(pressurePsi),
        rtdLeft: Number(rtdLeft),
        rtdCenter: Number(rtdCenter),
        rtdRight: Number(rtdRight),
        condition,
        findings,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Gagal menyimpan inspeksi." });
      return;
    }
    setMsg({
      type: "ok",
      text: `Inspeksi ${currentUnit?.unitCode} POS ${currentTyre?.currentPosition} (${currentTyre?.serialNumber}) berhasil dicatat!`,
    });
    setFindings("");
    loadData();
  }

  return (
    <AppShell onUserLoaded={setUser}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Inspeksi Rutin (Fleet Check)
          </h1>
          <p className="text-sm text-slate-400">
            Form cepat untuk Tyreman di lapangan: ukur tekanan angin (PSI), kedalaman alur (RTD L/C/R), dan temuan visual.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Mobile-friendly Form */}
          {canOperate && (
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 h-fit"
            >
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <ClipboardCheck className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold text-white">
                  Input Inspeksi Ban
                </h2>
              </div>

              {msg && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    msg.type === "ok"
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-red-500/15 border-red-500/40 text-red-300"
                  }`}
                >
                  {msg.type === "ok" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{msg.text}</span>
                </div>
              )}

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Unit</label>
                  <select
                    value={unitId}
                    onChange={(e) => handleUnitChange(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.unitCode} — {u.model} ({u.tyres.length} ban)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">
                    Posisi &amp; Serial Number Ban
                  </label>
                  <select
                    value={tyreId}
                    onChange={(e) => handleTyreChange(e.target.value)}
                    required
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="">-- Pilih Ban Terpasang --</option>
                    {currentUnit?.tyres.map((t) => (
                      <option key={t.id} value={t.id}>
                        POS {t.currentPosition} — {t.serialNumber} ({t.brand} • RTD {t.currentRtd}mm)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">HM Unit</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={unitHm}
                      onChange={(e) => setUnitHm(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Tekanan (PSI){" "}
                      {currentTyre && (
                        <span className="text-slate-500">
                          (Std {currentTyre.recommendedPsi})
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      step="1"
                      required
                      value={pressurePsi}
                      onChange={(e) => setPressurePsi(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>

                {currentTyre && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-400">Status Tekanan:</span>
                    <span
                      className={`font-bold ${
                        livePsiStatus === "NORMAL"
                          ? "text-emerald-400"
                          : livePsiStatus === "CRITICAL"
                          ? "text-red-400"
                          : "text-amber-400"
                      }`}
                    >
                      {livePsiStatus}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-slate-400 mb-1">
                    RTD (mm) — Kiri / Tengah / Kanan{" "}
                    {liveRtdAvg !== null && (
                      <span className="text-amber-400 font-bold">
                        (Rata-rata: {liveRtdAvg} mm)
                      </span>
                    )}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="Left"
                      value={rtdLeft}
                      onChange={(e) => setRtdLeft(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="Center"
                      value={rtdCenter}
                      onChange={(e) => setRtdCenter(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <input
                      type="number"
                      step="0.1"
                      required
                      placeholder="Right"
                      value={rtdRight}
                      onChange={(e) => setRtdRight(e.target.value)}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">
                    Kondisi Visual
                  </label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  >
                    <option value="OK">OK — Normal</option>
                    <option value="CUT">CUT — Luka Sayatan</option>
                    <option value="SEPARATION">SEPARATION — Separasi</option>
                    <option value="MISMATCH">MISMATCH — Dual Mismatch</option>
                    <option value="UNEVEN_WEAR">UNEVEN_WEAR — Aus Tidak Rata</option>
                    <option value="BULGE">BULGE — Benjol</option>
                    <option value="OTHER">OTHER — Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">
                    Catatan Temuan Lapangan
                  </label>
                  <textarea
                    rows={2}
                    value={findings}
                    onChange={(e) => setFindings(e.target.value)}
                    placeholder="Contoh: Valve bocor halus, segera tambah angin / jadwalkan repair"
                    className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !tyreId}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-sm"
              >
                {submitting ? "Menyimpan..." : "Simpan Hasil Inspeksi"}
              </button>
            </form>
          )}

          {/* Inspection History Table */}
          <div
            className={`${
              canOperate ? "lg:col-span-7" : "lg:col-span-12"
            } rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden`}
          >
            <div className="p-4 border-b border-slate-800">
              <h2 className="text-sm font-bold text-white">
                Riwayat Inspeksi Terbaru
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950/70 text-slate-400 border-b border-slate-800 text-[10px] uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5">Unit / Pos</th>
                    <th className="px-3 py-2.5">Ban</th>
                    <th className="px-3 py-2.5 text-right">PSI</th>
                    <th className="px-3 py-2.5 text-right">RTD Avg</th>
                    <th className="px-3 py-2.5">Kondisi &amp; Temuan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {inspections.map((i) => (
                    <tr key={i.id} className="hover:bg-slate-800/40">
                      <td className="px-3 py-2.5 text-slate-400 whitespace-nowrap">
                        {i.inspectedAt.slice(0, 10)}
                        <div className="text-[10px] text-slate-500">
                          HM {formatNumber(i.unitHm)}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-white whitespace-nowrap">
                        {i.unit.unitCode}
                        <div className="text-[10px] text-amber-400">
                          POS {i.position}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-200 whitespace-nowrap">
                        {i.tyre.serialNumber}
                        <div className="text-[10px] text-slate-400 font-sans">
                          {i.tyre.brand}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            i.pressureStatus === "NORMAL"
                              ? "text-emerald-400"
                              : i.pressureStatus === "CRITICAL"
                              ? "text-red-400"
                              : "text-amber-400"
                          }`}
                        >
                          {i.pressurePsi} PSI
                        </span>
                        <div className="text-[10px] text-slate-500">
                          {i.pressureStatus}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <span className="font-bold text-white">{i.rtdAvg} mm</span>
                        <div className="text-[10px] text-slate-500">
                          {i.rtdLeft}/{i.rtdCenter}/{i.rtdRight}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            i.condition === "OK"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-red-500/15 text-red-300"
                          }`}
                        >
                          {i.condition}
                        </span>
                        {i.findings && (
                          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                            {i.findings}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
