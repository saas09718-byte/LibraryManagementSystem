"use client";

import * as React from "react";
import {
  Download,
  Printer,
  BookOpen,
  Clock,
  ReceiptText,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { PageHeader } from "@/components/ds/PageHeader";
import { Button } from "@/components/ds/Button";
import { Card, CardHeader } from "@/components/ds/Card";
import { MetricStrip, type MetricStripItem } from "@/components/ds/MetricStrip";
import { Badge } from "@/components/ds/Badge";
import { CopyMeter } from "@/components/ds/CopyMeter";
import { CategoryTag, getCategoryColor, MemberAvatar } from "@/components/ds/VisualIdentity";
import { Input, Select } from "@/components/ds/Input";
import { SegmentedControl } from "@/components/ds/SegmentedControl";
import { EmptyState, TableSkeleton } from "@/components/ds/EmptyState";
import { useToast } from "@/components/ds/Toast";
import { formatCurrency, formatLoanCode } from "@/lib/domain/format";
import type { ReportType } from "@/lib/domain/reports";

interface CategoryOption {
  categoryId: number;
  categoryName: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyReport = Record<string, any>;

export function ReportsClient({
  initialReport,
  categories,
  generatedBy,
  libraryName,
}: {
  initialReport: AnyReport;
  categories: CategoryOption[];
  generatedBy: string;
  libraryName: string;
}) {
  const toast = useToast();
  const [reportType, setReportType] = React.useState<ReportType>("inventory");
  const [categoryId, setCategoryId] = React.useState("all");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [report, setReport] = React.useState<AnyReport>(initialReport);
  const [loading, setLoading] = React.useState(false);

  const buildQueryString = React.useCallback(
    (format: "json" | "csv" = "json") => {
      const params = new URLSearchParams({ type: reportType, format });
      if (categoryId !== "all") params.set("categoryId", categoryId);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      return params.toString();
    },
    [reportType, categoryId, dateFrom, dateTo]
  );

  const loadReport = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?${buildQueryString("json")}`);
      if (res.ok) {
        const data = await res.json();
        setReport(data);
      }
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  const didMount = React.useRef(false);
  React.useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    loadReport();
  }, [loadReport]);

  async function handleExportCsv() {
    const res = await fetch(`/api/reports?${buildQueryString("csv")}`);
    if (!res.ok) {
      toast.error("CSV export failed", "Please retry in a moment.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `library-${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("CSV downloaded", `Exported ${reportType} report.`);
  }

  const metrics = report.metrics ?? {};

  const stripItems: MetricStripItem[] =
    reportType === "inventory"
      ? [
          {
            label: "Titles in scope",
            value: metrics.totalTitles ?? 0,
            detail: "Catalog entries matched",
          },
          {
            label: "Total holdings",
            value: metrics.totalCopies ?? 0,
            detail: `${metrics.checkedOutCopies ?? 0} currently checked out`,
          },
          {
            label: "Available on shelf",
            value: metrics.availableCopies ?? 0,
            detail: `${
              metrics.totalCopies
                ? Math.round((metrics.availableCopies / metrics.totalCopies) * 100)
                : 0
            }% shelf availability`,
            progress: metrics.totalCopies
              ? Math.round((metrics.availableCopies / metrics.totalCopies) * 100)
              : 0,
            tone: "ok",
          },
          {
            label: "Out-of-stock titles",
            value: metrics.outOfStockCount ?? 0,
            detail: "Titles with 0 copies remaining",
            tone: (metrics.outOfStockCount ?? 0) > 0 ? "danger" : "ok",
          },
        ]
      : reportType === "loans"
      ? [
          {
            label: "Active checked-out",
            value: metrics.activeItems ?? 0,
            detail: "Unreturned book copies",
            tone: "info",
          },
          {
            label: "Within due window",
            value: metrics.onTimeItems ?? 0,
            detail: "Not yet past due date",
            tone: "ok",
          },
          {
            label: "Overdue copies",
            value: metrics.overdueItems ?? 0,
            detail: "Past scheduled return date",
            tone: (metrics.overdueItems ?? 0) > 0 ? "danger" : "ok",
          },
          {
            label: "Accrued fines",
            value: formatCurrency(metrics.totalAccruedFines ?? 0),
            detail: "Pending return settlement",
            tone: (metrics.totalAccruedFines ?? 0) > 0 ? "danger" : "default",
          },
        ]
      : reportType === "fines"
      ? [
          {
            label: "Completed returns",
            value: metrics.totalReturns ?? 0,
            detail: "Returned items in period",
          },
          {
            label: "Returned on time",
            value: metrics.onTimeReturns ?? 0,
            detail: "Zero overdue fine",
            tone: "ok",
          },
          {
            label: "Returned late",
            value: metrics.lateReturns ?? 0,
            detail: "Incurred daily fine",
            tone: (metrics.lateReturns ?? 0) > 0 ? "warn" : "ok",
          },
          {
            label: "Total fines recorded",
            value: formatCurrency(metrics.totalFinesCollected ?? 0),
            detail: "Calculated upon check-in",
            tone: (metrics.totalFinesCollected ?? 0) > 0 ? "danger" : "default",
          },
        ]
      : [
          {
            label: "Catalog titles",
            value: metrics.totalTitles ?? 0,
            detail: "Across all active categories",
          },
          {
            label: "Active members",
            value: `${metrics.activeMembers ?? 0}/${metrics.totalMembers ?? 0}`,
            detail: "Eligible borrower accounts",
            tone: "ok",
          },
          {
            label: "All-time loan items",
            value: metrics.totalLoanItems ?? 0,
            detail: "Total borrow transactions",
            tone: "info",
          },
          {
            label: "Collected fines",
            value: formatCurrency(metrics.totalCollectedFines ?? 0),
            detail: "Recorded on returned items",
          },
        ];

  const maxCategoryBorrows = Math.max(
    1,
    ...((report.categoryBreakdown ?? []).map((c: AnyReport) => c.borrowEvents as number))
  );

  return (
    <div>
      <PageHeader
        title="Library reports"
        description="Live operational tables generated directly from catalog, member, loan, and fine records."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={loadReport}
              loading={loading}
            >
              Refresh
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Printer className="h-3.5 w-3.5" />}
              onClick={() => window.print()}
            >
              Print
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>
          </>
        }
      />

      {/* Print-only Header */}
      <div className="hidden print-only mb-5 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-bold">{libraryName} — Operational Report</h1>
        <p className="text-xs text-slate-600 mt-1">
          Report: {reportType.toUpperCase()} · Generated by {generatedBy} ·{" "}
          {new Date(report.generatedAt).toLocaleString()}
        </p>
      </div>

      {/* Mode Switcher & Filters */}
      <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between no-print">
        <SegmentedControl<ReportType>
          value={reportType}
          onChange={setReportType}
          options={[
            { value: "inventory", label: "Inventory", icon: <BookOpen className="h-3.5 w-3.5" /> },
            { value: "loans", label: "Active & Overdue", icon: <Clock className="h-3.5 w-3.5" /> },
            { value: "fines", label: "Fines & Returns", icon: <ReceiptText className="h-3.5 w-3.5" /> },
            { value: "summary", label: "Summary", icon: <BarChart3 className="h-3.5 w-3.5" /> },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          {reportType !== "summary" && (
            <Select
              aria-label="Filter report by category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-44"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={String(c.categoryId)}>
                  {c.categoryName}
                </option>
              ))}
            </Select>
          )}
          {(reportType === "loans" || reportType === "fines") && (
            <>
              <Input
                type="date"
                aria-label="Date from"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-38 font-mono text-xs"
              />
              <span className="text-xs text-ink-muted">to</span>
              <Input
                type="date"
                aria-label="Date to"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-38 font-mono text-xs"
              />
            </>
          )}
        </div>
      </div>

      {/* Unified Architectural Metric Strip */}
      <MetricStrip items={stripItems} className="mb-6" />

      {/* Report Body */}
      {loading ? (
        <Card padding="none">
          <TableSkeleton rows={6} cols={6} />
        </Card>
      ) : reportType === "inventory" ? (
        <Card padding="none" className="print-surface">
          <CardHeader
            title="Book inventory & shelf availability"
            description="Stock counts and cumulative circulation demand per title."
          />
          {(report.rows ?? []).length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No catalog rows"
              description="No books matched your selected report filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                    <th className="px-5 py-3">Title &amp; Author</th>
                    <th className="px-4 py-3">ISBN</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Availability</th>
                    <th className="px-4 py-3 text-right">Checked out</th>
                    <th className="px-4 py-3 text-right">All-time borrows</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {report.rows.map((r: AnyReport) => (
                    <tr key={r.bookId} className="hover:bg-surface-hover transition-colors">
                      <td className="px-5 py-3">
                        <div className="font-medium text-ink-primary">{r.title}</div>
                        <div className="text-xs text-ink-muted">{r.author}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-secondary whitespace-nowrap">
                        {r.isbn}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <CategoryTag name={r.categoryName} />
                      </td>
                      <td className="px-4 py-3">
                        <CopyMeter
                          available={r.availableCopies}
                          total={r.totalCopies}
                          compact
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {r.checkedOutCopies}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                        {r.totalBorrows}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <Badge
                          tone={
                            r.status === "Out of Stock"
                              ? "danger"
                              : r.status === "Low Stock"
                              ? "warn"
                              : "ok"
                          }
                          dot
                        >
                          {r.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : reportType === "loans" ? (
        <Card padding="none" className="print-surface">
          <CardHeader
            title="Active & overdue loans report"
            description="Unreturned copies ordered by due date with member contact details."
          />
          {(report.rows ?? []).length === 0 ? (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No active loans in range"
              description="Adjust your date or category filter to inspect other periods."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                    <th className="px-5 py-3">Loan</th>
                    <th className="px-4 py-3">Member &amp; Contact</th>
                    <th className="px-4 py-3">Book</th>
                    <th className="px-4 py-3">Loan / Due</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Accrued fine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {report.rows.map((r: AnyReport) => (
                    <tr key={r.loanDetailId} className="hover:bg-surface-hover transition-colors">
                      <td className="px-5 py-3 font-mono text-xs font-medium whitespace-nowrap">
                        {formatLoanCode(r.loanId)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink-primary">{r.memberName}</div>
                        <div className="font-mono text-xs text-ink-muted">
                          {r.memberPhone} · {r.memberEmail}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink-primary">{r.bookTitle}</div>
                        <div className="font-mono text-xs text-ink-muted">{r.isbn}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        <div>{r.loanDate}</div>
                        <div>Due {r.dueDate}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone={r.overdueDays > 0 ? "danger" : "info"} dot>
                          {r.overdueDays > 0 ? `${r.overdueDays}d overdue` : "Active"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            r.accruedFine > 0
                              ? "font-semibold text-status-danger-ink"
                              : "text-ink-muted"
                          }
                        >
                          {formatCurrency(r.accruedFine)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : reportType === "fines" ? (
        <Card padding="none" className="print-surface">
          <CardHeader
            title="Completed returns & fines ledger"
            description="Returned copies with verified fine totals."
          />
          {(report.rows ?? []).length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" />}
              title="No completed returns in range"
              description="Adjust your date range or category filter to inspect returned items."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                    <th className="px-5 py-3">Loan</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Book</th>
                    <th className="px-4 py-3">Due / Returned</th>
                    <th className="px-4 py-3">Outcome</th>
                    <th className="px-5 py-3 text-right">Fine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {report.rows.map((r: AnyReport) => (
                    <tr key={r.loanDetailId} className="hover:bg-surface-hover transition-colors">
                      <td className="px-5 py-3 font-mono text-xs font-medium whitespace-nowrap">
                        {formatLoanCode(r.loanId)}
                      </td>
                      <td className="px-4 py-3 text-[13px] font-medium text-ink-primary whitespace-nowrap">
                        {r.memberName}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[13px] font-medium text-ink-primary">
                          {r.bookTitle}
                        </div>
                        <div className="font-mono text-xs text-ink-muted">{r.isbn}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        <div>Due: {r.dueDate}</div>
                        <div>Ret: {r.returnDate}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone={r.fineAmount > 0 ? "warn" : "ok"} dot>
                          {r.fineAmount > 0 ? `${r.overdueDays}d late` : "On time"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            r.fineAmount > 0
                              ? "font-semibold text-status-danger-ink"
                              : "text-ink-muted"
                          }
                        >
                          {formatCurrency(r.fineAmount)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-6 print-surface">
          {/* Category Circulation Demand Chart */}
          <Card padding="none">
            <CardHeader
              title="Category holdings & circulation demand"
              description="Comparison of catalog copies versus all-time borrowing volume per category."
            />
            <div className="divide-y divide-border-subtle px-5">
              {(report.categoryBreakdown ?? []).map((cat: AnyReport) => {
                const demandPct = Math.round((cat.borrowEvents / maxCategoryBorrows) * 100);
                const swatch = getCategoryColor(cat.categoryName);
                return (
                  <div
                    key={cat.categoryId}
                    className="grid grid-cols-1 gap-2 py-3.5 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="sm:col-span-3 flex items-center gap-2 text-sm font-medium text-ink-primary">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: swatch }}
                      />
                      <span className="truncate">{cat.categoryName}</span>
                    </div>
                    <div className="sm:col-span-5">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${demandPct}%`, backgroundColor: swatch }}
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-4 flex items-center justify-between sm:justify-end gap-4 font-mono text-xs text-ink-secondary tabular-nums">
                      <span>
                        {cat.availableCopies}/{cat.totalCopies} on shelf
                      </span>
                      <strong className="text-ink-primary">
                        {cat.borrowEvents} borrows
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card padding="none">
              <CardHeader
                title="Most borrowed books"
                description="Titles ranked by all-time circulation demand."
              />
              <div className="divide-y divide-border-subtle">
                {(report.topBooks ?? []).map((b: AnyReport) => (
                  <div
                    key={b.bookId}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-ink-primary">
                        {b.title}
                      </div>
                      <div className="truncate text-xs text-ink-muted">
                        {b.author} · {b.categoryName}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <CopyMeter
                        available={b.availableCopies}
                        total={b.totalCopies}
                        compact
                      />
                      <Badge tone="info">{b.borrowCount} loans</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card padding="none">
              <CardHeader
                title="Most active members"
                description="Borrowing frequency and fine totals per member."
              />
              <div className="divide-y divide-border-subtle">
                {(report.topMembers ?? []).map((m: AnyReport) => (
                  <div
                    key={m.memberId}
                    className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberAvatar
                        name={m.memberName}
                        size="sm"
                        inactive={m.status !== "active"}
                      />
                      <div className="min-w-0">
                        <div className="truncate font-medium text-ink-primary">
                          {m.memberName}
                        </div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {m.activeBorrows} currently out · {formatCurrency(m.totalFines)} fines
                        </div>
                      </div>
                    </div>
                    <Badge tone="neutral">{m.totalBorrows} borrows</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
