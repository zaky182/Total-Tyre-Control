import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { UNIT_TYPE_PRESETS, UnitTypeKey } from "@/lib/ttc";

export async function POST(req: NextRequest) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "File Excel (.xlsx) wajib dipilih." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buffer, { type: "buffer" });

    let importedTyres = 0;
    let skippedTyres = 0;
    let importedUnits = 0;
    let skippedUnits = 0;

    // Import Units if sheet exists
    const unitSheetName = wb.SheetNames.find((n) =>
      n.toLowerCase().includes("unit")
    );
    if (unitSheetName) {
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        wb.Sheets[unitSheetName]
      );
      for (const row of rows) {
        const unitCode = String(row.UnitCode || row.unitCode || "").trim().toUpperCase();
        const model = String(row.Model || row.model || "").trim();
        if (!unitCode || !model) {
          skippedUnits++;
          continue;
        }
        const unitTypeKey = String(row.UnitType || row.unitType || "RIGID_DT_6") as UnitTypeKey;
        const preset = UNIT_TYPE_PRESETS[unitTypeKey] || UNIT_TYPE_PRESETS.RIGID_DT_6;

        try {
          await prisma.unit.upsert({
            where: { unitCode },
            update: {
              model,
              currentHm: Number(row.CurrentHM ?? row.currentHm ?? 0),
              status: String(row.Status || row.status || "OPERATING"),
              site: String(row.Site || row.site || "Main Pit"),
            },
            create: {
              unitCode,
              unitType: preset.key,
              model,
              wheelCount: Number(row.WheelCount ?? row.wheelCount) || preset.wheelCount,
              currentHm: Number(row.CurrentHM ?? row.currentHm ?? 0),
              status: String(row.Status || row.status || "OPERATING"),
              site: String(row.Site || row.site || "Main Pit"),
            },
          });
          importedUnits++;
        } catch {
          skippedUnits++;
        }
      }
    }

    // Import Tyres if sheet exists (or fallback to first sheet)
    const tyreSheetName =
      wb.SheetNames.find((n) => n.toLowerCase().includes("tyre")) ||
      (unitSheetName ? null : wb.SheetNames[0]);

    if (tyreSheetName) {
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        wb.Sheets[tyreSheetName]
      );
      for (const row of rows) {
        const serialNumber = String(row.SerialNumber || row.serialNumber || "").trim().toUpperCase();
        const brand = String(row.Brand || row.brand || "").trim();
        const size = String(row.Size || row.size || "").trim();
        const pattern = String(row.Pattern || row.pattern || "").trim();
        const otd = Number(row.OTD_mm ?? row.otd ?? 0);
        const purchasePriceIdr = Number(row.PurchasePrice_IDR ?? row.purchasePriceIdr ?? 0);

        if (!serialNumber || !brand || !size || !pattern || !otd || !purchasePriceIdr) {
          skippedTyres++;
          continue;
        }

        try {
          await prisma.tyre.upsert({
            where: { serialNumber },
            update: {
              brand,
              size,
              pattern,
              compound: String(row.Compound || row.compound || "E4"),
              otd,
              minRtd: Number(row.MinRTD_mm ?? row.minRtd ?? 10),
              currentRtd: Number(row.CurrentRTD_mm ?? row.currentRtd ?? otd),
              recommendedPsi: Number(row.RecommendedPSI ?? row.recommendedPsi ?? 100),
              purchasePriceIdr,
            },
            create: {
              serialNumber,
              brand,
              size,
              pattern,
              compound: String(row.Compound || row.compound || "E4"),
              otd,
              minRtd: Number(row.MinRTD_mm ?? row.minRtd ?? 10),
              currentRtd: Number(row.CurrentRTD_mm ?? row.currentRtd ?? otd),
              recommendedPsi: Number(row.RecommendedPSI ?? row.recommendedPsi ?? 100),
              purchasePriceIdr,
              status: String(row.Status || row.status || "NEW").toUpperCase(),
              accumulatedHm: Number(row.AccumulatedHM ?? row.accumulatedHm ?? 0),
            },
          });
          importedTyres++;
        } catch {
          skippedTyres++;
        }
      }
    }

    return NextResponse.json({
      message: `Import selesai: ${importedTyres} ban & ${importedUnits} unit berhasil diproses.`,
      importedTyres,
      skippedTyres,
      importedUnits,
      skippedUnits,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memproses file Excel";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
