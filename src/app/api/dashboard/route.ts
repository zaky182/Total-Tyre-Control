import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateTyreMetrics } from "@/lib/ttc";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const [tyres, units, scraps, recentInspections] = await Promise.all([
    prisma.tyre.findMany({
      include: {
        currentUnit: { select: { id: true, unitCode: true, currentHm: true } },
        inspections: { orderBy: { inspectedAt: "desc" }, take: 1 },
      },
    }),
    prisma.unit.findMany({ select: { id: true, unitCode: true, status: true, wheelCount: true } }),
    prisma.scrapRecord.findMany({
      include: { tyre: true, damageCode: true },
    }),
    prisma.inspection.findMany({
      include: {
        tyre: { select: { serialNumber: true, brand: true } },
        unit: { select: { unitCode: true } },
      },
      orderBy: { inspectedAt: "desc" },
      take: 8,
    }),
  ]);

  const statusCounts = {
    NEW: 0,
    INSTALLED: 0,
    REPAIR: 0,
    SCRAP: 0,
  };

  let totalInventoryValueIdr = 0;
  const brandStatsMap: Record<
    string,
    {
      brand: string;
      count: number;
      cphSum: number;
      cphCount: number;
      projLifeSum: number;
      projLifeCount: number;
      projCphSum: number;
      projCphCount: number;
    }
  > = {};

  const alerts: {
    tyreId: string;
    serialNumber: string;
    unitCode: string;
    position: number | null;
    type: "LOW_RTD" | "PRESSURE";
    severity: "WARNING" | "CRITICAL";
    detail: string;
  }[] = [];

  for (const t of tyres) {
    if (t.status in statusCounts) {
      statusCounts[t.status as keyof typeof statusCounts] += 1;
    }
    if (t.status !== "SCRAP") {
      totalInventoryValueIdr += t.purchasePriceIdr;
    }

    const metrics = calculateTyreMetrics(t);

    if (!brandStatsMap[t.brand]) {
      brandStatsMap[t.brand] = {
        brand: t.brand,
        count: 0,
        cphSum: 0,
        cphCount: 0,
        projLifeSum: 0,
        projLifeCount: 0,
        projCphSum: 0,
        projCphCount: 0,
      };
    }
    const bs = brandStatsMap[t.brand];
    bs.count += 1;
    if (metrics.actualCphIdr !== null) {
      bs.cphSum += metrics.actualCphIdr;
      bs.cphCount += 1;
    }
    if (metrics.projectedLifeHm !== null) {
      bs.projLifeSum += metrics.projectedLifeHm;
      bs.projLifeCount += 1;
    }
    if (metrics.projectedCphIdr !== null) {
      bs.projCphSum += metrics.projectedCphIdr;
      bs.projCphCount += 1;
    }

    if (t.status === "INSTALLED" && t.currentUnit) {
      if (metrics.rtdStatus === "WARNING" || metrics.rtdStatus === "CRITICAL") {
        alerts.push({
          tyreId: t.id,
          serialNumber: t.serialNumber,
          unitCode: t.currentUnit.unitCode,
          position: t.currentPosition,
          type: "LOW_RTD",
          severity: metrics.rtdStatus,
          detail: `RTD ${t.currentRtd} mm (Min ${t.minRtd} mm, sisa ${metrics.remainingPct}%)`,
        });
      }
      const lastInsp = t.inspections[0];
      if (lastInsp && lastInsp.pressureStatus !== "NORMAL") {
        alerts.push({
          tyreId: t.id,
          serialNumber: t.serialNumber,
          unitCode: t.currentUnit.unitCode,
          position: t.currentPosition,
          type: "PRESSURE",
          severity: lastInsp.pressureStatus === "CRITICAL" ? "CRITICAL" : "WARNING",
          detail: `Tekanan ${lastInsp.pressurePsi} PSI (Std ${lastInsp.recommendedPsi} PSI — ${lastInsp.pressureStatus})`,
        });
      }
    }
  }

  const brandComparison = Object.values(brandStatsMap).map((b) => ({
    brand: b.brand,
    count: b.count,
    avgActualCphIdr: b.cphCount > 0 ? Math.round(b.cphSum / b.cphCount) : 0,
    avgProjectedCphIdr: b.projCphCount > 0 ? Math.round(b.projCphSum / b.projCphCount) : 0,
    avgProjectedLifeHm: b.projLifeCount > 0 ? Math.round(b.projLifeSum / b.projLifeCount) : 0,
  }));

  const scrapTotal = scraps.length;
  const prematureCount = scraps.filter((s) => s.isPremature).length;
  const prematureRatePct =
    scrapTotal > 0 ? Math.round((prematureCount / scrapTotal) * 100) : 0;

  const avgScrapHm =
    scrapTotal > 0
      ? Math.round(scraps.reduce((acc, s) => acc + s.finalHm, 0) / scrapTotal)
      : 0;
  const avgScrapCphIdr =
    scrapTotal > 0
      ? Math.round(scraps.reduce((acc, s) => acc + s.finalCphIdr, 0) / scrapTotal)
      : 0;

  const damageMap: Record<string, { code: string; name: string; count: number }> = {};
  for (const s of scraps) {
    const k = s.damageCode.code;
    if (!damageMap[k]) {
      damageMap[k] = { code: s.damageCode.code, name: s.damageCode.name, count: 0 };
    }
    damageMap[k].count += 1;
  }

  return NextResponse.json({
    summary: {
      totalTyres: tyres.length,
      totalUnits: units.length,
      operatingUnits: units.filter((u) => u.status === "OPERATING").length,
      statusCounts,
      totalInventoryValueIdr,
      avgScrapHm,
      avgScrapCphIdr,
      prematureCount,
      prematureRatePct,
    },
    brandComparison,
    scrapByDamage: Object.values(damageMap).sort((a, b) => b.count - a.count),
    alerts,
    recentInspections,
  });
}
