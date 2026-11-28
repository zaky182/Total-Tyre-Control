import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const scraps = await prisma.scrapRecord.findMany({
    include: {
      tyre: true,
      damageCode: true,
      unit: { select: { id: true, unitCode: true, model: true } },
      recordedBy: { select: { name: true } },
    },
    orderBy: { scrapDate: "desc" },
  });

  // Pareto summary by damage code
  const paretoMap: Record<string, { code: string; name: string; count: number; isPremature: boolean; totalLossIdr: number }> = {};
  for (const s of scraps) {
    const key = s.damageCode.code;
    if (!paretoMap[key]) {
      paretoMap[key] = {
        code: s.damageCode.code,
        name: s.damageCode.name,
        count: 0,
        isPremature: s.damageCode.isPremature,
        totalLossIdr: 0,
      };
    }
    paretoMap[key].count += 1;
    // Estimate remaining value lost if premature
    if (s.isPremature) {
      const usable = Math.max(1, s.tyre.otd - s.tyre.minRtd);
      const rem = Math.max(0, s.finalRtd - s.tyre.minRtd);
      paretoMap[key].totalLossIdr += Math.round((rem / usable) * s.tyre.purchasePriceIdr);
    }
  }

  const pareto = Object.values(paretoMap).sort((a, b) => b.count - a.count);

  return NextResponse.json({ scraps, pareto });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(["ADMIN", "TYREMAN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const tyreId = String(body.tyreId || "");
    const damageCodeId = String(body.damageCodeId || "");
    const finalRtd = Number(body.finalRtd);
    const unitHm = body.unitHm !== undefined && body.unitHm !== "" ? Number(body.unitHm) : null;
    const rootCause = String(body.rootCause || "").trim();
    const photoUrl = body.photoUrl ? String(body.photoUrl) : null;

    if (!tyreId || !damageCodeId || Number.isNaN(finalRtd) || !rootCause) {
      return NextResponse.json(
        { error: "Ban, Kode Kerusakan, RTD Akhir, dan Analisa Penyebab wajib diisi." },
        { status: 400 }
      );
    }

    const scrap = await prisma.$transaction(async (tx) => {
      const tyre = await tx.tyre.findUnique({
        where: { id: tyreId },
        include: { currentUnit: true },
      });
      if (!tyre) throw new Error("Ban tidak ditemukan.");
      if (tyre.status === "SCRAP") throw new Error("Ban ini sudah berstatus SCRAP.");

      const damageCode = await tx.damageCode.findUnique({
        where: { id: damageCodeId },
      });
      if (!damageCode) throw new Error("Kode kerusakan tidak ditemukan.");

      let finalHm = tyre.accumulatedHm;
      const unitId = tyre.currentUnitId;
      const position = tyre.currentPosition;

      if (tyre.status === "INSTALLED" && tyre.currentUnit) {
        const effectiveHm = unitHm ?? tyre.currentUnit.currentHm;
        const hmDelta =
          tyre.installedUnitHm !== null
            ? Math.max(0, effectiveHm - tyre.installedUnitHm)
            : 0;
        finalHm += hmDelta;

        if (effectiveHm > tyre.currentUnit.currentHm) {
          await tx.unit.update({
            where: { id: tyre.currentUnit.id },
            data: { currentHm: effectiveHm },
          });
        }

        await tx.tyreMovement.create({
          data: {
            tyreId: tyre.id,
            unitId: tyre.currentUnit.id,
            movementType: "REMOVE",
            fromPosition: tyre.currentPosition,
            unitHm: effectiveHm,
            tyreHmDelta: hmDelta,
            rtd: finalRtd,
            reason: `Scrap: ${damageCode.code} - ${damageCode.name}`,
            notes: rootCause,
            performedById: user.id,
          },
        });
      }

      const finalCphIdr =
        finalHm > 0 ? Math.round(tyre.purchasePriceIdr / finalHm) : tyre.purchasePriceIdr;

      const isPremature =
        damageCode.isPremature || finalRtd > tyre.minRtd + 5;

      await tx.tyre.update({
        where: { id: tyre.id },
        data: {
          status: "SCRAP",
          accumulatedHm: finalHm,
          currentRtd: finalRtd,
          currentUnitId: null,
          currentPosition: null,
          installedUnitHm: null,
          installedAt: null,
        },
      });

      return tx.scrapRecord.create({
        data: {
          tyreId: tyre.id,
          damageCodeId: damageCode.id,
          unitId,
          position,
          finalRtd,
          finalHm,
          finalCphIdr,
          isPremature,
          rootCause,
          photoUrl,
          recordedById: user.id,
          scrapDate: body.scrapDate ? new Date(body.scrapDate) : new Date(),
        },
      });
    });

    return NextResponse.json({ scrap }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal mencatat scrap ban";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
