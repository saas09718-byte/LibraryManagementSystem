import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { SettingsClient } from "@/features/settings/SettingsClient";

export const metadata = {
  title: "Settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireSession();
  const policy = await getLibraryPolicy();

  const users =
    session.role === "Admin"
      ? await prisma.user.findMany({
          select: {
            userId: true,
            username: true,
            role: true,
            _count: { select: { loans: true } },
          },
          orderBy: [{ role: "asc" }, { username: "asc" }],
        })
      : [];

  return (
    <SettingsClient
      initialPolicy={policy}
      initialUsers={users.map((u) => ({
        userId: u.userId,
        username: u.username,
        role: u.role,
        processedLoans: u._count.loans,
      }))}
      session={session}
    />
  );
}
