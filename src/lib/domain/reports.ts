import { prisma } from "@/lib/db/prisma";
import { getLibraryPolicy } from "@/lib/domain/policy";
import {
  calculateFine,
  formatIsoDateUtc,
  parseIsoDateUtc,
  toUtcDayStart,
} from "@/lib/domain/circulation";

export type ReportType = "inventory" | "loans" | "fines" | "summary";

export interface ReportFilter {
  type: ReportType;
  categoryId?: number;
  dateFrom?: string;
  dateTo?: string;
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers: string[], rows: Array<Array<unknown>>): string {
  return [headers.map(escapeCsvCell).join(","), ...rows.map((row) => row.map(escapeCsvCell).join(","))].join("\r\n");
}

export async function generateReport(filter: ReportFilter) {
  const policy = await getLibraryPolicy();
  const today = toUtcDayStart(new Date());
  const fromDate = filter.dateFrom ? parseIsoDateUtc(filter.dateFrom) : undefined;
  const toDate = filter.dateTo ? parseIsoDateUtc(filter.dateTo) : undefined;

  if (filter.type === "inventory") {
    const books = await prisma.book.findMany({
      where: filter.categoryId ? { categoryId: filter.categoryId } : undefined,
      include: { category: true, _count: { select: { loanDetails: true } } },
      orderBy: [{ category: { categoryName: "asc" } }, { title: "asc" }],
    });

    const totalTitles = books.length;
    const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);
    const availableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0);
    const checkedOutCopies = totalCopies - availableCopies;
    const outOfStockCount = books.filter((b) => b.availableCopies === 0).length;

    const rows = books.map((b) => ({
      bookId: b.bookId,
      title: b.title,
      author: b.author,
      isbn: b.isbn,
      categoryName: b.category.categoryName,
      totalCopies: b.totalCopies,
      availableCopies: b.availableCopies,
      checkedOutCopies: b.totalCopies - b.availableCopies,
      totalBorrows: b._count.loanDetails,
      status: b.availableCopies === 0 ? "Out of Stock" : b.availableCopies === 1 ? "Low Stock" : "Available",
    }));

    return {
      type: "inventory" as const,
      generatedAt: new Date().toISOString(),
      policy,
      metrics: { totalTitles, totalCopies, availableCopies, checkedOutCopies, outOfStockCount },
      rows,
      csv: buildCsv(
        ["BookID", "Title", "Author", "ISBN", "Category", "TotalCopies", "AvailableCopies", "CheckedOut", "AllTimeBorrows", "Status"],
        rows.map((r) => [r.bookId, r.title, r.author, r.isbn, r.categoryName, r.totalCopies, r.availableCopies, r.checkedOutCopies, r.totalBorrows, r.status])
      ),
    };
  }

  if (filter.type === "loans") {
    const details = await prisma.loanDetail.findMany({
      where: {
        returnDate: null,
        ...(filter.categoryId ? { book: { categoryId: filter.categoryId } } : {}),
        ...(fromDate || toDate
          ? { loan: { loanDate: { ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) } } }
          : {}),
      },
      include: {
        loan: { include: { member: true, user: { select: { username: true } } } },
        book: { include: { category: true } },
      },
      orderBy: [{ loan: { dueDate: "asc" } }, { loanDetailId: "asc" }],
    });

    const rows = details.map((d) => {
      const { overdueDays, fineAmount } = calculateFine(d.loan.dueDate, today, policy.fineRatePerDay);
      return {
        loanDetailId: d.loanDetailId,
        loanId: d.loanId,
        memberName: d.loan.member.memberName,
        memberPhone: d.loan.member.phone,
        memberEmail: d.loan.member.email,
        bookTitle: d.book.title,
        isbn: d.book.isbn,
        categoryName: d.book.category.categoryName,
        staffUsername: d.loan.user.username,
        loanDate: formatIsoDateUtc(d.loan.loanDate),
        dueDate: formatIsoDateUtc(d.loan.dueDate),
        overdueDays,
        accruedFine: fineAmount,
        status: overdueDays > 0 ? "Overdue" : "Active",
      };
    });

    const overdueRows = rows.filter((r) => r.overdueDays > 0);
    const totalAccruedFines = Math.round(rows.reduce((sum, r) => sum + r.accruedFine, 0) * 100) / 100;

    return {
      type: "loans" as const,
      generatedAt: new Date().toISOString(),
      policy,
      metrics: {
        activeItems: rows.length,
        overdueItems: overdueRows.length,
        onTimeItems: rows.length - overdueRows.length,
        totalAccruedFines,
      },
      rows,
      csv: buildCsv(
        ["LoanID", "ItemID", "Member", "Phone", "Email", "Book", "ISBN", "Category", "LoanDate", "DueDate", "OverdueDays", "AccruedFine", "Status"],
        rows.map((r) => [r.loanId, r.loanDetailId, r.memberName, r.memberPhone, r.memberEmail, r.bookTitle, r.isbn, r.categoryName, r.loanDate, r.dueDate, r.overdueDays, r.accruedFine.toFixed(2), r.status])
      ),
    };
  }

  if (filter.type === "fines") {
    const returned = await prisma.loanDetail.findMany({
      where: {
        returnDate: { not: null, ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) },
        ...(filter.categoryId ? { book: { categoryId: filter.categoryId } } : {}),
      },
      include: {
        loan: { include: { member: true, user: { select: { username: true } } } },
        book: { include: { category: true } },
      },
      orderBy: [{ returnDate: "desc" }, { loanDetailId: "desc" }],
    });

    const rows = returned.map((d) => {
      const fine = Number(d.fineAmount);
      const returnDt = d.returnDate!;
      const { overdueDays } = calculateFine(d.loan.dueDate, returnDt, policy.fineRatePerDay);
      return {
        loanDetailId: d.loanDetailId,
        loanId: d.loanId,
        memberName: d.loan.member.memberName,
        bookTitle: d.book.title,
        isbn: d.book.isbn,
        categoryName: d.book.category.categoryName,
        loanDate: formatIsoDateUtc(d.loan.loanDate),
        dueDate: formatIsoDateUtc(d.loan.dueDate),
        returnDate: formatIsoDateUtc(returnDt),
        overdueDays,
        fineAmount: fine,
        outcome: fine > 0 ? "Returned Late" : "Returned On Time",
      };
    });

    const totalFinesCollected = Math.round(rows.reduce((sum, r) => sum + r.fineAmount, 0) * 100) / 100;
    const lateReturns = rows.filter((r) => r.fineAmount > 0).length;

    return {
      type: "fines" as const,
      generatedAt: new Date().toISOString(),
      policy,
      metrics: {
        totalReturns: rows.length,
        onTimeReturns: rows.length - lateReturns,
        lateReturns,
        totalFinesCollected,
      },
      rows,
      csv: buildCsv(
        ["LoanID", "Member", "Book", "ISBN", "LoanDate", "DueDate", "ReturnDate", "OverdueDays", "FineAmount", "Outcome"],
        rows.map((r) => [r.loanId, r.memberName, r.bookTitle, r.isbn, r.loanDate, r.dueDate, r.returnDate, r.overdueDays, r.fineAmount.toFixed(2), r.outcome])
      ),
    };
  }

  const [books, members, loanDetails, categories] = await Promise.all([
    prisma.book.findMany({ include: { category: true, _count: { select: { loanDetails: true } } } }),
    prisma.member.findMany({ include: { loans: { include: { loanDetails: true } } } }),
    prisma.loanDetail.findMany({ include: { loan: true, book: { include: { category: true } } } }),
    prisma.category.findMany({ include: { books: true }, orderBy: { categoryName: "asc" } }),
  ]);

  const categoryBreakdown = categories.map((c) => {
    const titles = c.books.length;
    const totalCopies = c.books.reduce((s, b) => s + b.totalCopies, 0);
    const availableCopies = c.books.reduce((s, b) => s + b.availableCopies, 0);
    const borrowEvents = loanDetails.filter((d) => d.book.categoryId === c.categoryId).length;
    return {
      categoryId: c.categoryId,
      categoryName: c.categoryName,
      titles,
      totalCopies,
      availableCopies,
      checkedOutCopies: totalCopies - availableCopies,
      borrowEvents,
    };
  });

  const topBooks = [...books]
    .sort((a, b) => b._count.loanDetails - a._count.loanDetails)
    .slice(0, 8)
    .map((b) => ({
      bookId: b.bookId,
      title: b.title,
      author: b.author,
      categoryName: b.category.categoryName,
      borrowCount: b._count.loanDetails,
      availableCopies: b.availableCopies,
      totalCopies: b.totalCopies,
    }));

  const topMembers = members
    .map((m) => {
      const allItems = m.loans.flatMap((l) => l.loanDetails);
      return {
        memberId: m.memberId,
        memberName: m.memberName,
        status: m.status,
        totalBorrows: allItems.length,
        activeBorrows: allItems.filter((i) => i.returnDate === null).length,
        totalFines: Math.round(allItems.reduce((s, i) => s + Number(i.fineAmount), 0) * 100) / 100,
      };
    })
    .sort((a, b) => b.totalBorrows - a.totalBorrows)
    .slice(0, 8);

  const totalCollectedFines = Math.round(loanDetails.reduce((s, d) => s + Number(d.fineAmount), 0) * 100) / 100;

  return {
    type: "summary" as const,
    generatedAt: new Date().toISOString(),
    policy,
    metrics: {
      totalTitles: books.length,
      totalMembers: members.length,
      activeMembers: members.filter((m) => m.status === "active").length,
      totalLoanItems: loanDetails.length,
      totalCollectedFines,
    },
    categoryBreakdown,
    topBooks,
    topMembers,
    csv: buildCsv(
      ["Category", "Titles", "TotalCopies", "AvailableCopies", "CheckedOutCopies", "TotalBorrowEvents"],
      categoryBreakdown.map((c) => [c.categoryName, c.titles, c.totalCopies, c.availableCopies, c.checkedOutCopies, c.borrowEvents])
    ),
  };
}
