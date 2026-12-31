import * as React from "react";
import { prisma } from "@/lib/db/prisma";
import { requireMemberSession } from "@/lib/auth/session";
import { MemberCatalogClient } from "@/features/member-portal/MemberCatalogClient";

export const metadata = {
  title: "Browse Catalog",
};

export const dynamic = "force-dynamic";

export default async function MemberCatalogPage() {
  await requireMemberSession();

  const [books, categories] = await Promise.all([
    prisma.book.findMany({ include: { category: true }, orderBy: { title: "asc" } }),
    prisma.category.findMany({ orderBy: { categoryName: "asc" } }),
  ]);

  return (
    <MemberCatalogClient
      categories={categories.map((c) => c.categoryName)}
      books={books.map((b) => ({
        bookId: b.bookId,
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        categoryName: b.category.categoryName,
        totalCopies: b.totalCopies,
        availableCopies: b.availableCopies,
      }))}
    />
  );
}
