import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { categorySchema } from "@/lib/domain/validators";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET() {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { books: true } } },
      orderBy: { categoryName: "asc" },
    });
    return NextResponse.json({
      categories: categories.map((c) => ({
        categoryId: c.categoryId,
        categoryName: c.categoryName,
        bookCount: c._count.books,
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
    const { categoryName } = categorySchema.parse(body);
    const created = await prisma.category.create({ data: { categoryName } });
    return NextResponse.json(
      { category: { categoryId: created.categoryId, categoryName: created.categoryName, bookCount: 0 } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
