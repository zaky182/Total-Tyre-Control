import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateTyreMetrics } from "@/lib/ttc";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth();
  if (error) return error;

  const { id } = await context.params;
  const tyre = await prisma.tyre.findUnique({
    where: { id },
    include: {
      currentUnit: true,
      movements: {
        include: { unit: true, performedBy: { select: { name: true } } },
        orderBy: { movementDate: "desc" },
      },
      inspections: {
        include: { unit: true, inspector: { select: { name: true } } },
        orderBy: { inspectedAt: "desc" },
      },
      scrapRecord: {
        include: { damageCode: true, unit: true, recordedBy: { select: { name: true } } },
      },
    },
  });

  if (!tyre) {
    return NextResponse.json({ error: "Ban tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({
    tyre: {
      ...tyre,
      metrics: calculateTyreMetrics(tyre),
    },
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const updated = await prisma.tyre.update({
      where: { id },
      data: {
        brand: body.brand !== undefined ? String(body.brand) : undefined,
        size: body.size !== undefined ? String(body.size) : undefined,
        pattern: body.pattern !== undefined ? String(body.pattern) : undefined,
        compound: body.compound !== undefined ? String(body.compound) : undefined,
        otd: body.otd !== undefined ? Number(body.otd) : undefined,
        minRtd: body.minRtd !== undefined ? Number(body.minRtd) : undefined,
        currentRtd: body.currentRtd !== undefined ? Number(body.currentRtd) : undefined,
        recommendedPsi: body.recommendedPsi !== undefined ? Number(body.recommendedPsi) : undefined,
        purchasePriceIdr: body.purchasePriceIdr !== undefined ? Number(body.purchasePriceIdr) : undefined,
        status: body.status !== undefined ? String(body.status) : undefined,
        notes: body.notes !== undefined ? String(body.notes) : undefined,
      },
    });
    return NextResponse.json({ tyre: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal update ban";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  const { id } = await context.params;
  const tyre = await prisma.tyre.findUnique({ where: { id } });
  if (!tyre) {
    return NextResponse.json({ error: "Ban tidak ditemukan." }, { status: 404 });
  }
  if (tyre.status === "INSTALLED") {
    return NextResponse.json(
      { error: "Ban sedang terpasang di unit. Lepas terlebih dahulu sebelum menghapus." },
      { status: 400 }
    );
  }

  await prisma.tyre.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
