import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";
import {
  calculateDueDate,
  calculateFine,
  calculateOverdueDays,
  formatIsoDateUtc,
  parseIsoDateUtc,
} from "@/lib/domain/circulation";
import { createBookSchema } from "@/lib/domain/validators";

describe("Domain Rules & Security Primitives", () => {
  it("hashes and verifies passwords with unique salts", () => {
    const h1 = hashPassword("admin123");
    const h2 = hashPassword("admin123");
    expect(h1).not.toBe(h2);
    expect(verifyPassword("admin123", h1)).toBe(true);
    expect(verifyPassword("wrongpass", h1)).toBe(false);
  });

  it("signs and verifies JWT session payloads cleanly", async () => {
    const token = await signSessionToken({
      userId: 1,
      username: "admin",
      role: "Admin",
    });
    const verified = await verifySessionToken(token);
    expect(verified).toEqual({ userId: 1, username: "admin", role: "Admin" });
    expect(await verifySessionToken("invalid.token.value")).toBeNull();
  });

  it("computes DueDate = LoanDate + loan period accurately", () => {
    const loanDate = parseIsoDateUtc("2026-04-28");
    const dueDate = calculateDueDate(loanDate, 7);
    expect(formatIsoDateUtc(dueDate)).toBe("2026-05-05");
  });

  it("computes zero fine on or before due date and exact daily fine when overdue", () => {
    const due = parseIsoDateUtc("2026-05-05");
    expect(calculateOverdueDays(due, parseIsoDateUtc("2026-05-03"))).toBe(0);
    expect(calculateOverdueDays(due, parseIsoDateUtc("2026-05-05"))).toBe(0);
    expect(calculateFine(due, parseIsoDateUtc("2026-05-05"), 0.5)).toEqual({
      overdueDays: 0,
      fineAmount: 0,
    });
    expect(calculateFine(due, parseIsoDateUtc("2026-05-10"), 0.5)).toEqual({
      overdueDays: 5,
      fineAmount: 2.5,
    });
  });

  it("rejects book payloads where availableCopies exceeds totalCopies", () => {
    const bad = createBookSchema.safeParse({
      title: "Invalid Book",
      author: "Author",
      isbn: "978-0000000001",
      categoryId: 1,
      totalCopies: 3,
      availableCopies: 5,
    });
    expect(bad.success).toBe(false);
  });
});
