import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { generateReport } from "@/lib/domain/reports";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { ReportsClient } from "@/features/reports/ReportsClient";

export const metadata = {
  title: "Reports",
};

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await requireSession();
  const [initialReport, categories, policy] = await Promise.all([
    generateReport({ type: "inventory" }),
    prisma.category.findMany({ orderBy: { categoryName: "asc" } }),
    getLibraryPolicy(),
  ]);

  return (
    <ReportsClient
      initialReport={initialReport}
      categories={categories}
      generatedBy={session.username}
      libraryName={policy.libraryName}
    />
  );
}
