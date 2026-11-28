export type UnitTypeKey =
  | "RIGID_DT_6"
  | "DT_10"
  | "DT_12"
  | "ADT_6"
  | "LOADER_4"
  | "GRADER_6";

export interface UnitTypePreset {
  key: UnitTypeKey;
  label: string;
  wheelCount: number;
  axles: {
    name: string;
    left: number[];
    right: number[];
  }[];
}

export const UNIT_TYPE_PRESETS: Record<UnitTypeKey, UnitTypePreset> = {
  RIGID_DT_6: {
    key: "RIGID_DT_6",
    label: "Rigid Dump Truck / HD (6 Roda)",
    wheelCount: 6,
    axles: [
      { name: "Front Axle", left: [1], right: [2] },
      { name: "Rear Dual Axle", left: [3, 4], right: [5, 6] },
    ],
  },
  DT_10: {
    key: "DT_10",
    label: "Dump Truck 10 Roda",
    wheelCount: 10,
    axles: [
      { name: "Front Axle", left: [1], right: [2] },
      { name: "Mid Dual Axle", left: [3, 4], right: [5, 6] },
      { name: "Rear Dual Axle", left: [7, 8], right: [9, 10] },
    ],
  },
  DT_12: {
    key: "DT_12",
    label: "Dump Truck 12 Roda",
    wheelCount: 12,
    axles: [
      { name: "Front Axle 1", left: [1], right: [2] },
      { name: "Front Axle 2", left: [3], right: [4] },
      { name: "Rear Dual Axle 1", left: [5, 6], right: [7, 8] },
      { name: "Rear Dual Axle 2", left: [9, 10], right: [11, 12] },
    ],
  },
  ADT_6: {
    key: "ADT_6",
    label: "Articulated Dump Truck / ADT (6 Roda)",
    wheelCount: 6,
    axles: [
      { name: "Front Axle", left: [1], right: [2] },
      { name: "Mid Axle", left: [3], right: [4] },
      { name: "Rear Axle", left: [5], right: [6] },
    ],
  },
  LOADER_4: {
    key: "LOADER_4",
    label: "Wheel Loader / Dozer (4 Roda)",
    wheelCount: 4,
    axles: [
      { name: "Front Axle", left: [1], right: [2] },
      { name: "Rear Axle", left: [3], right: [4] },
    ],
  },
  GRADER_6: {
    key: "GRADER_6",
    label: "Motor Grader (6 Roda)",
    wheelCount: 6,
    axles: [
      { name: "Front Axle", left: [1], right: [2] },
      { name: "Tandem Front", left: [3], right: [4] },
      { name: "Tandem Rear", left: [5], right: [6] },
    ],
  },
};

export interface TyreMetricInput {
  status: string;
  otd: number;
  minRtd: number;
  currentRtd: number;
  purchasePriceIdr: number;
  accumulatedHm: number;
  installedUnitHm: number | null;
  currentUnit?: { currentHm: number } | null;
}

export interface TyreMetrics {
  liveHm: number;
  usableTreadMm: number;
  wornTreadMm: number;
  remainingTreadMm: number;
  remainingPct: number;
  hmPerMm: number | null;
  projectedLifeHm: number | null;
  actualCphIdr: number | null;
  projectedCphIdr: number | null;
  rtdStatus: "GOOD" | "WARNING" | "CRITICAL";
}

export function getLiveTyreHm(tyre: TyreMetricInput): number {
  if (
    tyre.status === "INSTALLED" &&
    tyre.installedUnitHm !== null &&
    tyre.currentUnit
  ) {
    const runningHm = Math.max(0, tyre.currentUnit.currentHm - tyre.installedUnitHm);
    return Math.round((tyre.accumulatedHm + runningHm) * 10) / 10;
  }
  return Math.round(tyre.accumulatedHm * 10) / 10;
}

export function getRtdStatus(
  currentRtd: number,
  minRtd: number,
  otd: number
): "GOOD" | "WARNING" | "CRITICAL" {
  if (currentRtd <= minRtd) return "CRITICAL";
  const usable = Math.max(1, otd - minRtd);
  if (currentRtd <= minRtd + usable * 0.2) return "WARNING";
  return "GOOD";
}

export function getPressureStatus(
  pressurePsi: number,
  recommendedPsi: number
): "NORMAL" | "UNDER" | "OVER" | "CRITICAL" {
  if (!recommendedPsi || recommendedPsi <= 0) return "NORMAL";
  const diffPct = ((pressurePsi - recommendedPsi) / recommendedPsi) * 100;
  if (Math.abs(diffPct) > 20) return "CRITICAL";
  if (diffPct < -10) return "UNDER";
  if (diffPct > 10) return "OVER";
  return "NORMAL";
}

export function calculateTyreMetrics(tyre: TyreMetricInput): TyreMetrics {
  const liveHm = getLiveTyreHm(tyre);
  const usableTreadMm = Math.max(0.1, tyre.otd - tyre.minRtd);
  const wornTreadMm = Math.max(0, tyre.otd - tyre.currentRtd);
  const remainingTreadMm = Math.max(0, tyre.currentRtd - tyre.minRtd);
  const remainingPct = Math.min(
    100,
    Math.max(0, Math.round((remainingTreadMm / usableTreadMm) * 100))
  );

  const hmPerMm =
    wornTreadMm > 0 && liveHm > 0
      ? Math.round((liveHm / wornTreadMm) * 10) / 10
      : null;

  const projectedLifeHm =
    hmPerMm !== null ? Math.round(liveHm + remainingTreadMm * hmPerMm) : null;

  const actualCphIdr =
    liveHm > 0 ? Math.round(tyre.purchasePriceIdr / liveHm) : null;

  const projectedCphIdr =
    projectedLifeHm && projectedLifeHm > 0
      ? Math.round(tyre.purchasePriceIdr / projectedLifeHm)
      : null;

  const rtdStatus = getRtdStatus(tyre.currentRtd, tyre.minRtd, tyre.otd);

  return {
    liveHm,
    usableTreadMm,
    wornTreadMm,
    remainingTreadMm,
    remainingPct,
    hmPerMm,
    projectedLifeHm,
    actualCphIdr,
    projectedCphIdr,
    rtdStatus,
  };
}

export function formatIdr(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "-";
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: digits,
  }).format(value);
}
