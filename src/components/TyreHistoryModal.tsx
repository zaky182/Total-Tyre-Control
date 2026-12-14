"use client";

import React, { useEffect, useState } from "react";
import { formatIdr, formatNumber } from "@/lib/ttc";
import { X, Truck, ClipboardCheck, AlertTriangle, Printer } from "lucide-react";

interface TyreDetail {
  id: string;
  serialNumber: string;
  brand: string;
  size: string;
  pattern: string;
  compound: string;
  otd: number;
  minRtd: number;
  currentRtd: number;
  purchasePriceIdr: number;
  purchaseDate: string;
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
    id: string;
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

interface TyreHistoryModalProps {
  tyreId: string | null;
  onClose: () => void;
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

export default function TyreHistoryModal({
  tyreId,
  onClose,
}: TyreHistoryModalProps) {
  const [tyre, setTyre] = useState<TyreDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"MOVEMENTS" | "INSPECTIONS" | "SCRAP">("MOVEMENTS");

  useEffect(() => {
    if (!tyreId) {
      setTyre(null);
      return;
    }
    let active = true;
    setLoading(true);
    setTab("MOVEMENTS");
    setTyre(null);
    fetch(`/api/tyres/${tyreId}`)
      .then((r) => r.json())
      .then((data) => {
        if (active && data.tyre) setTyre(data.tyre);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tyreId]);

  if (!tyreId) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl"
      >
        {loading || !tyre ? (
          <div className="p-10 text-center text-slate-400 text-sm">
            Memuat riwayat ban...
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-white font-mono">
                    {tyre.serialNumber}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${statusBadge(
                      tyre.status
                    )}`}
                  >
                    {tyre.status}
                  </span>
                  {tyre.currentUnit && (
                    <span className="text-xs text-emerald-400 font-semibold">
                      Terpasang di {tyre.currentUnit.unitCode} • POS{" "}
                      {tyre.currentPosition}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {tyre.brand} {tyre.pattern} • {tyre.size} ({tyre.compound}) •
                  Beli: {tyre.purchaseDate.slice(0, 10)} •{" "}
                  {formatIdr(tyre.purchasePriceIdr)}
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 px-5 py-3 bg-slate-950/60 border-b border-slate-800 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">Live HM</span>
                <strong className="text-white">
                  {formatNumber(tyre.metrics.liveHm)} HM
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">
                  Projected Life
                </span>
                <strong className="text-sky-400">
                  {tyre.metrics.projectedLifeHm
                    ? `${formatNumber(tyre.metrics.projectedLifeHm)} HM`
                    : "-"}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">
                  RTD Saat Ini
                </span>
                <strong className="text-emerald-400">
                  {tyre.currentRtd}/{tyre.otd} mm ({tyre.metrics.remainingPct}%)
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">
                  Actual / Proj. CPH
                </span>
                <strong className="text-amber-400">
                  {tyre.metrics.actualCphIdr
                    ? formatIdr(tyre.metrics.actualCphIdr)
                    : "-"}{" "}
                  /{" "}
                  {tyre.metrics.projectedCphIdr
                    ? formatIdr(tyre.metrics.projectedCphIdr)
                    : "-"}
                </strong>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-3 border-b border-slate-800 flex gap-2 text-xs">
              <button
                onClick={() => setTab("MOVEMENTS")}
                className={`pb-2.5 px-2 font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                  tab === "MOVEMENTS"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                Riwayat Pasang / Lepas ({tyre.movements.length})
              </button>
              <button
                onClick={() => setTab("INSPECTIONS")}
                className={`pb-2.5 px-2 font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                  tab === "INSPECTIONS"
                    ? "border-amber-500 text-amber-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Inspeksi ({tyre.inspections.length})
              </button>
              {tyre.scrapRecord && (
                <button
                  onClick={() => setTab("SCRAP")}
                  className={`pb-2.5 px-2 font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                    tab === "SCRAP"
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
              {tab === "MOVEMENTS" &&
                (tyre.movements.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    Ban ini belum memiliki riwayat pemasangan atau pelepasan di unit.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {tyre.movements.map((mv) => (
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
                ))}

              {tab === "INSPECTIONS" &&
                (tyre.inspections.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    Belum ada riwayat inspeksi untuk ban ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {tyre.inspections.map((ins) => (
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
                ))}

              {tab === "SCRAP" && tyre.scrapRecord && (
                <div className="p-4 rounded-xl bg-slate-950 border border-red-500/30 text-xs space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-red-400">
                      {tyre.scrapRecord.damageCode.code} —{" "}
                      {tyre.scrapRecord.damageCode.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">
                        {tyre.scrapRecord.scrapDate.slice(0, 10)}
                      </span>
                      <a
                        href={`/scrap/${tyre.scrapRecord.id}/print`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" />
                        Cetak Berita Acara
                      </a>
                    </div>
                  </div>
                  <p className="text-slate-300">{tyre.scrapRecord.rootCause}</p>
                  <div className="flex flex-wrap gap-4 text-[11px]">
                    <span>
                      Final HM:{" "}
                      <strong className="text-white">
                        {formatNumber(tyre.scrapRecord.finalHm)} HM
                      </strong>
                    </span>
                    <span>
                      Final RTD:{" "}
                      <strong className="text-white">
                        {tyre.scrapRecord.finalRtd} mm
                      </strong>
                    </span>
                    <span>
                      Final CPH:{" "}
                      <strong className="text-amber-400">
                        {formatIdr(tyre.scrapRecord.finalCphIdr)}/HM
                      </strong>
                    </span>
                    {tyre.scrapRecord.unit && (
                      <span>
                        Unit Terakhir:{" "}
                        <strong className="text-white">
                          {tyre.scrapRecord.unit.unitCode} POS{" "}
                          {tyre.scrapRecord.position}
                        </strong>
                      </span>
                    )}
                  </div>
                  {tyre.scrapRecord.photoUrl && (
                    <img
                      src={tyre.scrapRecord.photoUrl}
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
  );
}
