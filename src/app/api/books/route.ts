import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createBookSchema } from "@/lib/domain/validators";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const categoryIdParam = sp.get("categoryId");
    const stock = sp.get("stock") ?? "all";
    const sort = sp.get("sort") ?? "title";
    const categoryId = categoryIdParam && categoryIdParam !== "all" ? Number(categoryIdParam) : undefined;

    const books = await prisma.book.findMany({
      where: {
        ...(categoryId && Number.isFinite(categoryId) ? { categoryId } : {}),
        ...(q ? { OR: [{ title: { contains: q } }, { author: { contains: q } }, { isbn: { contains: q } }] } : {}),
        ...(stock === "available"
          ? { availableCopies: { gt: 0 } }
          : stock === "low"
          ? { availableCopies: { gte: 1, lte: 1 } }
          : stock === "out"
          ? { availableCopies: 0 }
          : {}),
      },
      include: {
        category: true,
        _count: { select: { loanDetails: { where: { returnDate: null } } } },
      },
      orderBy:
        sort === "author"
          ? { author: "asc" }
          : sort === "available"
          ? { availableCopies: "asc" }
          : sort === "newest"
          ? { bookId: "desc" }
          : { title: "asc" },
    });

    return NextResponse.json({
      books: books.map((b) => ({
        bookId: b.bookId,
        categoryId: b.categoryId,
        categoryName: b.category.categoryName,
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        totalCopies: b.totalCopies,
        availableCopies: b.availableCopies,
        activeLoans: b._count.loanDetails,
      })),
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
    const parsed = createBookSchema.parse(body);

    const book = await prisma.book.create({
      data: {
        title: parsed.title,
        author: parsed.author,
        isbn: parsed.isbn,
        categoryId: parsed.categoryId,
        totalCopies: parsed.totalCopies,
        availableCopies: parsed.availableCopies ?? parsed.totalCopies,
      },
      include: { category: true },
    });

    return NextResponse.json(
      {
        book: {
          bookId: book.bookId,
          categoryId: book.categoryId,
          categoryName: book.category.categoryName,
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          totalCopies: book.totalCopies,
          availableCopies: book.availableCopies,
          activeLoans: 0,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
