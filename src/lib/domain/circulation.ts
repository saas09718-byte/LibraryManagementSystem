import { prisma } from "@/lib/db/prisma";
import { getLibraryPolicy } from "@/lib/domain/policy";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export class DomainError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "DOMAIN_ERROR") {
    super(message);
    this.name = "DomainError";
    this.status = status;
    this.code = code;
  }
}

export function parseIsoDateUtc(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    throw new DomainError("Invalid date format; expected YYYY-MM-DD", 400, "INVALID_DATE");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    throw new DomainError("Invalid calendar date", 400, "INVALID_DATE");
  }
  return d;
}

export function toUtcDayStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayIsoUtc(): string {
  return formatIsoDateUtc(new Date());
}

export function calculateDueDate(loanDate: Date, loanPeriodDays: number): Date {
  const start = toUtcDayStart(loanDate);
  return new Date(start.getTime() + loanPeriodDays * MS_PER_DAY);
}

export function calculateOverdueDays(dueDate: Date, referenceDate: Date): number {
  const due = toUtcDayStart(dueDate);
  const ref = toUtcDayStart(referenceDate);
  const diff = Math.floor((ref.getTime() - due.getTime()) / MS_PER_DAY);
  return diff > 0 ? diff : 0;
}

export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  fineRatePerDay: number
): { overdueDays: number; fineAmount: number } {
  const overdueDays = calculateOverdueDays(dueDate, returnDate);
  const fineAmount = Math.round(overdueDays * fineRatePerDay * 100) / 100;
  return { overdueDays, fineAmount };
}

export interface BorrowBooksInput {
  userId: number;
  memberId: number;
  bookIds: number[];
  loanDate: string;
  dueDate?: string;
}

export async function borrowBooks(input: BorrowBooksInput) {
  const uniqueBookIds = Array.from(new Set(input.bookIds));
  if (uniqueBookIds.length === 0) {
    throw new DomainError("Select at least one book to borrow.", 400, "EMPTY_CART");
  }
  if (uniqueBookIds.length !== input.bookIds.length) {
    throw new DomainError("Duplicate books cannot be checked out twice on the same loan.", 400, "DUPLICATE_BOOK");
  }

  const policy = await getLibraryPolicy();
  const loanDate = parseIsoDateUtc(input.loanDate);
  const dueDate = input.dueDate
    ? parseIsoDateUtc(input.dueDate)
    : calculateDueDate(loanDate, policy.loanPeriodDays);

  if (dueDate.getTime() < loanDate.getTime()) {
    throw new DomainError("Due date cannot be earlier than the loan date.", 400, "INVALID_DUE_DATE");
  }

  return prisma.$transaction(async (tx) => {
    const member = await tx.member.findUnique({ where: { memberId: input.memberId } });
    if (!member) {
      throw new DomainError("Selected member does not exist.", 404, "MEMBER_NOT_FOUND");
    }
    if (member.status.toLowerCase() !== "active") {
      throw new DomainError(
        `Member "${member.memberName}" is inactive and cannot borrow books. Activate the member first.`,
        409,
        "MEMBER_INACTIVE"
      );
    }

    const books = await tx.book.findMany({
      where: { bookId: { in: uniqueBookIds } },
      include: { category: true },
    });
    if (books.length !== uniqueBookIds.length) {
      throw new DomainError("One or more selected books could not be found.", 404, "BOOK_NOT_FOUND");
    }

    for (const bookId of uniqueBookIds) {
      const book = books.find((b) => b.bookId === bookId)!;
      const updated = await tx.book.updateMany({
        where: { bookId, availableCopies: { gt: 0 } },
        data: { availableCopies: { decrement: 1 } },
      });
      if (updated.count === 0) {
        throw new DomainError(
          `"${book.title}" has no available copies left (0 of ${book.totalCopies}).`,
          409,
          "BOOK_UNAVAILABLE"
        );
      }
    }

    return tx.loan.create({
      data: {
        userId: input.userId,
        memberId: input.memberId,
        loanDate,
        dueDate,
        loanDetails: {
          create: uniqueBookIds.map((bookId) => ({ bookId, fineAmount: 0 })),
        },
      },
      include: {
        user: { select: { userId: true, username: true, role: true } },
        member: true,
        loanDetails: { include: { book: { include: { category: true } } } },
      },
    });
  });
}

export interface ReturnBookInput {
  loanDetailId: number;
  returnDate: string;
  fineRateOverride?: number;
}

export async function returnBookItem(input: ReturnBookInput) {
  const policy = await getLibraryPolicy();
  const fineRatePerDay = input.fineRateOverride ?? policy.fineRatePerDay;
  const returnDate = parseIsoDateUtc(input.returnDate);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.loanDetail.findUnique({
      where: { loanDetailId: input.loanDetailId },
      include: {
        loan: {
          include: {
            member: true,
            user: { select: { userId: true, username: true, role: true } },
          },
        },
        book: { include: { category: true } },
      },
    });

    if (!existing) {
      throw new DomainError("Loan item record not found.", 404, "LOAN_DETAIL_NOT_FOUND");
    }
    if (existing.returnDate !== null) {
      throw new DomainError("This book copy has already been returned.", 409, "ALREADY_RETURNED");
    }
    if (returnDate.getTime() < toUtcDayStart(existing.loan.loanDate).getTime()) {
      throw new DomainError("Return date cannot be earlier than the original loan date.", 400, "INVALID_RETURN_DATE");
    }

    const { overdueDays, fineAmount } = calculateFine(existing.loan.dueDate, returnDate, fineRatePerDay);

    const claim = await tx.loanDetail.updateMany({
      where: { loanDetailId: input.loanDetailId, returnDate: null },
      data: { returnDate, fineAmount },
    });
    if (claim.count === 0) {
      throw new DomainError("This book copy was already returned.", 409, "ALREADY_RETURNED");
    }

    const nextAvailable = Math.min(existing.book.totalCopies, existing.book.availableCopies + 1);
    const updatedBook = await tx.book.update({
      where: { bookId: existing.bookId },
      data: { availableCopies: nextAvailable },
      include: { category: true },
    });

    const updatedDetail = await tx.loanDetail.findUniqueOrThrow({
      where: { loanDetailId: input.loanDetailId },
      include: {
        loan: {
          include: {
            member: true,
            user: { select: { userId: true, username: true, role: true } },
          },
        },
        book: { include: { category: true } },
      },
    });

    return { detail: updatedDetail, book: updatedBook, overdueDays, fineRatePerDay, fineAmount };
  });
}
