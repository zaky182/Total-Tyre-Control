import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { user: currentUser, error } = await requireAuth(["ADMIN"]);
  if (error) return error;

  try {
    const { id } = await context.params;
    const body = await req.json();

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json(
        { error: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    const data: Record<string, unknown> = {};

    if (typeof body.active === "boolean") {
      if (id === currentUser.id && !body.active) {
        return NextResponse.json(
          { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
          { status: 400 }
        );
      }
      data.active = body.active;
    }

    if (body.role !== undefined) {
      const nextRole = String(body.role).toUpperCase();
      if (!["ADMIN", "TYREMAN", "VIEWER"].includes(nextRole)) {
        return NextResponse.json(
          { error: "Role tidak valid." },
          { status: 400 }
        );
      }
      if (id === currentUser.id && nextRole !== "ADMIN") {
        return NextResponse.json(
          { error: "Anda tidak dapat menurunkan role akun Anda sendiri." },
          { status: 400 }
        );
      }
      data.role = nextRole;
    }

    if (body.password !== undefined) {
      const pwd = String(body.password);
      if (pwd.length < 6) {
        return NextResponse.json(
          { error: "Password baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      data.passwordHash = await bcrypt.hash(pwd, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui user.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
