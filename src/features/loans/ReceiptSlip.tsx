"use client";

import * as React from "react";
import { Printer, CheckCircle2, Library } from "lucide-react";
import { Button } from "@/components/ds/Button";
import { Badge } from "@/components/ds/Badge";
import {
  formatCurrency,
  formatDisplayDate,
  formatLoanCode,
  formatMemberCode,
} from "@/lib/domain/format";

export interface BorrowSlipData {
  kind: "borrow";
  confirmed: boolean;
  loanId?: number;
  libraryName: string;
  loanDate: string;
  dueDate: string;
  fineRatePerDay: number;
  staffUsername: string;
  member: {
    memberId: number;
    memberName: string;
    phone: string;
    email: string;
  } | null;
  books: Array<{
    bookId: number;
    title: string;
    author: string;
    isbn: string;
  }>;
}

export interface ReturnReceiptData {
  kind: "return";
  confirmed: boolean;
  loanId: number;
  loanDetailId: number;
  libraryName: string;
  memberName: string;
  memberEmail: string;
  memberPhone: string;
  bookTitle: string;
  bookAuthor: string;
  isbn: string;
  loanDate: string;
  dueDate: string;
  returnDate: string;
  overdueDays: number;
  fineRatePerDay: number;
  fineAmount: number;
  staffUsername: string;
}

export type SlipPayload = BorrowSlipData | ReturnReceiptData;

