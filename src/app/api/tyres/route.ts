import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { calculateTyreMetrics } from "@/lib/ttc";

export async function GET(req: NextRequest) {
  const { error } = await requireAuth();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const brand = searchParams.get("brand");
  const search = searchParams.get("search")?.trim();

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (brand && brand !== "ALL") where.brand = brand;
  if (search) {
    where.OR = [
      { serialNumber: { contains: search } },
      { brand: { contains: search } },
      { pattern: { contains: search } },
      { size: { contains: search } },
    ];
  }

  const tyres = await prisma.tyre.findMany({
    where,
    include: {
      currentUnit: {
        select: { id: true, unitCode: true, model: true, currentHm: true },
      },
      scrapRecord: {
        include: { damageCode: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched = tyres.map((t) => ({
    ...t,
    metrics: calculateTyreMetrics(t),
  }));

  return NextResponse.json({ tyres: enriched });
}

export async function POST(req: NextRequest) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const serialNumber = String(body.serialNumber || "").trim().toUpperCase();
    const brand = String(body.brand || "").trim();
    const size = String(body.size || "").trim();
    const pattern = String(body.pattern || "").trim();
    const otd = Number(body.otd);
    const purchasePriceIdr = Number(body.purchasePriceIdr);

    if (!serialNumber || !brand || !size || !pattern || !otd || !purchasePriceIdr) {
      return NextResponse.json(
        { error: "Serial Number, Brand, Size, Pattern, OTD, dan Harga Beli (IDR) wajib diisi." },
        { status: 400 }
      );
    }

    const created = await prisma.tyre.create({
      data: {
        serialNumber,
        brand,
        size,
        pattern,
        compound: String(body.compound || "E4"),
        otd,
        minRtd: Number(body.minRtd) || 10,
        currentRtd: Number(body.currentRtd) || otd,
        recommendedPsi: Number(body.recommendedPsi) || 100,
        purchasePriceIdr,
        purchaseDate: body.purchaseDate ? new Date(body.purchaseDate) : new Date(),
        status: String(body.status || "NEW"),
        accumulatedHm: Number(body.accumulatedHm) || 0,
        notes: body.notes ? String(body.notes) : null,
      },
    });

    return NextResponse.json({ tyre: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah ban";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
