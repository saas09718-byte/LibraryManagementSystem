import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { borrowSchema } from "@/lib/domain/validators";
import { borrowBooks, calculateFine, formatIsoDateUtc, toUtcDayStart } from "@/lib/domain/circulation";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function GET(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const sp = request.nextUrl.searchParams;
    const status = sp.get("status") ?? "all";
    const q = sp.get("q")?.trim().toLowerCase() ?? "";

    const policy = await getLibraryPolicy();
    const today = toUtcDayStart(new Date());

    const details = await prisma.loanDetail.findMany({
      include: {
        loan: { include: { member: true, user: { select: { userId: true, username: true, role: true } } } },
        book: { include: { category: true } },
      },
      orderBy: [{ returnDate: "asc" }, { loan: { dueDate: "asc" } }, { loanDetailId: "desc" }],
    });

    const mapped = details
      .map((d) => {
        const isReturned = d.returnDate !== null;
        const calc = isReturned
          ? calculateFine(d.loan.dueDate, d.returnDate!, policy.fineRatePerDay)
          : calculateFine(d.loan.dueDate, today, policy.fineRatePerDay);
        const itemStatus: "returned" | "overdue" | "active" = isReturned ? "returned" : calc.overdueDays > 0 ? "overdue" : "active";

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
          status: itemStatus,
        };
      })
      .filter((row) => {
        if (status === "active" && row.status !== "active" && row.status !== "overdue") return false;
        if (status === "overdue" && row.status !== "overdue") return false;
        if (status === "returned" && row.status !== "returned") return false;
        if (q) {
          const hay = `${row.memberName} ${row.bookTitle} ${row.isbn} LN-${String(row.loanId).padStart(4, "0")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    return NextResponse.json({ items: mapped, policy });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = borrowSchema.parse(body);
    const loan = await borrowBooks({
      userId: auth.session.userId,
      memberId: parsed.memberId,
      bookIds: parsed.bookIds,
      loanDate: parsed.loanDate,
      dueDate: parsed.dueDate,
    });

    return NextResponse.json(
      {
        loan: {
          loanId: loan.loanId,
          loanDate: formatIsoDateUtc(loan.loanDate),
          dueDate: formatIsoDateUtc(loan.dueDate),
          member: loan.member,
          staff: loan.user,
          items: loan.loanDetails.map((d) => ({
            loanDetailId: d.loanDetailId,
            bookId: d.bookId,
            title: d.book.title,
            author: d.book.author,
            isbn: d.book.isbn,
            categoryName: d.book.category.categoryName,
          })),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
