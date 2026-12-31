import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { updateUserSchema } from "@/lib/domain/validators";
import { guardApi, handleApiError, jsonError } from "@/lib/http/api";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) return jsonError("Invalid user ID.", 400);

    const body = await request.json();
    const parsed = updateUserSchema.parse(body);

    const target = await prisma.user.findUnique({ where: { userId } });
    if (!target) return jsonError("Staff account not found.", 404);

    if (parsed.role === "Librarian" && target.role === "Admin") {
      const adminCount = await prisma.user.count({ where: { role: "Admin" } });
      if (adminCount <= 1) return jsonError("At least one Admin account must remain in the system.", 409);
      if (target.userId === auth.session.userId) return jsonError("You cannot demote your own active Admin session.", 409);
    }

    const updated = await prisma.user.update({
      where: { userId },
      data: {
        ...(parsed.role ? { role: parsed.role } : {}),
        ...(parsed.password ? { passwordHash: hashPassword(parsed.password) } : {}),
      },
      select: { userId: true, username: true, role: true },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) return jsonError("Invalid user ID.", 400);
    if (userId === auth.session.userId) return jsonError("You cannot delete your own active account.", 409);

    const target = await prisma.user.findUnique({ where: { userId } });
    if (!target) return jsonError("Staff account not found.", 404);

    if (target.role === "Admin") {
      const adminCount = await prisma.user.count({ where: { role: "Admin" } });
      if (adminCount <= 1) return jsonError("Cannot delete the last Admin account.", 409);
    }

    const loanCount = await prisma.loan.count({ where: { userId } });
    if (loanCount > 0) {
      return jsonError(`Cannot delete "${target.username}" because they processed ${loanCount} historical loan(s).`, 409);
    }

    await prisma.user.delete({ where: { userId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
