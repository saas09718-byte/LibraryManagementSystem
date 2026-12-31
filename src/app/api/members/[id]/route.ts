import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { memberSchema } from "@/lib/domain/validators";
import { formatIsoDateUtc } from "@/lib/domain/circulation";
import { guardApi, handleApiError, jsonError } from "@/lib/http/api";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const memberId = Number(id);
    if (!Number.isInteger(memberId) || memberId <= 0) return jsonError("Invalid member ID.", 400);

    const member = await prisma.member.findUnique({
      where: { memberId },
      include: {
        loans: {
          orderBy: { loanDate: "desc" },
          include: { user: { select: { username: true } }, loanDetails: { include: { book: true } } },
        },
      },
    });

    if (!member) return jsonError("Member not found.", 404);

    return NextResponse.json({
      member: {
        memberId: member.memberId,
        memberName: member.memberName,
        phone: member.phone,
        email: member.email,
        status: member.status,
        loans: member.loans.map((loan) => ({
          loanId: loan.loanId,
          loanDate: formatIsoDateUtc(loan.loanDate),
          dueDate: formatIsoDateUtc(loan.dueDate),
          processedBy: loan.user.username,
          items: loan.loanDetails.map((d) => ({
            loanDetailId: d.loanDetailId,
            bookId: d.bookId,
            title: d.book.title,
            isbn: d.book.isbn,
            returnDate: d.returnDate ? formatIsoDateUtc(d.returnDate) : null,
            fineAmount: Number(d.fineAmount),
          })),
        })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const memberId = Number(id);
    if (!Number.isInteger(memberId) || memberId <= 0) return jsonError("Invalid member ID.", 400);

    const body = await request.json();
    const parsed = memberSchema.parse(body);
    const updated = await prisma.member.update({ where: { memberId }, data: parsed });
    return NextResponse.json({ member: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await guardApi("Admin");
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const memberId = Number(id);
    if (!Number.isInteger(memberId) || memberId <= 0) return jsonError("Invalid member ID.", 400);

    const loanCount = await prisma.loan.count({ where: { memberId } });
    if (loanCount > 0) {
      return jsonError(`Cannot delete member with ${loanCount} existing loan record(s). Set status to inactive instead.`, 409);
    }

    await prisma.member.delete({ where: { memberId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
