import { prisma } from "@/lib/db/prisma";
import { requireMemberSession } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { calculateFine, toUtcDayStart } from "@/lib/domain/circulation";
import {
  formatCurrency,
  formatDisplayDate,
  formatLoanCode,
  formatMemberCode,
} from "@/lib/domain/format";
import { PageHeader } from "@/components/ds/PageHeader";
import { Card, CardHeader } from "@/components/ds/Card";
import { MetricStrip } from "@/components/ds/MetricStrip";
import { Badge } from "@/components/ds/Badge";
import { EmptyState } from "@/components/ds/EmptyState";
import { CategoryTag } from "@/components/ds/VisualIdentity";
import { BookCheck, BookOpen } from "lucide-react";

export const metadata = {
  title: "My Account",
};

export const dynamic = "force-dynamic";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export default async function MemberHomePage() {
  const session = await requireMemberSession();
  const policy = await getLibraryPolicy();
  const today = toUtcDayStart(new Date());

  const [member, details] = await Promise.all([
    prisma.member.findUniqueOrThrow({ where: { memberId: session.memberId } }),
    prisma.loanDetail.findMany({
      where: { loan: { memberId: session.memberId } },
      include: { loan: true, book: { include: { category: true } } },
      orderBy: [{ loan: { loanDate: "desc" } }, { loanDetailId: "desc" }],
    }),
  ]);

  const open = details
    .filter((d) => d.returnDate === null)
    .map((d) => {
      const calc = calculateFine(d.loan.dueDate, today, policy.fineRatePerDay);
      const daysLeft = Math.round(
        (toUtcDayStart(d.loan.dueDate).getTime() - today.getTime()) / MS_PER_DAY
      );
      return { ...d, overdueDays: calc.overdueDays, accruedFine: calc.fineAmount, daysLeft };
    })
    .sort((a, b) => a.loan.dueDate.getTime() - b.loan.dueDate.getTime());

  const history = details.filter((d) => d.returnDate !== null);

  const overdueCount = open.filter((d) => d.overdueDays > 0).length;
  const dueSoonCount = open.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 3).length;
  const accrued = Math.round(open.reduce((s, d) => s + d.accruedFine, 0) * 100) / 100;
  const settled =
    Math.round(history.reduce((s, d) => s + Number(d.fineAmount), 0) * 100) / 100;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${member.memberName.split(" ")[0]}`}
        description={`${formatMemberCode(member.memberId)} · ${member.email} · ${policy.loanPeriodDays}-day loan term · ${formatCurrency(policy.fineRatePerDay)}/day late fine per copy`}
      />

      <MetricStrip
        items={[
          {
            label: "Books on loan",
            value: open.length,
            detail: open.length === 0 ? "Nothing borrowed right now" : `${dueSoonCount} due within 3 days`,
            tone: "info",
          },
          {
            label: "Overdue",
            value: overdueCount,
            detail: overdueCount > 0 ? "Please return these at the desk" : "You're all caught up",
            tone: overdueCount > 0 ? "danger" : "ok",
          },
          {
            label: "Fines accruing",
            value: formatCurrency(accrued),
            detail: accrued > 0 ? "Grows daily until returned" : "No open late fines",
            tone: accrued > 0 ? "warn" : "ok",
          },
          {
            label: "Fines recorded",
            value: formatCurrency(settled),
            detail: `Across ${history.length} returned ${history.length === 1 ? "copy" : "copies"}`,
            tone: "default",
          },
        ]}
      />

      <div className="mt-6 space-y-6">
        <Card padding="none">
          <CardHeader
            title="Currently borrowed"
            description="Return by the due date to avoid late fines."
          />
          {open.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No books on loan"
              description="Browse the catalog, then ask the circulation desk to issue your loan."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                    <th className="px-5 py-3">Book</th>
                    <th className="px-4 py-3">Loan</th>
                    <th className="px-4 py-3">Due</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Fine so far</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {open.map((d) => (
                    <tr key={d.loanDetailId} className="transition-colors hover:bg-surface-hover">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-ink-primary">{d.book.title}</div>
                        <div className="text-xs text-ink-muted">{d.book.author}</div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary">
                        {formatLoanCode(d.loanId)}
                        <div className="font-sans text-ink-muted">
                          Borrowed {formatDisplayDate(d.loan.loanDate)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary">
                        {formatDisplayDate(d.loan.dueDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        {d.overdueDays > 0 ? (
                          <Badge tone="danger" dot>
                            {d.overdueDays} {d.overdueDays === 1 ? "day" : "days"} overdue
                          </Badge>
                        ) : d.daysLeft === 0 ? (
                          <Badge tone="warn" dot>Due today</Badge>
                        ) : d.daysLeft <= 3 ? (
                          <Badge tone="warn" dot>{d.daysLeft} {d.daysLeft === 1 ? "day" : "days"} left</Badge>
                        ) : (
                          <Badge tone="ok" dot>{d.daysLeft} days left</Badge>
                        )}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-mono tabular-nums ${
                          d.accruedFine > 0 ? "font-semibold text-status-danger-ink" : "text-ink-muted"
                        }`}
                      >
                        {formatCurrency(d.accruedFine)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card padding="none">
          <CardHeader title="Borrowing history" description="Copies you have already returned." />
          {history.length === 0 ? (
            <EmptyState
              icon={<BookCheck className="h-5 w-5" />}
              title="No returns yet"
              description="Returned books and any late fines will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                    <th className="px-5 py-3">Book</th>
                    <th className="px-4 py-3">Borrowed</th>
                    <th className="px-4 py-3">Due</th>
                    <th className="px-4 py-3">Returned</th>
                    <th className="px-5 py-3 text-right">Fine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {history.map((d) => {
                    const fine = Number(d.fineAmount);
                    return (
                      <tr key={d.loanDetailId} className="transition-colors hover:bg-surface-hover">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-ink-primary">{d.book.title}</div>
                          <div className="mt-1">
                            <CategoryTag name={d.book.category.categoryName} />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary">
                          {formatDisplayDate(d.loan.loanDate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary">
                          {formatDisplayDate(d.loan.dueDate)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-ink-secondary">
                          {formatDisplayDate(d.returnDate)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {fine > 0 ? (
                            <Badge tone="warn">{formatCurrency(fine)}</Badge>
                          ) : (
                            <span className="text-xs text-ink-muted">On time</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
