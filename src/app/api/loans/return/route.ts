import { NextRequest, NextResponse } from "next/server";
import { returnItemSchema } from "@/lib/domain/validators";
import { formatIsoDateUtc, returnBookItem } from "@/lib/domain/circulation";
import { guardApi, handleApiError } from "@/lib/http/api";

export async function POST(request: NextRequest) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = returnItemSchema.parse(body);
    const result = await returnBookItem({
      loanDetailId: parsed.loanDetailId,
      returnDate: parsed.returnDate,
    });

    return NextResponse.json({
      receipt: {
        loanDetailId: result.detail.loanDetailId,
        loanId: result.detail.loanId,
        memberName: result.detail.loan.member.memberName,
        memberEmail: result.detail.loan.member.email,
        memberPhone: result.detail.loan.member.phone,
        bookTitle: result.detail.book.title,
        bookAuthor: result.detail.book.author,
        isbn: result.detail.book.isbn,
        loanDate: formatIsoDateUtc(result.detail.loan.loanDate),
        dueDate: formatIsoDateUtc(result.detail.loan.dueDate),
        returnDate: formatIsoDateUtc(result.detail.returnDate!),
        overdueDays: result.overdueDays,
        fineRatePerDay: result.fineRatePerDay,
        fineAmount: result.fineAmount,
        processedBy: auth.session.username,
        updatedAvailableCopies: result.book.availableCopies,
        totalCopies: result.book.totalCopies,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
