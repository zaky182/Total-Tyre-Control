import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireAuth();
  if (error) return error;

  const { id } = await context.params;
  const scrap = await prisma.scrapRecord.findUnique({
    where: { id },
    include: {
      tyre: true,
      damageCode: true,
      unit: { select: { id: true, unitCode: true, model: true, site: true } },
      recordedBy: { select: { name: true, role: true } },
    },
  });

  if (!scrap) {
    return NextResponse.json(
      { error: "Data Berita Acara Scrap tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ scrap });
}
