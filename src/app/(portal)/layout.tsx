import * as React from "react";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { toUtcDayStart } from "@/lib/domain/circulation";
import { AppShell } from "@/components/layout/AppShell";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  const today = toUtcDayStart(new Date());

  const [policy, overdueCount] = await Promise.all([
    getLibraryPolicy(),
    prisma.loanDetail.count({
      where: {
        returnDate: null,
        loan: {
          dueDate: { lt: today },
        },
      },
    }),
  ]);

  return (
    <AppShell
      session={session}
      libraryName={policy.libraryName}
      overdueCount={overdueCount}
    >
      {children}
    </AppShell>
  );
}
