import Link from "next/link";
import { ArrowRight, PackageOpen, FileBarChart2, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import {
  calculateFine,
  formatIsoDateUtc,
  toUtcDayStart,
} from "@/lib/domain/circulation";
import { formatCurrency, formatDisplayDate, formatLoanCode } from "@/lib/domain/format";
import { PageHeader } from "@/components/ds/PageHeader";
import { Button } from "@/components/ds/Button";
import { Card, CardHeader } from "@/components/ds/Card";
import { MetricStrip } from "@/components/ds/MetricStrip";
import { Badge } from "@/components/ds/Badge";
import { CopyMeter } from "@/components/ds/CopyMeter";
import { getCategoryColor, MemberAvatar } from "@/components/ds/VisualIdentity";

export const metadata = {
  title: "Overview",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await requireSession();
  const policy = await getLibraryPolicy();
  const today = toUtcDayStart(new Date());

  const [books, categories, members, openDetails, recentDetails] = await Promise.all([
    prisma.book.findMany({
      include: { category: true },
      orderBy: { availableCopies: "asc" },
    }),
    prisma.category.findMany({
      include: { books: true },
      orderBy: { categoryName: "asc" },
    }),
    prisma.member.findMany({
      select: { memberId: true, status: true },
    }),
    prisma.loanDetail.findMany({
      where: { returnDate: null },
      include: {
        loan: {
          include: {
            member: true,
            user: { select: { username: true } },
          },
        },
        book: true,
      },
      orderBy: [{ loan: { dueDate: "asc" } }, { loanDetailId: "asc" }],
    }),
    prisma.loanDetail.findMany({
      include: {
        loan: {
          include: {
            member: true,
            user: { select: { username: true } },
          },
        },
        book: true,
      },
      orderBy: [{ loanDetailId: "desc" }],
      take: 7,
    }),
  ]);

  const totalTitles = books.length;
  const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);
  const availableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0);
  const shelfPct = totalCopies > 0 ? Math.round((availableCopies / totalCopies) * 100) : 0;

  const activeLoansCount = openDetails.length;
  const dueTodayCount = openDetails.filter(
    (d) => toUtcDayStart(d.loan.dueDate).getTime() === today.getTime()
  ).length;

  const attentionItems = openDetails
    .map((d) => {
      const calc = calculateFine(d.loan.dueDate, today, policy.fineRatePerDay);
      const isDueToday = toUtcDayStart(d.loan.dueDate).getTime() === today.getTime();
      return {
        ...d,
        overdueDays: calc.overdueDays,
        accruedFine: calc.fineAmount,
        isDueToday,
      };
    })
    .filter((d) => d.overdueDays > 0 || d.isDueToday);

  const overdueCount = attentionItems.filter((i) => i.overdueDays > 0).length;
  const accruedFinesTotal =
    Math.round(attentionItems.reduce((sum, i) => sum + i.accruedFine, 0) * 100) / 100;

  const activeMembers = members.filter((m) => m.status === "active").length;
  const lowStockBooks = books.filter((b) => b.availableCopies <= 1).slice(0, 6);

  const categoryStats = categories
    .map((c) => {
      const copies = c.books.reduce((s, b) => s + b.totalCopies, 0);
      const avail = c.books.reduce((s, b) => s + b.availableCopies, 0);
      return {
        categoryId: c.categoryId,
        categoryName: c.categoryName,
        titles: c.books.length,
        totalCopies: copies,
        availableCopies: avail,
      };
    })
    .sort((a, b) => b.totalCopies - a.totalCopies);

  return (
    <div>
      <PageHeader
        title="Circulation overview"
        description={`${session.username} (${session.role}) · ${policy.loanPeriodDays}-day loan term · ${formatCurrency(policy.fineRatePerDay)}/day overdue fine`}
        actions={
          <Link href="/reports">
            <Button variant="secondary" size="sm" icon={<FileBarChart2 className="h-4 w-4" />}>
              View reports
            </Button>
          </Link>
        }
      />

      {/* Unified Architectural Operational Metric Strip */}
      <MetricStrip
        items={[
          {
            label: "Copies on shelf",
            value: `${availableCopies}/${totalCopies}`,
            detail: `${shelfPct}% available across ${totalTitles} titles`,
            progress: shelfPct,
            tone: "default",
            href: "/books",
          },
          {
            label: "Active loans",
            value: activeLoansCount,
            detail:
              dueTodayCount > 0
                ? `${dueTodayCount} copy(ies) due back today`
                : "All active copies tracked",
            tone: "info",
            href: "/loans?mode=return",
          },
          {
            label: "Overdue copies",
            value: overdueCount,
            detail:
              overdueCount > 0
                ? `${formatCurrency(accruedFinesTotal)} accrued fines pending`
                : "No overdue copies right now",
            tone: overdueCount > 0 ? "danger" : "ok",
            href: "/loans?mode=return",
          },
          {
            label: "Eligible members",
            value: activeMembers,
            detail: `${members.length} registered (${members.length - activeMembers} inactive)`,
            tone: "ok",
            href: "/members",
          },
        ]}
      />

      {/* Asymmetric 8 / 4 Operational Layout */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Primary Workstream (8 cols) */}
        <div className="xl:col-span-8 space-y-6">
          <Card padding="none">
            <CardHeader
              title="Overdue & due-today queue"
              description="Priority copies requiring desk check-in or borrower follow-up."
              action={
                <Link
                  href="/loans?mode=return"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
                >
                  Open return desk
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            {attentionItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-status-ok-bg text-status-ok-ink">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-medium text-ink-primary">
                  Queue clear
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  All checked-out books are currently within their due window.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                      <th className="px-4 py-2.5">Book &amp; Borrower</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">Due &amp; Status</th>
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">Fine</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {attentionItems.slice(0, 6).map((item) => (
                      <tr
                        key={item.loanDetailId}
                        className="group hover:bg-surface-hover transition-colors"
                      >
                        <td className="px-4 py-3 max-w-[260px]">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <MemberAvatar name={item.loan.member.memberName} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate font-medium text-ink-primary leading-snug">
                                {item.book.title}
                              </div>
                              <div className="mt-0.5 truncate text-xs text-ink-muted">
                                {item.loan.member.memberName} ·{" "}
                                <span className="font-mono">
                                  {formatLoanCode(item.loanId)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div>
                            {item.overdueDays > 0 ? (
                              <Badge tone="danger" dot>
                                {item.overdueDays}d overdue
                              </Badge>
                            ) : (
                              <Badge tone="warn" dot>
                                Due today
                              </Badge>
                            )}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                            Due {formatDisplayDate(item.loan.dueDate)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                          <span
                            className={
                              item.accruedFine > 0
                                ? "text-status-danger-ink"
                                : "text-ink-muted font-normal"
                            }
                          >
                            {formatCurrency(item.accruedFine)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <Link
                            href={`/loans?mode=return&detailId=${item.loanDetailId}`}
                            className="inline-flex items-center rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-primary hover:border-brand hover:bg-brand-soft/40 hover:text-brand transition-colors"
                          >
                            Check in
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card padding="none">
            <CardHeader
              title="Recent circulation ledger"
              description="Latest borrow and return entries across staff sessions."
              action={
                <Link
                  href="/loans?mode=ledger"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
                >
                  View all records
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                    <th className="px-5 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Book</th>
                    <th className="px-4 py-2.5">Event</th>
                    <th className="px-5 py-2.5 text-right">Fine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {recentDetails.map((d) => {
                    const returned = d.returnDate !== null;
                    const fine = Number(d.fineAmount);
                    const dateVal = returned ? d.returnDate! : d.loan.loanDate;
                    return (
                      <tr
                        key={d.loanDetailId}
                        className="hover:bg-surface-hover transition-colors"
                      >
                        <td className="px-5 py-3 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                          {formatIsoDateUtc(dateVal)}
                        </td>
                        <td className="px-4 py-3 text-[13px] font-medium text-ink-primary whitespace-nowrap">
                          {d.loan.member.memberName}
                        </td>
                        <td className="px-4 py-3 text-[13px] text-ink-secondary max-w-[260px] truncate">
                          {d.book.title}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge tone={returned ? "ok" : "info"} dot>
                            {returned ? "Returned" : "Borrowed"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                          {fine > 0 ? (
                            <span className="font-medium text-status-danger-ink">
                              {formatCurrency(fine)}
                            </span>
                          ) : (
                            <span className="text-ink-muted">$0.00</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Catalog Insight Rail (4 cols) */}
        <div className="xl:col-span-4 space-y-6">
          <Card padding="none">
            <CardHeader
              title="Shelf capacity by category"
              description="Available copies versus total holdings."
            />
            <div className="divide-y divide-border-subtle px-5">
              {categoryStats.map((cat) => {
                const availPct =
                  cat.totalCopies > 0
                    ? Math.round((cat.availableCopies / cat.totalCopies) * 100)
                    : 0;
                const swatch = getCategoryColor(cat.categoryName);
                return (
                  <div key={cat.categoryId} className="py-3.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="flex items-center gap-2 font-medium text-ink-primary min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{cat.categoryName}</span>
                        <span className="text-xs font-normal text-ink-muted shrink-0">
                          {cat.titles}
                        </span>
                      </span>
                      <span className="font-mono text-xs tabular-nums text-ink-secondary shrink-0">
                        <strong className="text-ink-primary">{cat.availableCopies}</strong>/
                        {cat.totalCopies}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${availPct}%`, backgroundColor: swatch }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card padding="none">
            <CardHeader
              title="Restock watchlist"
              description="Titles with 1 or 0 copies remaining."
              action={
                <Link
                  href="/books"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover"
                >
                  Catalog
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            {lowStockBooks.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                <PackageOpen className="h-6 w-6 text-ink-muted" />
                <p className="mt-2 text-xs text-ink-muted">
                  All titles currently have 2 or more copies on shelf.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-subtle px-5">
                {lowStockBooks.map((book) => (
                  <div
                    key={book.bookId}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/books?q=${encodeURIComponent(book.isbn)}`}
                        className="block truncate text-[13px] font-medium text-ink-primary hover:text-brand"
                      >
                        {book.title}
                      </Link>
                      <div className="truncate text-xs text-ink-muted">
                        {book.category.categoryName} ·{" "}
                        <span className="font-mono">{book.isbn}</span>
                      </div>
                    </div>
                    <CopyMeter
                      available={book.availableCopies}
                      total={book.totalCopies}
                      compact
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
