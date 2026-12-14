import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const DEFAULT_COMPANY = {
  id: "default",
  companyName: "PT Mining Operations",
  siteName: "Main Pit Site",
  logoUrl: null as string | null,
  address: null as string | null,
};

export async function GET() {
  try {
    const company = await prisma.companySettings.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({ company: company || DEFAULT_COMPANY });
  } catch {
    return NextResponse.json({ company: DEFAULT_COMPANY });
  }
}

export async function PATCH(req: NextRequest) {
  const { error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const body = await req.json();
    const companyName = String(body.companyName || "").trim();
    const siteName = String(body.siteName || "").trim();
    const address = body.address ? String(body.address).trim() : null;
    const logoUrl =
      body.logoUrl !== undefined
        ? body.logoUrl
          ? String(body.logoUrl).trim()
          : null
        : undefined;

    if (!companyName) {
      return NextResponse.json(
        { error: "Nama perusahaan wajib diisi." },
        { status: 400 }
      );
    }

    const updated = await prisma.companySettings.upsert({
      where: { id: "default" },
      update: {
        companyName,
        siteName: siteName || "Main Pit Site",
        address,
        ...(logoUrl !== undefined ? { logoUrl } : {}),
      },
      create: {
        id: "default",
        companyName,
        siteName: siteName || "Main Pit Site",
        address,
        logoUrl: logoUrl ?? null,
      },
    });

    return NextResponse.json({ company: updated });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Gagal menyimpan profil perusahaan.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
