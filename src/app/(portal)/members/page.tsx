import * as React from "react";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { MembersClient } from "@/features/members/MembersClient";

export const metadata = {
  title: "Members",
};

export const dynamic = "force-dynamic";

export default async function MembersPage() {
  await requireSession();

  const members = await prisma.member.findMany({
    include: {
      loans: {
        include: { loanDetails: true },
      },
    },
    orderBy: { memberName: "asc" },
  });

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

  const rows = members.map((m) => {
    const allItems = m.loans.flatMap((l) =>
      l.loanDetails.map((d) => ({ ...d, dueDate: l.dueDate }))
    );
    return {
      memberId: m.memberId,
      memberName: m.memberName,
      phone: m.phone,
      email: m.email,
      status: m.status,
      activeLoans: allItems.filter((i) => i.returnDate === null).length,
      overdueLoans: allItems.filter(
        (i) => i.returnDate === null && i.dueDate.getTime() < todayUtc
      ).length,
      totalBorrows: allItems.length,
      totalFines:
        Math.round(
          allItems.reduce((sum, i) => sum + Number(i.fineAmount), 0) * 100
        ) / 100,
    };
  });

  return (
    <React.Suspense fallback={null}>
      <MembersClient initialMembers={rows} />
    </React.Suspense>
  );
}