export function ReceiptSlip({
  data,
  onPrint,
  actionSlot,
}: {
  data: SlipPayload;
  onPrint?: () => void;
  actionSlot?: React.ReactNode;
}) {
  const handlePrint = () => {
    if (onPrint) {
      onPrint();
    } else {
      window.print();
    }
  };

  return (
    <div className="print-surface rounded-xl border border-border-subtle bg-surface overflow-hidden">
      {/* Archival Slip Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-subtle/60 px-5 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rail-bg text-rail-accent">
            <Library className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13.5px] font-semibold text-ink-primary leading-tight">
              {data.libraryName}
            </div>
            <div className="text-[11.5px] text-ink-muted">
              {data.kind === "borrow" ? "Official Borrow Slip" : "Official Return Receipt"}
            </div>
          </div>
        </div>
        <div className="shrink-0">
          {data.confirmed ? (
            <Badge tone="ok" dot>
              Recorded
            </Badge>
          ) : (
            <Badge tone="neutral">Live ticket</Badge>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4 text-[13px]">
        {/* Metadata Strip */}
        <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 pb-3.5 border-b border-dashed border-border-strong text-xs">
          <div>
            <div className="text-ink-muted">Reference</div>
            <div className="mt-0.5 font-mono text-[13px] font-semibold text-ink-primary">
              {data.loanId ? formatLoanCode(data.loanId) : "PENDING"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-ink-muted">Processed by</div>
            <div className="mt-0.5 font-medium text-ink-primary">
              {data.staffUsername}
            </div>
          </div>

          {data.kind === "borrow" ? (
            <>
              <div>
                <div className="text-ink-muted">Borrower</div>
                <div className="mt-0.5 font-medium text-ink-primary">
                  {data.member ? data.member.memberName : "Unassigned"}
                </div>
                {data.member && (
                  <div className="font-mono text-[11px] text-ink-muted">
                    {formatMemberCode(data.member.memberId)} · {data.member.phone}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-ink-muted">Loan / Due date</div>
                <div className="mt-0.5 font-mono text-ink-primary tabular-nums">
                  {formatDisplayDate(data.loanDate)}
                </div>
                <div className="font-mono text-[11px] font-semibold text-brand tabular-nums">
                  Due {formatDisplayDate(data.dueDate)}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="text-ink-muted">Borrower</div>
                <div className="mt-0.5 font-medium text-ink-primary">
                  {data.memberName}
                </div>
                <div className="font-mono text-[11px] text-ink-muted">
                  {data.memberPhone}
                </div>
              </div>
              <div className="text-right">
                <div className="text-ink-muted">Return / Due date</div>
                <div className="mt-0.5 font-mono font-semibold text-ink-primary tabular-nums">
                  {formatDisplayDate(data.returnDate)}
                </div>
                <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                  Due {formatDisplayDate(data.dueDate)}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Itemized Books / Return Summary */}
        {data.kind === "borrow" ? (
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-ink-secondary mb-2">
              <span>Checkout items</span>
              <span className="font-mono tabular-nums">
                {data.books.length} {data.books.length === 1 ? "copy" : "copies"}
              </span>
            </div>
            {data.books.length === 0 ? (
              <p className="rounded-lg bg-surface-subtle/70 px-3.5 py-5 text-center text-xs text-ink-muted">
                Add one or more available books on the left to build this borrow slip.
              </p>
            ) : (
              <ul className="divide-y divide-border-subtle rounded-lg border border-border-subtle">
                {data.books.map((book) => (
                  <li key={book.bookId} className="px-3.5 py-2.5">
                    <div className="font-medium text-ink-primary leading-snug">
                      {book.title}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-ink-muted">
                      <span className="truncate">{book.author}</span>
                      <span className="font-mono shrink-0">{book.isbn}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3.5 rounded-lg bg-surface-subtle/70 px-3.5 py-2.5 text-xs text-ink-secondary leading-relaxed">
              Overdue fine rate:{" "}
              <strong className="font-mono text-ink-primary">
                {formatCurrency(data.fineRatePerDay)}/day
              </strong>{" "}
              per copy. Return on or before{" "}
              <strong className="text-ink-primary">
                {formatDisplayDate(data.dueDate)}
              </strong>
              .
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            <div className="rounded-lg border border-border-subtle px-3.5 py-3">
              <div className="font-medium text-ink-primary leading-snug">
                {data.bookTitle}
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="truncate">{data.bookAuthor}</span>
                <span className="font-mono shrink-0">{data.isbn}</span>
              </div>
              <div className="mt-2 pt-2 border-t border-border-subtle flex items-center justify-between text-xs text-ink-secondary">
                <span>Borrowed {formatDisplayDate(data.loanDate)}</span>
                <span>Due {formatDisplayDate(data.dueDate)}</span>
              </div>
            </div>

            {/* Fine Calculation Breakdown */}
            <div className="rounded-lg bg-surface-subtle/80 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-ink-secondary">
                <span>Overdue duration</span>
                <span className="font-mono font-medium text-ink-primary tabular-nums">
                  {data.overdueDays} {data.overdueDays === 1 ? "day" : "days"}
                </span>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <span>Fine rate</span>
                <span className="font-mono text-ink-primary tabular-nums">
                  {formatCurrency(data.fineRatePerDay)} / day
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border-subtle pt-2 mt-1 text-sm font-semibold">
                <span className="text-ink-primary">Total fine</span>
                <span
                  className={
                    data.fineAmount > 0
                      ? "font-mono text-status-danger-ink tabular-nums"
                      : "font-mono text-status-ok-ink tabular-nums"
                  }
                >
                  {formatCurrency(data.fineAmount)}
                </span>
              </div>
            </div>

            {actionSlot && <div className="no-print">{actionSlot}</div>}

            {data.confirmed && (
              <div className="flex items-center gap-2 rounded-lg border border-status-ok-border bg-status-ok-bg px-3 py-2 text-xs text-status-ok-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Copy checked in and shelf availability incremented.</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Print Action Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-border-subtle bg-surface-subtle/40 px-5 py-3 no-print">
        <span className="text-xs text-ink-muted">
          {data.confirmed ? "Ready for counter print" : "Confirm transaction to print"}
        </span>
        <Button
          variant="secondary"
          size="sm"
          icon={<Printer className="h-3.5 w-3.5" />}
          disabled={!data.confirmed}
          onClick={handlePrint}
        >
          Print {data.kind === "borrow" ? "slip" : "receipt"}
        </Button>
      </div>
    </div>
  );
}
