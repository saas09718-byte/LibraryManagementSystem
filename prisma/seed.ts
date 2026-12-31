import "dotenv/config";
import { createPrismaClient } from "../src/lib/db/prisma";
import { hashPassword } from "../src/lib/auth/password";
import { getLibraryPolicy } from "../src/lib/domain/policy";

function utcDaysFromToday(offsetDays: number): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offsetDays)
  );
}

async function main() {
  const prisma = createPrismaClient();

  try {
    const admin = await prisma.user.upsert({
      where: { username: "admin" },
      update: {},
      create: {
        username: "admin",
        passwordHash: hashPassword("admin123"),
        role: "Admin",
      },
    });

    const librarian = await prisma.user.upsert({
      where: { username: "librarian" },
      update: {},
      create: {
        username: "librarian",
        passwordHash: hashPassword("librarian123"),
        role: "Librarian",
      },
    });

    const categoryNames = [
      "Fiction",
      "Technology",
      "Non-Fiction",
      "Self-Help",
      "Science",
      "History",
    ];

    const categories: Record<string, number> = {};
    for (const categoryName of categoryNames) {
      const cat = await prisma.category.upsert({
        where: { categoryName },
        update: {},
        create: { categoryName },
      });
      categories[categoryName] = cat.categoryId;
    }

    const booksSeed = [
      { title: "The Great Gatsby", author: "F. Scott Fitzgerald", isbn: "978-0743273565", category: "Fiction", totalCopies: 6, availableCopies: 5 },
      { title: "1984", author: "George Orwell", isbn: "978-0451524935", category: "Fiction", totalCopies: 4, availableCopies: 3 },
      { title: "Clean Code", author: "Robert C. Martin", isbn: "978-0132350884", category: "Technology", totalCopies: 9, availableCopies: 8 },
      { title: "Design Patterns", author: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides", isbn: "978-0201633610", category: "Technology", totalCopies: 7, availableCopies: 6 },
      { title: "Sapiens: A Brief History of Humankind", author: "Yuval Noah Harari", isbn: "978-0062316097", category: "Non-Fiction", totalCopies: 5, availableCopies: 4 },
      { title: "Atomic Habits", author: "James Clear", isbn: "978-0735211292", category: "Self-Help", totalCopies: 7, availableCopies: 7 },
      { title: "Designing Data-Intensive Applications", author: "Martin Kleppmann", isbn: "978-1449373320", category: "Technology", totalCopies: 2, availableCopies: 1 },
      { title: "Introduction to Algorithms", author: "Thomas H. Cormen", isbn: "978-0262046305", category: "Technology", totalCopies: 2, availableCopies: 0 },
      { title: "A Brief History of Time", author: "Stephen Hawking", isbn: "978-0553380163", category: "Science", totalCopies: 4, availableCopies: 3 },
      { title: "The Selfish Gene", author: "Richard Dawkins", isbn: "978-0198788607", category: "Science", totalCopies: 3, availableCopies: 3 },
      { title: "Deep Work", author: "Cal Newport", isbn: "978-1455586691", category: "Self-Help", totalCopies: 5, availableCopies: 4 },
      { title: "The Pragmatic Programmer", author: "David Thomas, Andrew Hunt", isbn: "978-0135957059", category: "Technology", totalCopies: 4, availableCopies: 3 },
      { title: "Guns, Germs, and Steel", author: "Jared Diamond", isbn: "978-0393317558", category: "History", totalCopies: 3, availableCopies: 2 },
      { title: "To Kill a Mockingbird", author: "Harper Lee", isbn: "978-0060935467", category: "Fiction", totalCopies: 5, availableCopies: 5 },
    ];

    const booksByIsbn: Record<string, number> = {};
    for (const item of booksSeed) {
      const book = await prisma.book.upsert({
        where: { isbn: item.isbn },
        update: {},
        create: {
          title: item.title,
          author: item.author,
          isbn: item.isbn,
          categoryId: categories[item.category],
          totalCopies: item.totalCopies,
          availableCopies: item.availableCopies,
        },
      });
      booksByIsbn[item.isbn] = book.bookId;
    }

    const existingMemberCount = await prisma.member.count();
    let members: Array<{ memberId: number; email: string }> = [];

    if (existingMemberCount === 0) {
      const membersSeed = [
        { memberName: "Sokha Chan", phone: "012-482-910", email: "sokha.chan@setec.edu.kh", status: "active" },
        { memberName: "Dara Visal", phone: "017-839-204", email: "dara.visal@setec.edu.kh", status: "active" },
        { memberName: "Sophea Lim", phone: "089-612-773", email: "sophea.lim@setec.edu.kh", status: "active" },
        { memberName: "John Doe", phone: "010-224-518", email: "john.doe@student.edu", status: "active" },
        { memberName: "Sarah Lee", phone: "092-740-118", email: "sarah.lee@student.edu", status: "active" },
        { memberName: "Emily Carter", phone: "086-551-903", email: "emily.carter@student.edu", status: "active" },
        { memberName: "Mike Johnson", phone: "077-309-442", email: "mike.johnson@student.edu", status: "inactive" },
        { memberName: "Vannak Pich", phone: "096-818-221", email: "vannak.pich@setec.edu.kh", status: "inactive" },
      ];
      for (const m of membersSeed) {
        const created = await prisma.member.create({ data: m });
        members.push({ memberId: created.memberId, email: created.email });
      }
    } else {
      members = await prisma.member.findMany({ select: { memberId: true, email: true } });
    }

    const memberId = (email: string) => {
      const found = members.find((m) => m.email === email);
      if (!found) throw new Error(`Missing seeded member ${email}`);
      return found.memberId;
    };

    const existingLoanCount = await prisma.loan.count();
    if (existingLoanCount === 0) {
      await prisma.loan.create({
        data: {
          userId: librarian.userId,
          memberId: memberId("sokha.chan@setec.edu.kh"),
          loanDate: utcDaysFromToday(-12),
          dueDate: utcDaysFromToday(-5),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0262046305"], fineAmount: 0 },
              { bookId: booksByIsbn["978-0743273565"], fineAmount: 0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: librarian.userId,
          memberId: memberId("john.doe@student.edu"),
          loanDate: utcDaysFromToday(-10),
          dueDate: utcDaysFromToday(-3),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0262046305"], fineAmount: 0 },
              { bookId: booksByIsbn["978-0451524935"], fineAmount: 0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: admin.userId,
          memberId: memberId("dara.visal@setec.edu.kh"),
          loanDate: utcDaysFromToday(-7),
          dueDate: utcDaysFromToday(0),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-1449373320"], fineAmount: 0 },
              { bookId: booksByIsbn["978-0132350884"], fineAmount: 0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: librarian.userId,
          memberId: memberId("sophea.lim@setec.edu.kh"),
          loanDate: utcDaysFromToday(-3),
          dueDate: utcDaysFromToday(4),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0201633610"], fineAmount: 0 },
              { bookId: booksByIsbn["978-0062316097"], fineAmount: 0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: librarian.userId,
          memberId: memberId("emily.carter@student.edu"),
          loanDate: utcDaysFromToday(-1),
          dueDate: utcDaysFromToday(6),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0553380163"], fineAmount: 0 },
              { bookId: booksByIsbn["978-1455586691"], fineAmount: 0 },
              { bookId: booksByIsbn["978-0135957059"], fineAmount: 0 },
              { bookId: booksByIsbn["978-0393317558"], fineAmount: 0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: librarian.userId,
          memberId: memberId("sarah.lee@student.edu"),
          loanDate: utcDaysFromToday(-16),
          dueDate: utcDaysFromToday(-9),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0451524935"], returnDate: utcDaysFromToday(-10), fineAmount: 0 },
              { bookId: booksByIsbn["978-0735211292"], returnDate: utcDaysFromToday(-9), fineAmount: 0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: admin.userId,
          memberId: memberId("john.doe@student.edu"),
          loanDate: utcDaysFromToday(-21),
          dueDate: utcDaysFromToday(-14),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0743273565"], returnDate: utcDaysFromToday(-10), fineAmount: 2.0 },
            ],
          },
        },
      });
      await prisma.loan.create({
        data: {
          userId: librarian.userId,
          memberId: memberId("emily.carter@student.edu"),
          loanDate: utcDaysFromToday(-25),
          dueDate: utcDaysFromToday(-18),
          loanDetails: {
            create: [
              { bookId: booksByIsbn["978-0062316097"], returnDate: utcDaysFromToday(-12), fineAmount: 3.0 },
            ],
          },
        },
      });
    }

    // ── Demo member data ────────────────────────────────────────────────
    // Idempotent (keyed by e-mail). Gives the member portal and Members page
    // realistic variety: overdue + accruing fines, due-today, on-time history,
    // late-return fines, a brand-new member and an inactive one.
    // Demo members sign in with their e-mail and the password `member123`.
    const FINE_RATE = (await getLibraryPolicy()).fineRatePerDay;
    const clean = (n: number) => Math.round(n * 100) / 100;

    async function ensureMember(m: {
      memberName: string; phone: string; email: string; status: string;
    }) {
      const existing = await prisma.member.findFirst({ where: { email: m.email } });
      if (existing) return { member: existing, created: false };
      return { member: await prisma.member.create({ data: m }), created: true };
    }

    // loan helper: open copies decrement stock (when there is stock), returned copies don't.
    async function addLoan(
      memberRowId: number,
      userId: number,
      loanOffset: number,
      dueOffset: number,
      items: Array<{ isbn: string; returnedOffset?: number }>
    ) {
      const dueDate = utcDaysFromToday(dueOffset);
      await prisma.$transaction(async (tx) => {
        for (const it of items) {
          if (it.returnedOffset === undefined) {
            const b = await tx.book.findUniqueOrThrow({ where: { bookId: booksByIsbn[it.isbn] } });
            if (b.availableCopies < 1) throw new Error(`No stock left to seed loan of ${it.isbn}`);
            await tx.book.update({
              where: { bookId: b.bookId },
              data: { availableCopies: { decrement: 1 } },
            });
          }
        }
        await tx.loan.create({
          data: {
            userId,
            memberId: memberRowId,
            loanDate: utcDaysFromToday(loanOffset),
            dueDate,
            loanDetails: {
              create: items.map((it) => {
                if (it.returnedOffset === undefined) {
                  return { bookId: booksByIsbn[it.isbn], fineAmount: 0 };
                }
                const late = Math.max(0, it.returnedOffset - dueOffset);
                return {
                  bookId: booksByIsbn[it.isbn],
                  returnDate: utcDaysFromToday(it.returnedOffset),
                  fineAmount: clean(late * FINE_RATE),
                };
              }),
            },
          },
        });
      });
    }

    // Primary demo member (Sokha Chan already has an overdue loan from above):
    // add returned history once so her portal shows on-time and late returns.
    const sokha = members.find((m) => m.email === "sokha.chan@setec.edu.kh");
    if (sokha) {
      const hasHistory = await prisma.loanDetail.count({
        where: { loan: { memberId: sokha.memberId }, returnDate: { not: null } },
      });
      if (hasHistory === 0) {
        await addLoan(sokha.memberId, librarian.userId, -60, -53, [
          { isbn: "978-0735211292", returnedOffset: -54 },
          { isbn: "978-0060935467", returnedOffset: -55 },
        ]);
        await addLoan(sokha.memberId, admin.userId, -40, -33, [
          { isbn: "978-0135957059", returnedOffset: -29 }, // 4 days late
        ]);
      }
    }

    const chenda = await ensureMember({ memberName: "Chenda Rith", phone: "011-902-345", email: "chenda.rith@setec.edu.kh", status: "active" });
    if (chenda.created) {
      await addLoan(chenda.member.memberId, librarian.userId, -14, -7, [
        { isbn: "978-0132350884" }, // 7 days overdue, accruing
      ]);
      await addLoan(chenda.member.memberId, librarian.userId, -35, -28, [
        { isbn: "978-0198788607", returnedOffset: -29 },
      ]);
    }

    const rathana = await ensureMember({ memberName: "Rathana Sok", phone: "098-455-120", email: "rathana.sok@student.edu", status: "active" });
    if (rathana.created) {
      await addLoan(rathana.member.memberId, librarian.userId, -2, 5, [
        { isbn: "978-0553380163" },
        { isbn: "978-0198788607" },
      ]);
      await addLoan(rathana.member.memberId, admin.userId, -30, -23, [
        { isbn: "978-0743273565", returnedOffset: -20 }, // 3 days late
      ]);
    }

    const bopha = await ensureMember({ memberName: "Bopha Keo", phone: "085-731-662", email: "bopha.keo@student.edu", status: "active" });
    if (bopha.created) {
      await addLoan(bopha.member.memberId, librarian.userId, -9, -2, [
        { isbn: "978-0060935467" }, // 2 days overdue
        { isbn: "978-0735211292" },
      ]);
      await addLoan(bopha.member.memberId, librarian.userId, -50, -43, [
        { isbn: "978-0393317558", returnedOffset: -38 }, // 5 days late
      ]);
    }

    const kosal = await ensureMember({ memberName: "Kosal Heng", phone: "070-318-554", email: "kosal.heng@setec.edu.kh", status: "active" });
    if (kosal.created) {
      await addLoan(kosal.member.memberId, librarian.userId, -7, 0, [
        { isbn: "978-0060935467" }, // due today
        { isbn: "978-1455586691" },
      ]);
    }

    // Brand-new member with no history (shows the empty states).
    await ensureMember({ memberName: "Piseth Ngov", phone: "093-627-880", email: "piseth.ngov@student.edu", status: "active" });

    const lina = await ensureMember({ memberName: "Lina Chhorn", phone: "081-246-309", email: "lina.chhorn@student.edu", status: "inactive" });
    if (lina.created) {
      await addLoan(lina.member.memberId, admin.userId, -90, -83, [
        { isbn: "978-0451524935", returnedOffset: -80 }, // 3 days late
      ]);
    }

    console.log("Database seeded successfully.");
    console.log("  Admin login:     admin / admin123");
    console.log("  Librarian login: librarian / librarian123");
    console.log("  Demo member:     sokha.chan@setec.edu.kh / member123");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
