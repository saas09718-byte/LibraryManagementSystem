import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { describe, it, expect, beforeAll, afterAll } from "vitest";

const TEST_DB_FILE = path.resolve(process.cwd(), "prisma", "test.db");
const TEST_DB_URL = `file:${TEST_DB_FILE}`;

// Point Prisma singleton to isolated test SQLite DB BEFORE importing DB modules
process.env.DATABASE_URL = TEST_DB_URL;

import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { authenticateCredentials, signSessionToken, verifySessionToken } from "@/lib/auth/session";
import { borrowBooks, returnBookItem, DomainError } from "@/lib/domain/circulation";
import { generateReport } from "@/lib/domain/reports";

let adminId: number;
let techCategoryId: number;
let activeMemberId: number;
let inactiveMemberId: number;
let fiveCopyBookId: number;
let zeroCopyBookId: number;

function applyMigrationsToFreshTestDb(dbPath: string) {
  const migrationsRoot = path.resolve(process.cwd(), "prisma", "migrations");
  const migrationDirs = fs
    .readdirSync(migrationsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const db = new Database(dbPath);
  try {
    db.pragma("foreign_keys = ON");
    for (const dir of migrationDirs) {
      const sqlFile = path.join(migrationsRoot, dir, "migration.sql");
      if (fs.existsSync(sqlFile)) {
        db.exec(fs.readFileSync(sqlFile, "utf8"));
      }
    }
  } finally {
    db.close();
  }
}

beforeAll(async () => {
  if (fs.existsSync(TEST_DB_FILE)) {
    fs.unlinkSync(TEST_DB_FILE);
  }

  applyMigrationsToFreshTestDb(TEST_DB_FILE);

  const admin = await prisma.user.create({
    data: {
      username: "admin",
      passwordHash: hashPassword("admin123"),
      role: "Admin",
    },
  });
  adminId = admin.userId;

  const tech = await prisma.category.create({
    data: { categoryName: "Technology" },
  });
  techCategoryId = tech.categoryId;

  const activeMember = await prisma.member.create({
    data: {
      memberName: "Sokha Chan",
      phone: "012-482-910",
      email: "sokha@test.edu",
      status: "active",
    },
  });
  activeMemberId = activeMember.memberId;

  const inactiveMember = await prisma.member.create({
    data: {
      memberName: "Inactive Student",
      phone: "010-000-000",
      email: "inactive@test.edu",
      status: "inactive",
    },
  });
  inactiveMemberId = inactiveMember.memberId;

  const fiveCopy = await prisma.book.create({
    data: {
      title: "Clean Code",
      author: "Robert C. Martin",
      isbn: "978-0132350884",
      categoryId: techCategoryId,
      totalCopies: 5,
      availableCopies: 5,
    },
  });
  fiveCopyBookId = fiveCopy.bookId;

  const zeroCopy = await prisma.book.create({
    data: {
      title: "Introduction to Algorithms",
      author: "Thomas H. Cormen",
      isbn: "978-0262046305",
      categoryId: techCategoryId,
      totalCopies: 2,
      availableCopies: 0,
    },
  });
  zeroCopyBookId = zeroCopy.bookId;
});

afterAll(async () => {
  await prisma.$disconnect();
  if (fs.existsSync(TEST_DB_FILE)) {
    fs.unlinkSync(TEST_DB_FILE);
  }
});

describe("PDF Specification Test Cases (TC01–TC10)", () => {
  it("TC01: Valid login authenticates staff and creates verifiable session", async () => {
    const session = await authenticateCredentials("admin", "admin123");
    expect(session).not.toBeNull();
    expect(session?.username).toBe("admin");
    expect(session?.role).toBe("Admin");

    const token = await signSessionToken(session!);
    const decoded = await verifySessionToken(token);
    expect(decoded?.userId).toBe(adminId);
  });

  it("TC02: Invalid login denies access", async () => {
    expect(await authenticateCredentials("admin", "wrong-password")).toBeNull();
    expect(await authenticateCredentials("unknown-user", "admin123")).toBeNull();
  });

  it("TC03: Add book saves record and makes it searchable", async () => {
    const created = await prisma.book.create({
      data: {
        title: "Designing Data-Intensive Applications",
        author: "Martin Kleppmann",
        isbn: "978-1449373320",
        categoryId: techCategoryId,
        totalCopies: 3,
        availableCopies: 3,
      },
    });
    expect(created.bookId).toBeGreaterThan(0);

    const found = await prisma.book.findMany({
      where: {
        OR: [
          { title: { contains: "Data-Intensive" } },
          { isbn: { contains: "978-1449373320" } },
        ],
      },
    });
    expect(found).toHaveLength(1);
    expect(found[0].isbn).toBe("978-1449373320");
  });

  it("TC04 & TC10: Borrow available book (5 copies -> 4 copies) saves loan & decrements AvailableCopies", async () => {
    const loan = await borrowBooks({
      userId: adminId,
      memberId: activeMemberId,
      bookIds: [fiveCopyBookId],
      loanDate: "2026-05-01",
      dueDate: "2026-05-08",
    });

    expect(loan.loanId).toBeGreaterThan(0);
    expect(loan.loanDetails).toHaveLength(1);

    const updatedBook = await prisma.book.findUniqueOrThrow({
      where: { bookId: fiveCopyBookId },
    });
    expect(updatedBook.availableCopies).toBe(4);
  });

  it("TC05: Borrow unavailable book (AvailableCopies = 0) or inactive member is rejected", async () => {
    await expect(
      borrowBooks({
        userId: adminId,
        memberId: activeMemberId,
        bookIds: [zeroCopyBookId],
        loanDate: "2026-05-01",
      })
    ).rejects.toThrow(DomainError);

    await expect(
      borrowBooks({
        userId: adminId,
        memberId: inactiveMemberId,
        bookIds: [fiveCopyBookId],
        loanDate: "2026-05-01",
      })
    ).rejects.toThrow(/inactive/i);

    // Ensure stock was untouched after failed attempts
    const book = await prisma.book.findUniqueOrThrow({
      where: { bookId: fiveCopyBookId },
    });
    expect(book.availableCopies).toBe(4);
  });

  it("TC06: Return on time (ReturnDate <= DueDate) saves return with $0 fine and increments copies", async () => {
    const openDetail = await prisma.loanDetail.findFirstOrThrow({
      where: { bookId: fiveCopyBookId, returnDate: null },
    });

    const result = await returnBookItem({
      loanDetailId: openDetail.loanDetailId,
      returnDate: "2026-05-07", // 1 day before 2026-05-08 due date
      fineRateOverride: 0.5,
    });

    expect(result.overdueDays).toBe(0);
    expect(result.fineAmount).toBe(0);
    expect(result.book.availableCopies).toBe(5);

    // Returning the same item a second time must be rejected
    await expect(
      returnBookItem({
        loanDetailId: openDetail.loanDetailId,
        returnDate: "2026-05-07",
      })
    ).rejects.toThrow(/already been returned/i);
  });

  it("TC07: Return late (ReturnDate > DueDate) computes Fine = overdueDays * fineRate and restores copy", async () => {
    const loan = await borrowBooks({
      userId: adminId,
      memberId: activeMemberId,
      bookIds: [fiveCopyBookId],
      loanDate: "2026-05-01",
      dueDate: "2026-05-08",
    });

    const detailId = loan.loanDetails[0].loanDetailId;

    const result = await returnBookItem({
      loanDetailId: detailId,
      returnDate: "2026-05-12", // 4 days overdue
      fineRateOverride: 0.5,
    });

    expect(result.overdueDays).toBe(4);
    expect(result.fineAmount).toBe(2.0);
    expect(Number(result.detail.fineAmount)).toBe(2.0);
    expect(result.book.availableCopies).toBe(5);
  });

  it("TC08: Search book by title or ISBN returns matching catalog results", async () => {
    const byTitle = await prisma.book.findMany({
      where: { title: { contains: "Clean" } },
    });
    expect(byTitle.some((b) => b.bookId === fiveCopyBookId)).toBe(true);

    const byIsbn = await prisma.book.findMany({
      where: { isbn: { contains: "978-0262046305" } },
    });
    expect(byIsbn).toHaveLength(1);
    expect(byIsbn[0].title).toBe("Introduction to Algorithms");
  });

  it("TC09: Generate report returns structured data and valid CSV across all report types", async () => {
    const inventoryReport = await generateReport({ type: "inventory" });
    expect(inventoryReport.metrics.totalTitles).toBeGreaterThanOrEqual(3);
    expect(inventoryReport.csv).toContain("BookID,Title,Author,ISBN");
    expect(inventoryReport.csv).toContain("Clean Code");

    const finesReport = await generateReport({ type: "fines" });
    expect(finesReport.metrics.totalReturns).toBe(2);
    expect(finesReport.metrics.totalFinesCollected).toBe(2.0);

    const summaryReport = await generateReport({ type: "summary" });
    expect(summaryReport.metrics.totalCollectedFines).toBe(2.0);
  });
});
