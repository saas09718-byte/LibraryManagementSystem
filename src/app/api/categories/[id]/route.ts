import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { categorySchema } from "@/lib/domain/validators";
import { guardApi, handleApiError, jsonError } from "@/lib/http/api";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) return jsonError("Invalid category ID.", 400);

    const body = await request.json();
    const { categoryName } = categorySchema.parse(body);

    const updated = await prisma.category.update({
      where: { categoryId },
      data: { categoryName },
      include: { _count: { select: { books: true } } },
    });
    return NextResponse.json({
      category: { categoryId: updated.categoryId, categoryName: updated.categoryName, bookCount: updated._count.books },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const categoryId = Number(id);
    if (!Number.isInteger(categoryId) || categoryId <= 0) return jsonError("Invalid category ID.", 400);

    const bookCount = await prisma.book.count({ where: { categoryId } });
    if (bookCount > 0) {
      return jsonError(`Cannot delete this category while ${bookCount} book(s) belong to it. Reassign those books first.`, 409);
    }

    await prisma.category.delete({ where: { categoryId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
