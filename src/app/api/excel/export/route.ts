import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateTyreMetrics } from "@/lib/ttc";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "report";

  const wb = XLSX.utils.book_new();

  if (type === "template") {
    const tyreTemplate = [
      {
        SerialNumber: "BS-2601-901",
        Brand: "Bridgestone",
        Size: "27.00R49",
        Pattern: "VRLS",
        Compound: "E4",
        OTD_mm: 92,
        MinRTD_mm: 10,
        CurrentRTD_mm: 92,
        RecommendedPSI: 100,
        PurchasePrice_IDR: 250000000,
        Status: "NEW",
        AccumulatedHM: 0,
      },
    ];
    const unitTemplate = [
      {
        UnitCode: "HD-785-03",
        UnitType: "RIGID_DT_6",
        Model: "Komatsu HD785-7",
        WheelCount: 6,
        CurrentHM: 10500,
        Status: "OPERATING",
        Site: "Pit Utara",
      },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tyreTemplate), "Import_Tyres");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(unitTemplate), "Import_Units");

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="TTC_Import_Template.xlsx"',
      },
    });
  }

  // Full TTC Report workbook
  const [tyres, units, movements, inspections, scraps] = await Promise.all([
    prisma.tyre.findMany({
      include: { currentUnit: true },
      orderBy: { serialNumber: "asc" },
    }),
    prisma.unit.findMany({ orderBy: { unitCode: "asc" } }),
    prisma.tyreMovement.findMany({
      include: { tyre: true, unit: true, performedBy: true },
      orderBy: { movementDate: "desc" },
    }),
    prisma.inspection.findMany({
      include: { tyre: true, unit: true, inspector: true },
      orderBy: { inspectedAt: "desc" },
    }),
    prisma.scrapRecord.findMany({
      include: { tyre: true, damageCode: true, unit: true, recordedBy: true },
      orderBy: { scrapDate: "desc" },
    }),
  ]);

  const tyreRows = tyres.map((t) => {
    const m = calculateTyreMetrics(t);
    return {
      SerialNumber: t.serialNumber,
      Brand: t.brand,
      Size: t.size,
      Pattern: t.pattern,
      Compound: t.compound,
      Status: t.status,
      Unit: t.currentUnit?.unitCode || "-",
      Position: t.currentPosition || "-",
      OTD_mm: t.otd,
      CurrentRTD_mm: t.currentRtd,
      MinRTD_mm: t.minRtd,
      Remaining_Pct: m.remainingPct,
      Live_HM: m.liveHm,
      Projected_Life_HM: m.projectedLifeHm ?? "-",
      PurchasePrice_IDR: t.purchasePriceIdr,
      Actual_CPH_IDR: m.actualCphIdr ?? "-",
      Projected_CPH_IDR: m.projectedCphIdr ?? "-",
    };
  });

  const unitRows = units.map((u) => ({
    UnitCode: u.unitCode,
    UnitType: u.unitType,
    Model: u.model,
    WheelCount: u.wheelCount,
    CurrentHM: u.currentHm,
    Status: u.status,
    Site: u.site,
  }));

  const movementRows = movements.map((mv) => ({
    Date: mv.movementDate.toISOString().slice(0, 10),
    Type: mv.movementType,
    SerialNumber: mv.tyre.serialNumber,
    Unit: mv.unit.unitCode,
    FromPos: mv.fromPosition ?? "-",
    ToPos: mv.toPosition ?? "-",
    UnitHM: mv.unitHm,
    TyreHM_Delta: mv.tyreHmDelta,
    RTD_mm: mv.rtd,
    Reason: mv.reason || "-",
    PerformedBy: mv.performedBy.name,
  }));

  const inspectionRows = inspections.map((i) => ({
    Date: i.inspectedAt.toISOString().slice(0, 10),
    Unit: i.unit.unitCode,
    Position: i.position,
    SerialNumber: i.tyre.serialNumber,
    UnitHM: i.unitHm,
    PSI_Measured: i.pressurePsi,
    PSI_Std: i.recommendedPsi,
    PSI_Status: i.pressureStatus,
    RTD_L: i.rtdLeft,
    RTD_C: i.rtdCenter,
    RTD_R: i.rtdRight,
    RTD_Avg: i.rtdAvg,
    RTD_Status: i.rtdStatus,
    Condition: i.condition,
    Findings: i.findings || "-",
    Inspector: i.inspector.name,
  }));

  const scrapRows = scraps.map((s) => ({
    Date: s.scrapDate.toISOString().slice(0, 10),
    SerialNumber: s.tyre.serialNumber,
    Brand: s.tyre.brand,
    Size: s.tyre.size,
    Pattern: s.tyre.pattern,
    LastUnit: s.unit?.unitCode || "-",
    LastPos: s.position ?? "-",
    DamageCode: s.damageCode.code,
    DamageName: s.damageCode.name,
    Premature: s.isPremature ? "YES" : "NO",
    Final_RTD_mm: s.finalRtd,
    Final_HM: s.finalHm,
    Final_CPH_IDR: s.finalCphIdr,
    RootCause: s.rootCause,
    RecordedBy: s.recordedBy.name,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(tyreRows), "Master_Tyres_CPH");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(unitRows), "Master_Units");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(movementRows), "Tyre_Movements");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inspectionRows), "Inspections");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(scrapRows), "Scrap_Analysis");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const filename = `TTC_Mining_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
