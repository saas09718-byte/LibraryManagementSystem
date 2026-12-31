import * as React from "react";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import {
  calculateFine,
  formatIsoDateUtc,
  todayIsoUtc,
  toUtcDayStart,
} from "@/lib/domain/circulation";
import { LoansClient } from "@/features/loans/LoansClient";

export const metadata = {
  title: "Borrow & Return",
};

export const dynamic = "force-dynamic";

export default async function LoansPage() {
  const session = await requireSession();
  const policy = await getLibraryPolicy();
  const today = toUtcDayStart(new Date());

  const [members, books, details] = await Promise.all([
    prisma.member.findMany({ orderBy: { memberName: "asc" } }),
    prisma.book.findMany({
      include: { category: true },
      orderBy: { title: "asc" },
    }),
    prisma.loanDetail.findMany({
      include: {
        loan: {
          include: {
            member: true,
            user: { select: { username: true } },
          },
        },
        book: { include: { category: true } },
      },
      orderBy: [
        { returnDate: "asc" },
        { loan: { dueDate: "asc" } },
        { loanDetailId: "desc" },
      ],
    }),
  ]);

  const mappedItems = details.map((d) => {
    const isReturned = d.returnDate !== null;
    const calc = isReturned
      ? calculateFine(d.loan.dueDate, d.returnDate!, policy.fineRatePerDay)
      : calculateFine(d.loan.dueDate, today, policy.fineRatePerDay);

    const status: "returned" | "overdue" | "active" = isReturned
      ? "returned"
      : calc.overdueDays > 0
      ? "overdue"
      : "active";

    return {
      loanDetailId: d.loanDetailId,
      loanId: d.loanId,
      memberId: d.loan.memberId,
      memberName: d.loan.member.memberName,
      memberPhone: d.loan.member.phone,
      memberEmail: d.loan.member.email,
      memberStatus: d.loan.member.status,
      bookId: d.bookId,
      bookTitle: d.book.title,
      bookAuthor: d.book.author,
      isbn: d.book.isbn,
      categoryName: d.book.category.categoryName,
      staffUsername: d.loan.user.username,
      loanDate: formatIsoDateUtc(d.loan.loanDate),
      dueDate: formatIsoDateUtc(d.loan.dueDate),
      returnDate: d.returnDate ? formatIsoDateUtc(d.returnDate) : null,
      fineAmount: Number(d.fineAmount),
      estimatedFine: isReturned ? Number(d.fineAmount) : calc.fineAmount,
      overdueDays: calc.overdueDays,
      status,
    };
  });

  return (
    <React.Suspense fallback={null}>
      <LoansClient
        initialMembers={members}
        initialBooks={books.map((b) => ({
          bookId: b.bookId,
          title: b.title,
          author: b.author,
          isbn: b.isbn,
          categoryName: b.category.categoryName,
          totalCopies: b.totalCopies,
          availableCopies: b.availableCopies,
        }))}
        initialItems={mappedItems}
        policy={policy}
        staffUsername={session.username}
        todayIso={todayIsoUtc()}
      />
    </React.Suspense>
  );
}
