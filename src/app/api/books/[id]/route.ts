import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { updateBookSchema } from "@/lib/domain/validators";
import { guardApi, handleApiError, jsonError } from "@/lib/http/api";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const bookId = Number(id);
    if (!Number.isInteger(bookId) || bookId <= 0) return jsonError("Invalid book ID.", 400);

    const body = await request.json();
    const parsed = updateBookSchema.parse(body);

    const existing = await prisma.book.findUnique({ where: { bookId } });
    if (!existing) return jsonError("Book not found.", 404);

    const currentlyCheckedOut = Math.max(0, existing.totalCopies - existing.availableCopies);
    if (parsed.totalCopies < currentlyCheckedOut) {
      return jsonError(`Cannot reduce total copies to ${parsed.totalCopies} while ${currentlyCheckedOut} copies are currently checked out.`, 409);
    }

    const updated = await prisma.book.update({
      where: { bookId },
      data: {
        title: parsed.title,
        author: parsed.author,
        isbn: parsed.isbn,
        categoryId: parsed.categoryId,
        totalCopies: parsed.totalCopies,
        availableCopies: parsed.totalCopies - currentlyCheckedOut,
      },
      include: { category: true },
    });

    return NextResponse.json({
      book: {
        bookId: updated.bookId,
        categoryId: updated.categoryId,
        categoryName: updated.category.categoryName,
        title: updated.title,
        author: updated.author,
        isbn: updated.isbn,
        totalCopies: updated.totalCopies,
        availableCopies: updated.availableCopies,
        activeLoans: currentlyCheckedOut,
      },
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
    const bookId = Number(id);
    if (!Number.isInteger(bookId) || bookId <= 0) return jsonError("Invalid book ID.", 400);

    const loanRefCount = await prisma.loanDetail.count({ where: { bookId } });
    if (loanRefCount > 0) {
      return jsonError(`Cannot delete this book because it appears in ${loanRefCount} historical or active loan record(s).`, 409);
    }

    await prisma.book.delete({ where: { bookId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
