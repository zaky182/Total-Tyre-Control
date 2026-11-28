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
  const unit = await prisma.unit.findUnique({
    where: { id },
    include: {
      tyres: {
        where: { status: "INSTALLED" },
        orderBy: { currentPosition: "asc" },
        include: {
          inspections: {
            orderBy: { inspectedAt: "desc" },
            take: 1,
          },
        },
      },
      movements: {
        include: { tyre: true, performedBy: { select: { name: true } } },
        orderBy: { movementDate: "desc" },
        take: 30,
      },
      inspections: {
        include: { tyre: true, inspector: { select: { name: true } } },
        orderBy: { inspectedAt: "desc" },
        take: 30,
      },
    },
  });

  if (!unit) {
    return NextResponse.json({ error: "Unit tidak ditemukan." }, { status: 404 });
  }

  const enrichedUnit = {
    ...unit,
    tyres: unit.tyres.map((t) => ({
      ...t,
      latestInspection: t.inspections[0] || null,
      metrics: calculateTyreMetrics({
        ...t,
        currentUnit: { currentHm: unit.currentHm },
      }),
    })),
  };

  return NextResponse.json({ unit: enrichedUnit });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user, error } = await requireAuth(["ADMIN", "TYREMAN"]);
  if (error) return error;

  try {
    const { id } = await context.params;
    const body = await req.json();

    const data: Record<string, unknown> = {};
    if (body.currentHm !== undefined) {
      data.currentHm = Number(body.currentHm);
    }
    if (user.role === "ADMIN") {
      if (body.model !== undefined) data.model = String(body.model);
      if (body.status !== undefined) data.status = String(body.status);
      if (body.site !== undefined) data.site = String(body.site);
    }

    const updated = await prisma.unit.update({
      where: { id },
      data,
    });
    return NextResponse.json({ unit: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal update unit";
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
  const installedCount = await prisma.tyre.count({
    where: { currentUnitId: id, status: "INSTALLED" },
  });
  if (installedCount > 0) {
    return NextResponse.json(
      { error: "Lepas semua ban dari unit terlebih dahulu sebelum menghapus unit." },
      { status: 400 }
    );
  }

  await prisma.unit.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
