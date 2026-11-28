import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { error } = await requireAuth();
  if (error) return error;

  const codes = await prisma.damageCode.findMany({
    orderBy: { code: "asc" },
  });
  return NextResponse.json({ damageCodes: codes });
}

export async function POST(req: NextRequest) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    if (!code || !name) {
      return NextResponse.json(
        { error: "Kode dan nama kerusakan wajib diisi." },
        { status: 400 }
      );
    }

    const created = await prisma.damageCode.create({
      data: {
        code,
        name,
        category: String(body.category || "OPERATIONAL"),
        isPremature: Boolean(body.isPremature ?? true),
        description: body.description ? String(body.description) : null,
      },
    });
    return NextResponse.json({ damageCode: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat kode kerusakan";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
