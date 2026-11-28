import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { getPressureStatus, getRtdStatus } from "@/lib/ttc";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const unitId = searchParams.get("unitId");
  const tyreId = searchParams.get("tyreId");

  const where: Record<string, unknown> = {};
  if (unitId) where.unitId = unitId;
  if (tyreId) where.tyreId = tyreId;

  const inspections = await prisma.inspection.findMany({
    where,
    include: {
      tyre: { select: { id: true, serialNumber: true, brand: true, size: true, pattern: true } },
      unit: { select: { id: true, unitCode: true, model: true } },
      inspector: { select: { name: true } },
    },
    orderBy: { inspectedAt: "desc" },
    take: 100,
  });

  return NextResponse.json({ inspections });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(["ADMIN", "TYREMAN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const tyreId = String(body.tyreId || "");
    const unitId = String(body.unitId || "");
    const unitHm = Number(body.unitHm);
    const pressurePsi = Number(body.pressurePsi);
    const rtdLeft = Number(body.rtdLeft);
    const rtdCenter = Number(body.rtdCenter);
    const rtdRight = Number(body.rtdRight);
    const condition = String(body.condition || "OK").toUpperCase();
    const findings = body.findings ? String(body.findings) : null;

    if (
      !tyreId ||
      !unitId ||
      Number.isNaN(unitHm) ||
      Number.isNaN(pressurePsi) ||
      Number.isNaN(rtdLeft) ||
      Number.isNaN(rtdCenter) ||
      Number.isNaN(rtdRight)
    ) {
      return NextResponse.json(
        { error: "Semua field inspeksi (Unit, Ban, HM, PSI, RTD L/C/R) wajib diisi." },
        { status: 400 }
      );
    }

    const inspection = await prisma.$transaction(async (tx) => {
      const tyre = await tx.tyre.findUnique({ where: { id: tyreId } });
      const unit = await tx.unit.findUnique({ where: { id: unitId } });
      if (!tyre || !unit) throw new Error("Ban atau unit tidak ditemukan.");

      const rtdAvg = Math.round(((rtdLeft + rtdCenter + rtdRight) / 3) * 10) / 10;
      const pressureStatus = getPressureStatus(pressurePsi, tyre.recommendedPsi);
      const rtdStatus = getRtdStatus(rtdAvg, tyre.minRtd, tyre.otd);

      if (unitHm > unit.currentHm) {
        await tx.unit.update({
          where: { id: unit.id },
          data: { currentHm: unitHm },
        });
      }

      await tx.tyre.update({
        where: { id: tyre.id },
        data: { currentRtd: rtdAvg },
      });

      return tx.inspection.create({
        data: {
          tyreId: tyre.id,
          unitId: unit.id,
          position: tyre.currentPosition || Number(body.position) || 1,
          unitHm,
          pressurePsi,
          recommendedPsi: tyre.recommendedPsi,
          pressureStatus,
          rtdLeft,
          rtdCenter,
          rtdRight,
          rtdAvg,
          rtdStatus,
          condition,
          findings,
          inspectorId: user.id,
          inspectedAt: body.inspectedAt ? new Date(body.inspectedAt) : new Date(),
        },
      });
    });

    return NextResponse.json({ inspection }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal mencatat inspeksi";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
