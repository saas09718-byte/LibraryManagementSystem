import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createUserSchema } from "@/lib/domain/validators";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET() {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const users = await prisma.user.findMany({
      select: { userId: true, username: true, role: true, _count: { select: { loans: true } } },
      orderBy: [{ role: "asc" }, { username: "asc" }],
    });
    return NextResponse.json({
      users: users.map((u) => ({ userId: u.userId, username: u.username, role: u.role, processedLoans: u._count.loans })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createUserSchema.parse(body);
    const created = await prisma.user.create({
      data: { username: parsed.username, passwordHash: hashPassword(parsed.password), role: parsed.role },
      select: { userId: true, username: true, role: true },
    });
    return NextResponse.json({ user: { ...created, processedLoans: 0 } }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
