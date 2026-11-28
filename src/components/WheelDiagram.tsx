"use client";

import React from "react";
import { UNIT_TYPE_PRESETS, UnitTypeKey } from "@/lib/ttc";

export interface DiagramTyre {
  id: string;
  serialNumber: string;
  brand: string;
  size: string;
  pattern: string;
  currentRtd: number;
  otd: number;
  minRtd: number;
  recommendedPsi: number;
  currentPosition: number | null;
  latestInspection?: {
    pressurePsi: number;
    pressureStatus: string;
    condition: string;
  } | null;
  metrics: {
    liveHm: number;
    remainingPct: number;
    rtdStatus: "GOOD" | "WARNING" | "CRITICAL";
    actualCphIdr: number | null;
    projectedLifeHm: number | null;
  };
}

interface WheelDiagramProps {
  unitType: string;
  tyres: DiagramTyre[];
  selectedPos: number | null;
  onSelectPosition: (pos: number, tyre: DiagramTyre | null) => void;
}

export default function WheelDiagram({
  unitType,
  tyres,
  selectedPos,
  onSelectPosition,
}: WheelDiagramProps) {
  const preset =
    UNIT_TYPE_PRESETS[unitType as UnitTypeKey] || UNIT_TYPE_PRESETS.RIGID_DT_6;

  const tyreByPos = new Map<number, DiagramTyre>();
  for (const t of tyres) {
    if (t.currentPosition !== null) {
      tyreByPos.set(t.currentPosition, t);
    }
  }

  function renderWheelSlot(pos: number) {
    const tyre = tyreByPos.get(pos) || null;
    const isSelected = selectedPos === pos;

    let colorClasses =
      "bg-slate-900/70 border-dashed border-slate-600 text-slate-400 hover:border-amber-400";

    if (tyre) {
      const hasPsiIssue =
        tyre.latestInspection &&
        tyre.latestInspection.pressureStatus !== "NORMAL";
      if (
        tyre.metrics.rtdStatus === "CRITICAL" ||
        tyre.latestInspection?.pressureStatus === "CRITICAL"
      ) {
        colorClasses =
          "bg-red-950/70 border-red-500 text-red-100 hover:bg-red-900/70";
      } else if (tyre.metrics.rtdStatus === "WARNING" || hasPsiIssue) {
        colorClasses =
          "bg-amber-950/70 border-amber-500 text-amber-100 hover:bg-amber-900/70";
      } else {
        colorClasses =
          "bg-emerald-950/60 border-emerald-500/80 text-emerald-100 hover:bg-emerald-900/60";
      }
    }

    return (
      <button
        key={pos}
        type="button"
        onClick={() => onSelectPosition(pos, tyre)}
        className={`relative w-24 sm:w-28 min-h-[86px] rounded-xl border-2 p-2 flex flex-col items-center justify-center transition-all text-center ${colorClasses} ${
          isSelected ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-950 scale-[1.03]" : ""
        }`}
      >
        <span className="absolute -top-2.5 left-2 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] font-bold text-slate-300">
          POS {pos}
        </span>

        {tyre ? (
          <>
            <span className="text-[11px] font-bold tracking-tight truncate w-full mt-1">
              {tyre.serialNumber}
            </span>
            <span className="text-[10px] opacity-80 truncate w-full">
              {tyre.brand}
            </span>
            <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-black/35">
                {tyre.currentRtd}mm
              </span>
              {tyre.latestInspection && (
                <span className="px-1.5 py-0.5 rounded bg-black/35">
                  {tyre.latestInspection.pressurePsi} PSI
                </span>
              )}
            </div>
          </>
        ) : (
          <span className="text-xs font-medium mt-1">Kosong</span>
        )}
      </button>
    );
  }

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
            Diagram Posisi Ban (Klik Posisi)
          </p>
          <p className="text-sm font-semibold text-slate-200">{preset.label}</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-semibold">
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            Good
          </span>
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
            Warning
          </span>
          <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40">
            Critical
          </span>
        </div>
      </div>

      {/* Top-down chassis */}
      <div className="relative flex flex-col items-center gap-6 py-4">
        <div className="px-4 py-1 rounded-full bg-slate-800 border border-slate-700 text-[10px] font-bold tracking-widest text-amber-400 uppercase">
          ▲ DEPAN (CABIN) ▲
        </div>

        {/* Vertical spine */}
        <div className="w-full space-y-6 relative">
          {preset.axles.map((axle, idx) => (
            <div key={idx} className="flex flex-col items-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">
                {axle.name}
              </span>
              <div className="flex items-center justify-center gap-2 sm:gap-4 w-full">
                {/* Left side */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {axle.left.map((pos) => renderWheelSlot(pos))}
                </div>

                {/* Axle bar */}
                <div className="h-2.5 flex-1 max-w-[90px] min-w-[24px] bg-slate-700 rounded-full border border-slate-600" />

                {/* Right side */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                  {axle.right.map((pos) => renderWheelSlot(pos))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-1 rounded-full bg-slate-800/70 border border-slate-700/70 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
          BELAKANG (VESSEL / DUMP)
        </div>
      </div>
    </div>
  );
}
