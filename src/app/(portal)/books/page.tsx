import * as React from "react";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { BooksClient } from "@/features/books/BooksClient";

export const metadata = {
  title: "Book Inventory",
};

export const dynamic = "force-dynamic";

export default async function BooksPage() {
  const session = await requireSession();

  const [books, categories] = await Promise.all([
    prisma.book.findMany({
      include: {
        category: true,
        _count: {
          select: {
            loanDetails: { where: { returnDate: null } },
          },
        },
      },
      orderBy: { title: "asc" },
    }),
    prisma.category.findMany({
      include: { _count: { select: { books: true } } },
      orderBy: { categoryName: "asc" },
    }),
  ]);

  return (
    <React.Suspense fallback={null}>
      <BooksClient
        role={session.role}
        initialBooks={books.map((b) => ({
          bookId: b.bookId,
          categoryId: b.categoryId,
          categoryName: b.category.categoryName,
          title: b.title,
          author: b.author,
          isbn: b.isbn,
          totalCopies: b.totalCopies,
          availableCopies: b.availableCopies,
          activeLoans: b._count.loanDetails,
        }))}
        initialCategories={categories.map((c) => ({
          categoryId: c.categoryId,
          categoryName: c.categoryName,
          bookCount: c._count.books,
        }))}
      />
    </React.Suspense>
  );
}
