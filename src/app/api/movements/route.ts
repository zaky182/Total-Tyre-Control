import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const unitId = searchParams.get("unitId");
  const tyreId = searchParams.get("tyreId");

  const where: Record<string, unknown> = {};
  if (unitId) where.unitId = unitId;
  if (tyreId) where.tyreId = tyreId;

  const movements = await prisma.tyreMovement.findMany({
    where,
    include: {
      tyre: { select: { id: true, serialNumber: true, brand: true, size: true, pattern: true } },
      unit: { select: { id: true, unitCode: true, model: true } },
      performedBy: { select: { name: true, role: true } },
    },
    orderBy: { movementDate: "desc" },
    take: 100,
  });

  return NextResponse.json({ movements });
}

export async function POST(req: NextRequest) {
  const { user, error } = await requireAuth(["ADMIN", "TYREMAN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const movementType = String(body.movementType || "").toUpperCase();
    const tyreId = String(body.tyreId || "");
    const unitId = String(body.unitId || "");
    const unitHm = Number(body.unitHm);
    const rtd = Number(body.rtd);
    const reason = body.reason ? String(body.reason) : null;
    const notes = body.notes ? String(body.notes) : null;
    const movementDate = body.movementDate ? new Date(body.movementDate) : new Date();

    if (!tyreId || !unitId || Number.isNaN(unitHm) || Number.isNaN(rtd)) {
      return NextResponse.json(
        { error: "Tyre, Unit, HM Unit, dan RTD wajib diisi." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const tyre = await tx.tyre.findUnique({ where: { id: tyreId } });
      const unit = await tx.unit.findUnique({ where: { id: unitId } });

      if (!tyre) throw new Error("Ban tidak ditemukan.");
      if (!unit) throw new Error("Unit tidak ditemukan.");

      // Update unit HM if higher
      if (unitHm > unit.currentHm) {
        await tx.unit.update({
          where: { id: unit.id },
          data: { currentHm: unitHm },
        });
      }

      if (movementType === "INSTALL") {
        const toPosition = Number(body.toPosition);
        if (!toPosition || toPosition < 1 || toPosition > unit.wheelCount) {
          throw new Error(`Posisi roda harus antara 1 dan ${unit.wheelCount}.`);
        }
        if (tyre.status === "INSTALLED") {
          throw new Error("Ban ini sedang terpasang di unit lain.");
        }
        if (tyre.status === "SCRAP") {
          throw new Error("Ban berstatus SCRAP tidak bisa dipasang.");
        }

        const occupied = await tx.tyre.findFirst({
          where: { currentUnitId: unit.id, currentPosition: toPosition, status: "INSTALLED" },
        });
        if (occupied) {
          throw new Error(
            `Posisi ${toPosition} pada ${unit.unitCode} sudah terisi ban ${occupied.serialNumber}. Lepas terlebih dahulu.`
          );
        }

        await tx.tyre.update({
          where: { id: tyre.id },
          data: {
            status: "INSTALLED",
            currentUnitId: unit.id,
            currentPosition: toPosition,
            installedUnitHm: unitHm,
            installedAt: movementDate,
            currentRtd: rtd,
          },
        });

        return tx.tyreMovement.create({
          data: {
            tyreId: tyre.id,
            unitId: unit.id,
            movementType: "INSTALL",
            toPosition,
            unitHm,
            tyreHmDelta: 0,
            rtd,
            reason: reason || "Installation",
            notes,
            performedById: user.id,
            movementDate,
          },
        });
      }

      if (movementType === "REMOVE") {
        if (tyre.status !== "INSTALLED" || tyre.currentUnitId !== unit.id) {
          throw new Error("Ban ini tidak sedang terpasang pada unit tersebut.");
        }
        const targetStatus = String(body.nextStatus || "NEW").toUpperCase();
        const allowedNext = ["NEW", "REPAIR"];
        const nextStatus = allowedNext.includes(targetStatus) ? targetStatus : "NEW";

        const hmDelta =
          tyre.installedUnitHm !== null ? Math.max(0, unitHm - tyre.installedUnitHm) : 0;

        await tx.tyre.update({
          where: { id: tyre.id },
          data: {
            status: nextStatus,
            accumulatedHm: tyre.accumulatedHm + hmDelta,
            currentRtd: rtd,
            currentUnitId: null,
            currentPosition: null,
            installedUnitHm: null,
            installedAt: null,
          },
        });

        return tx.tyreMovement.create({
          data: {
            tyreId: tyre.id,
            unitId: unit.id,
            movementType: "REMOVE",
            fromPosition: tyre.currentPosition,
            unitHm,
            tyreHmDelta: hmDelta,
            rtd,
            reason: reason || "Removal",
            notes,
            performedById: user.id,
            movementDate,
          },
        });
      }

      if (movementType === "ROTATE") {
        const toPosition = Number(body.toPosition);
        if (tyre.status !== "INSTALLED" || tyre.currentUnitId !== unit.id) {
          throw new Error("Ban harus sedang terpasang pada unit ini untuk dirotasi.");
        }
        if (!toPosition || toPosition < 1 || toPosition > unit.wheelCount) {
          throw new Error(`Posisi tujuan harus antara 1 dan ${unit.wheelCount}.`);
        }
        if (toPosition === tyre.currentPosition) {
          throw new Error("Posisi tujuan sama dengan posisi sekarang.");
        }

        const fromPosition = tyre.currentPosition;
        const hmDelta =
          tyre.installedUnitHm !== null ? Math.max(0, unitHm - tyre.installedUnitHm) : 0;

        // Check if target position has another tyre — if so, swap them!
        const targetTyre = await tx.tyre.findFirst({
          where: { currentUnitId: unit.id, currentPosition: toPosition, status: "INSTALLED" },
        });

        await tx.tyre.update({
          where: { id: tyre.id },
          data: {
            currentPosition: toPosition,
            accumulatedHm: tyre.accumulatedHm + hmDelta,
            installedUnitHm: unitHm,
            currentRtd: rtd,
          },
        });

        if (targetTyre && fromPosition) {
          const targetDelta =
            targetTyre.installedUnitHm !== null
              ? Math.max(0, unitHm - targetTyre.installedUnitHm)
              : 0;
          await tx.tyre.update({
            where: { id: targetTyre.id },
            data: {
              currentPosition: fromPosition,
              accumulatedHm: targetTyre.accumulatedHm + targetDelta,
              installedUnitHm: unitHm,
            },
          });
          await tx.tyreMovement.create({
            data: {
              tyreId: targetTyre.id,
              unitId: unit.id,
              movementType: "ROTATE",
              fromPosition: toPosition,
              toPosition: fromPosition,
              unitHm,
              tyreHmDelta: targetDelta,
              rtd: targetTyre.currentRtd,
              reason: reason || `Swap rotation with ${tyre.serialNumber}`,
              notes,
              performedById: user.id,
              movementDate,
            },
          });
        }

        return tx.tyreMovement.create({
          data: {
            tyreId: tyre.id,
            unitId: unit.id,
            movementType: "ROTATE",
            fromPosition,
            toPosition,
            unitHm,
            tyreHmDelta: hmDelta,
            rtd,
            reason: reason || "Rotation",
            notes,
            performedById: user.id,
            movementDate,
          },
        });
      }

      throw new Error("Tipe movement tidak valid (INSTALL | REMOVE | ROTATE).");
    });

    return NextResponse.json({ movement: result }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal mencatat movement";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
