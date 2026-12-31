import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    if (q.length < 2) return NextResponse.json({ books: [], members: [] });

    const [books, members] = await Promise.all([
      prisma.book.findMany({
        where: { OR: [{ title: { contains: q } }, { author: { contains: q } }, { isbn: { contains: q } }] },
        include: { category: true },
        take: 6,
        orderBy: { title: "asc" },
      }),
      prisma.member.findMany({
        where: { OR: [{ memberName: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }] },
        take: 5,
        orderBy: { memberName: "asc" },
      }),
    ]);

    return NextResponse.json({
      books: books.map((b) => ({
        bookId: b.bookId,
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        availableCopies: b.availableCopies,
        totalCopies: b.totalCopies,
        categoryName: b.category.categoryName,
      })),
      members: members.map((m) => ({
        memberId: m.memberId,
        memberName: m.memberName,
        email: m.email,
        phone: m.phone,
        status: m.status,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
