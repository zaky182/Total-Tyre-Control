import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateTyreMetrics, UNIT_TYPE_PRESETS, UnitTypeKey } from "@/lib/ttc";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const units = await prisma.unit.findMany({
    include: {
      tyres: {
        where: { status: "INSTALLED" },
        orderBy: { currentPosition: "asc" },
      },
    },
    orderBy: { unitCode: "asc" },
  });

  const enriched = units.map((unit) => ({
    ...unit,
    tyres: unit.tyres.map((t) => ({
      ...t,
      metrics: calculateTyreMetrics({
        ...t,
        currentUnit: { currentHm: unit.currentHm },
      }),
    })),
  }));

  return NextResponse.json({ units: enriched });
}

export async function POST(req: NextRequest) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const unitCode = String(body.unitCode || "").trim().toUpperCase();
    const unitType = String(body.unitType || "RIGID_DT_6") as UnitTypeKey;
    const model = String(body.model || "").trim();

    if (!unitCode || !model) {
      return NextResponse.json(
        { error: "Kode unit dan model wajib diisi." },
        { status: 400 }
      );
    }

    const preset = UNIT_TYPE_PRESETS[unitType] || UNIT_TYPE_PRESETS.RIGID_DT_6;
    const created = await prisma.unit.create({
      data: {
        unitCode,
        unitType: preset.key,
        model,
        wheelCount: Number(body.wheelCount) || preset.wheelCount,
        currentHm: Number(body.currentHm) || 0,
        status: String(body.status || "OPERATING"),
        site: String(body.site || "Main Pit"),
      },
    });

    return NextResponse.json({ unit: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah unit";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
