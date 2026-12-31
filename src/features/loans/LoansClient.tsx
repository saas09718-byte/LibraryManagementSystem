"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  BookUp,
  RotateCcw,
  ClipboardList,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  Printer,
  ArrowLeftRight,
} from "lucide-react";
import { PageHeader } from "@/components/ds/PageHeader";
import { Button } from "@/components/ds/Button";
import { Card, CardHeader } from "@/components/ds/Card";
import { Badge } from "@/components/ds/Badge";
import { CopyMeter } from "@/components/ds/CopyMeter";
import { MemberAvatar, getCategoryColor } from "@/components/ds/VisualIdentity";
import { Input, SearchInput, Select, FormField } from "@/components/ds/Input";
import { SegmentedControl } from "@/components/ds/SegmentedControl";
import { SlideOver } from "@/components/ds/SlideOver";
import { EmptyState } from "@/components/ds/EmptyState";
import { useToast } from "@/components/ds/Toast";
import {
  ReceiptSlip,
  type BorrowSlipData,
  type ReturnReceiptData,
  type SlipPayload,
} from "@/features/loans/ReceiptSlip";
import {
  formatCurrency,
  formatDisplayDate,
  formatLoanCode,
  formatMemberCode,
} from "@/lib/domain/format";
import type { LibraryPolicy } from "@/lib/domain/policy";

export interface DeskMember {
  memberId: number;
  memberName: string;
  phone: string;
  email: string;
  status: string;
}

export interface DeskBook {
  bookId: number;
  title: string;
  author: string;
  isbn: string;
  categoryName: string;
  totalCopies: number;
  availableCopies: number;
}

export interface LoanItemRow {
  loanDetailId: number;
  loanId: number;
  memberId: number;
  memberName: string;
  memberPhone: string;
  memberEmail: string;
  memberStatus: string;
  bookId: number;
  bookTitle: string;
  bookAuthor: string;
  isbn: string;
  categoryName: string;
  staffUsername: string;
  loanDate: string;
  dueDate: string;
  returnDate: string | null;
  fineAmount: number;
  estimatedFine: number;
  overdueDays: number;
  status: "active" | "overdue" | "returned";
}

type DeskMode = "borrow" | "return" | "ledger";

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function diffDaysUtc(dueIso: string, returnIso: string): number {
  const [dy, dm, dd] = dueIso.split("-").map(Number);
  const [ry, rm, rd] = returnIso.split("-").map(Number);
  if (!dy || !ry) return 0;
  const dueMs = Date.UTC(dy, dm - 1, dd);
  const retMs = Date.UTC(ry, rm - 1, rd);
  const diff = Math.floor((retMs - dueMs) / (24 * 60 * 60 * 1000));
  return diff > 0 ? diff : 0;
}

export function LoansClient({
  initialMembers,
  initialBooks,
  initialItems,
  policy,
  staffUsername,
  todayIso,
}: {
  initialMembers: DeskMember[];
  initialBooks: DeskBook[];
  initialItems: LoanItemRow[];
  policy: LibraryPolicy;
  staffUsername: string;
  todayIso: string;
}) {
  const searchParams = useSearchParams();
  const toast = useToast();

  const initialModeParam = searchParams.get("mode");
  const initialMode: DeskMode =
    initialModeParam === "return" || initialModeParam === "ledger"
      ? initialModeParam
      : "borrow";

  const [mode, setMode] = React.useState<DeskMode>(initialMode);
  const [members, setMembers] = React.useState<DeskMember[]>(initialMembers);
  const [books, setBooks] = React.useState<DeskBook[]>(initialBooks);
  const [items, setItems] = React.useState<LoanItemRow[]>(initialItems);

  // Borrow state
  const [memberSearch, setMemberSearch] = React.useState("");
  const [selectedMemberId, setSelectedMemberId] = React.useState<number | null>(() => {
    const paramMember = Number(searchParams.get("memberId"));
    return Number.isInteger(paramMember) && paramMember > 0 ? paramMember : null;
  });
  const [memberPickerOpen, setMemberPickerOpen] = React.useState<boolean>(
    () => !(Number(searchParams.get("memberId")) > 0)
  );
  const [bookSearch, setBookSearch] = React.useState("");
  const [cartBookIds, setCartBookIds] = React.useState<number[]>(() => {
    const paramBook = Number(searchParams.get("bookId"));
    const match = initialBooks.find((b) => b.bookId === paramBook && b.availableCopies > 0);
    return match ? [match.bookId] : [];
  });
  const [loanDate, setLoanDate] = React.useState(todayIso);
  const [dueDate, setDueDate] = React.useState(() =>
    addDaysIso(todayIso, policy.loanPeriodDays)
  );
  const [borrowError, setBorrowError] = React.useState<string | null>(null);
  const [borrowing, setBorrowing] = React.useState(false);
  const [confirmedBorrowSlip, setConfirmedBorrowSlip] =
    React.useState<BorrowSlipData | null>(null);

  // Return state
  const [returnSearch, setReturnSearch] = React.useState("");
  const [overdueOnly, setOverdueOnly] = React.useState(false);
  const [selectedDetailId, setSelectedDetailId] = React.useState<number | null>(() => {
    const paramDetail = Number(searchParams.get("detailId"));
    return Number.isInteger(paramDetail) && paramDetail > 0 ? paramDetail : null;
  });
  const [returnDate, setReturnDate] = React.useState(todayIso);
  const [returnError, setReturnError] = React.useState<string | null>(null);
  const [returning, setReturning] = React.useState(false);
  const [confirmedReturnReceipt, setConfirmedReturnReceipt] =
    React.useState<ReturnReceiptData | null>(null);

  // Ledger state
  const [ledgerSearch, setLedgerSearch] = React.useState("");
  const [ledgerFilter, setLedgerFilter] = React.useState("all");
  const [reprintSlip, setReprintSlip] = React.useState<SlipPayload | null>(null);

  const urlParamKey = `${searchParams.get("mode") ?? ""}|${searchParams.get("detailId") ?? ""}`;
  const [prevUrlKey, setPrevUrlKey] = React.useState(urlParamKey);
  if (urlParamKey !== prevUrlKey) {
    setPrevUrlKey(urlParamKey);
    const m = searchParams.get("mode");
    if (m === "borrow" || m === "return" || m === "ledger") setMode(m);
    const detailParam = Number(searchParams.get("detailId"));
    if (Number.isInteger(detailParam) && detailParam > 0) {
      setSelectedDetailId(detailParam);
      setConfirmedReturnReceipt(null);
    }
  }

  async function refreshDeskData() {
    const [loansRes, booksRes, membersRes] = await Promise.all([
      fetch("/api/loans"),
      fetch("/api/books"),
      fetch("/api/members"),
    ]);
    if (loansRes.ok) {
      const data = await loansRes.json();
      setItems(data.items);
    }
    if (booksRes.ok) {
      const data = await booksRes.json();
      setBooks(data.books);
    }
    if (membersRes.ok) {
      const data = await membersRes.json();
      setMembers(data.members);
    }
  }

  const selectedMember = React.useMemo(
    () => members.find((m) => m.memberId === selectedMemberId) ?? null,
    [members, selectedMemberId]
  );

  const cartBooks = React.useMemo(
    () =>
      cartBookIds
        .map((id) => books.find((b) => b.bookId === id))
        .filter((b): b is DeskBook => Boolean(b)),
    [cartBookIds, books]
  );

  const filteredMembers = React.useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members.slice(0, 8);
    return members
      .filter((m) =>
        `${m.memberName} ${m.phone} ${m.email} ${formatMemberCode(m.memberId)}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 8);
  }, [members, memberSearch]);

  const filteredBooks = React.useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    const list = q
      ? books.filter((b) =>
          `${b.title} ${b.author} ${b.isbn} ${b.categoryName}`
            .toLowerCase()
            .includes(q)
        )
      : books;
    return list.slice(0, 12);
  }, [books, bookSearch]);

  const unreturnedItems = React.useMemo(() => {
    const q = returnSearch.trim().toLowerCase();
    return items
      .filter((i) => i.returnDate === null)
      .filter((i) => (!overdueOnly ? true : i.status === "overdue"))
      .filter((i) => {
        if (!q) return true;
        return `${i.memberName} ${i.bookTitle} ${i.isbn} ${formatLoanCode(i.loanId)}`
          .toLowerCase()
          .includes(q);
      });
  }, [items, returnSearch, overdueOnly]);

  const activeReturnTarget = React.useMemo(
    () => unreturnedItems.find((i) => i.loanDetailId === selectedDetailId) ?? null,
    [unreturnedItems, selectedDetailId]
  );

  const liveReturnPreview: ReturnReceiptData | null = React.useMemo(() => {
    if (confirmedReturnReceipt) return confirmedReturnReceipt;
    if (!activeReturnTarget) return null;
    const overdueDays = diffDaysUtc(activeReturnTarget.dueDate, returnDate);
    const fineAmount = Math.round(overdueDays * policy.fineRatePerDay * 100) / 100;
    return {
      kind: "return",
      confirmed: false,
      loanId: activeReturnTarget.loanId,
      loanDetailId: activeReturnTarget.loanDetailId,
      libraryName: policy.libraryName,
      memberName: activeReturnTarget.memberName,
      memberEmail: activeReturnTarget.memberEmail,
      memberPhone: activeReturnTarget.memberPhone,
      bookTitle: activeReturnTarget.bookTitle,
      bookAuthor: activeReturnTarget.bookAuthor,
      isbn: activeReturnTarget.isbn,
      loanDate: activeReturnTarget.loanDate,
      dueDate: activeReturnTarget.dueDate,
      returnDate,
      overdueDays,
      fineRatePerDay: policy.fineRatePerDay,
      fineAmount,
      staffUsername,
    };
  }, [confirmedReturnReceipt, activeReturnTarget, returnDate, policy, staffUsername]);

  const liveBorrowPreview: BorrowSlipData = React.useMemo(() => {
    if (confirmedBorrowSlip) return confirmedBorrowSlip;
    return {
      kind: "borrow",
      confirmed: false,
      libraryName: policy.libraryName,
      loanDate,
      dueDate,
      fineRatePerDay: policy.fineRatePerDay,
      staffUsername,
      member: selectedMember,
      books: cartBooks.map((b) => ({
        bookId: b.bookId,
        title: b.title,
        author: b.author,
        isbn: b.isbn,
      })),
    };
  }, [confirmedBorrowSlip, policy, loanDate, dueDate, staffUsername, selectedMember, cartBooks]);

  function handleLoanDateChange(newDate: string) {
    setLoanDate(newDate);
    setDueDate(addDaysIso(newDate, policy.loanPeriodDays));
    setConfirmedBorrowSlip(null);
  }

  function addBookToCart(book: DeskBook) {
    setBorrowError(null);
    setConfirmedBorrowSlip(null);
    if (book.availableCopies <= 0) {
      setBorrowError(
        `"${book.title}" has 0 copies available and cannot be borrowed right now.`
      );
      return;
    }
    if (cartBookIds.includes(book.bookId)) return;
    setCartBookIds((prev) => [...prev, book.bookId]);
  }

  function removeBookFromCart(bookId: number) {
    setConfirmedBorrowSlip(null);
    setCartBookIds((prev) => prev.filter((id) => id !== bookId));
  }

  async function handleConfirmBorrow() {
    setBorrowError(null);
    if (!selectedMember) {
      setBorrowError("Select an active member before confirming checkout.");
      return;
    }
    if (selectedMember.status !== "active") {
      setBorrowError(
        `${selectedMember.memberName} is inactive and cannot borrow books.`
      );
      return;
    }
    if (cartBookIds.length === 0) {
      setBorrowError("Add at least one available book to the checkout cart.");
      return;
    }

    setBorrowing(true);
    try {
      const res = await fetch("/api/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: selectedMember.memberId,
          bookIds: cartBookIds,
          loanDate,
          dueDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBorrowError(data.error || "Unable to complete checkout.");
        return;
      }

      setConfirmedBorrowSlip({
        kind: "borrow",
        confirmed: true,
        loanId: data.loan.loanId,
        libraryName: policy.libraryName,
        loanDate: data.loan.loanDate,
        dueDate: data.loan.dueDate,
        fineRatePerDay: policy.fineRatePerDay,
        staffUsername: data.loan.staff.username,
        member: data.loan.member,
        books: data.loan.items,
      });

      setCartBookIds([]);
      await refreshDeskData();
      toast.success(
        `Loan ${formatLoanCode(data.loan.loanId)} recorded`,
        `${data.loan.items.length} book(s) checked out to ${data.loan.member.memberName}.`
      );
    } catch {
      setBorrowError("Network error while saving loan.");
    } finally {
      setBorrowing(false);
    }
  }

  async function handleConfirmReturn() {
    if (!activeReturnTarget) return;
    setReturnError(null);
    setReturning(true);
    try {
      const res = await fetch("/api/loans/return", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loanDetailId: activeReturnTarget.loanDetailId,
          returnDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReturnError(data.error || "Unable to process return.");
        return;
      }

      const r = data.receipt;
      setConfirmedReturnReceipt({
        kind: "return",
        confirmed: true,
        loanId: r.loanId,
        loanDetailId: r.loanDetailId,
        libraryName: policy.libraryName,
        memberName: r.memberName,
        memberEmail: r.memberEmail,
        memberPhone: r.memberPhone,
        bookTitle: r.bookTitle,
        bookAuthor: r.bookAuthor,
        isbn: r.isbn,
        loanDate: r.loanDate,
        dueDate: r.dueDate,
        returnDate: r.returnDate,
        overdueDays: r.overdueDays,
        fineRatePerDay: r.fineRatePerDay,
        fineAmount: r.fineAmount,
        staffUsername: r.processedBy,
      });

      setSelectedDetailId(null);
      await refreshDeskData();
      toast.success(
        "Return completed",
        r.fineAmount > 0
          ? `"${r.bookTitle}" checked in with ${formatCurrency(r.fineAmount)} late fine.`
          : `"${r.bookTitle}" returned on time ($0.00 fine).`
      );
    } catch {
      setReturnError("Network error while processing return.");
    } finally {
      setReturning(false);
    }
  }

  const openCount = items.filter((i) => i.returnDate === null).length;
  const overdueCount = items.filter((i) => i.status === "overdue").length;

  const ledgerRows = React.useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return items.filter((i) => {
      if (ledgerFilter === "active" && i.status !== "active" && i.status !== "overdue") return false;
      if (ledgerFilter === "overdue" && i.status !== "overdue") return false;
      if (ledgerFilter === "returned" && i.status !== "returned") return false;
      if (q) {
        const hay = `${i.memberName} ${i.bookTitle} ${i.isbn} ${formatLoanCode(i.loanId)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, ledgerSearch, ledgerFilter]);

  return (
    <div>
      <PageHeader
        title="Circulation desk"
        description={`${policy.loanPeriodDays}-day term · ${formatCurrency(policy.fineRatePerDay)}/day late fine · ${openCount} copies out (${overdueCount} overdue)`}
        actions={
          <SegmentedControl<DeskMode>
            value={mode}
            onChange={(next) => {
              setMode(next);
              setBorrowError(null);
              setReturnError(null);
            }}
            options={[
              {
                value: "borrow",
                label: "Borrow books",
                icon: <BookUp className="h-3.5 w-3.5" />,
              },
              {
                value: "return",
                label: "Return books",
                count: openCount,
                icon: <RotateCcw className="h-3.5 w-3.5" />,
              },
              {
                value: "ledger",
                label: "Loan ledger",
                count: items.length,
                icon: <ClipboardList className="h-3.5 w-3.5" />,
              },
            ]}
          />
        }
      />

      {/* BORROW MODE — Unified Compact Workbench (Fits Above The Fold) */}
      {mode === "borrow" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
          <div className="xl:col-span-7 space-y-4 no-print">
            {borrowError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-status-danger-border bg-status-danger-bg px-4 py-3 text-[13px] text-status-danger-ink"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{borrowError}</span>
              </div>
            )}

            <Card padding="none">
              {/* Section 1: Borrower Selector (Collapses into 1-line pill once picked) */}
              <div className="border-b border-border-subtle p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="text-sm font-semibold text-ink-primary">
                    Borrower
                  </h2>
                  {selectedMember && !memberPickerOpen && (
                    <button
                      type="button"
                      onClick={() => setMemberPickerOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:text-brand-hover cursor-pointer"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                      Change member
                    </button>
                  )}
                </div>

                {selectedMember && !memberPickerOpen ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-subtle/50 px-3.5 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar
                          name={selectedMember.memberName}
                          size="sm"
                          inactive={selectedMember.status !== "active"}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-ink-primary">
                            {selectedMember.memberName}
                          </div>
                          <div className="truncate font-mono text-xs text-ink-muted">
                            {formatMemberCode(selectedMember.memberId)} ·{" "}
                            {selectedMember.phone}
                          </div>
                        </div>
                      </div>
                      <Badge
                        tone={selectedMember.status === "active" ? "ok" : "danger"}
                        dot
                      >
                        {selectedMember.status === "active" ? "Active" : "Inactive"}
                      </Badge>
                    </div>

                    {selectedMember.status !== "active" && (
                      <div
                        role="alert"
                        className="flex items-center gap-2 rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-ink"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>
                          <strong>{selectedMember.memberName}</strong> is inactive
                          and cannot borrow books. Activate them in Members first.
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <SearchInput
                      value={memberSearch}
                      onChange={setMemberSearch}
                      placeholder="Search member by name, phone, email, or ID..."
                      aria-label="Search borrower"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-[188px] overflow-y-auto pr-0.5">
                      {filteredMembers.map((m) => {
                        const isSelected = selectedMemberId === m.memberId;
                        const inactive = m.status !== "active";
                        return (
                          <button
                            key={m.memberId}
                            type="button"
                            onClick={() => {
                              setSelectedMemberId(m.memberId);
                              setMemberPickerOpen(false);
                              setConfirmedBorrowSlip(null);
                              setBorrowError(null);
                            }}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? "border-brand bg-brand-soft/60"
                                : "border-border-subtle bg-surface hover:border-border-strong hover:bg-surface-hover"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <MemberAvatar
                                name={m.memberName}
                                size="sm"
                                inactive={inactive}
                              />
                              <div className="min-w-0">
                                <div className="truncate text-[13px] font-medium text-ink-primary">
                                  {m.memberName}
                                </div>
                                <div className="truncate font-mono text-[11px] text-ink-muted">
                                  {formatMemberCode(m.memberId)}
                                </div>
                              </div>
                            </div>
                            <Badge tone={inactive ? "danger" : "ok"} dot>
                              {inactive ? "Inactive" : "Active"}
                            </Badge>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Book Selection & Cart */}
              <div className="border-b border-border-subtle p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink-primary">
                    Books to borrow
                  </h2>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {cartBooks.length} selected
                  </span>
                </div>

                {cartBooks.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {cartBooks.map((b) => (
                      <span
                        key={b.bookId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand"
                      >
                        <span className="max-w-[200px] truncate">{b.title}</span>
                        <button
                          type="button"
                          onClick={() => removeBookFromCart(b.bookId)}
                          aria-label={`Remove ${b.title}`}
                          className="rounded-full p-0.5 hover:bg-brand/15 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <SearchInput
                  value={bookSearch}
                  onChange={setBookSearch}
                  placeholder="Scan or search ISBN, book title, or author..."
                  aria-label="Search books to borrow"
                />

                <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle max-h-[188px] overflow-y-auto">
                  {filteredBooks.map((book) => {
                    const inCart = cartBookIds.includes(book.bookId);
                    const outOfStock = book.availableCopies <= 0;
                    const catColor = getCategoryColor(book.categoryName);
                    return (
                      <div
                        key={book.bookId}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm hover:bg-surface-hover transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: catColor }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[13.5px] font-medium text-ink-primary">
                              {book.title}
                            </div>
                            <div className="truncate text-xs text-ink-muted">
                              {book.author} ·{" "}
                              <span className="font-mono">{book.isbn}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <CopyMeter
                            available={book.availableCopies}
                            total={book.totalCopies}
                            compact
                          />
                          {inCart ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeBookFromCart(book.bookId)}
                            >
                              Remove
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => addBookToCart(book)}
                              icon={!outOfStock ? <Plus className="h-3.5 w-3.5" /> : undefined}
                            >
                              {outOfStock ? "Unavailable" : "Add"}
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Dates & Confirm Bar */}
              <div className="p-5 bg-surface-subtle/35 space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <FormField label="Loan date" htmlFor="loan-date" required>
                    <Input
                      id="loan-date"
                      type="date"
                      value={loanDate}
                      onChange={(e) => handleLoanDateChange(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </FormField>
                  <FormField
                    label="Due date"
                    htmlFor="due-date"
                    hint={`Auto-set to +${policy.loanPeriodDays} days`}
                    required
                  >
                    <Input
                      id="due-date"
                      type="date"
                      min={loanDate}
                      value={dueDate}
                      onChange={(e) => {
                        setDueDate(e.target.value);
                        setConfirmedBorrowSlip(null);
                      }}
                      className="font-mono tabular-nums"
                    />
                  </FormField>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-ink-secondary">
                    {cartBooks.length > 0 && selectedMember ? (
                      <>
                        Checking out{" "}
                        <strong className="font-mono text-ink-primary">
                          {cartBooks.length}
                        </strong>{" "}
                        {cartBooks.length === 1 ? "copy" : "copies"} to{" "}
                        <strong className="text-ink-primary">
                          {selectedMember.memberName}
                        </strong>
                        .
                      </>
                    ) : (
                      "Select an active member and add at least one available book."
                    )}
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    loading={borrowing}
                    disabled={
                      !selectedMember ||
                      selectedMember.status !== "active" ||
                      cartBookIds.length === 0
                    }
                    onClick={handleConfirmBorrow}
                    icon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Confirm checkout
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Sticky Live Borrow Slip */}
          <div className="xl:col-span-5 xl:sticky xl:top-22">
            <ReceiptSlip data={liveBorrowPreview} />
          </div>
        </div>
      )}

      {/* RETURN MODE — Unified Queue + Integrated Return Ticket */}
      {mode === "return" && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
          <div className="xl:col-span-7 no-print">
            <Card padding="none">
              <CardHeader
                title="Checked-out copies awaiting return"
                description="Click any borrowed copy to preview automatic fine calculation and check it in."
                action={
                  <button
                    type="button"
                    onClick={() => setOverdueOnly((v) => !v)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      overdueOnly
                        ? "border-status-danger-border bg-status-danger-bg text-status-danger-ink"
                        : "border-border-subtle bg-surface text-ink-secondary hover:border-border-strong"
                    }`}
                  >
                    Overdue only ({overdueCount})
                  </button>
                }
              />
              <div className="border-b border-border-subtle p-4">
                <SearchInput
                  value={returnSearch}
                  onChange={setReturnSearch}
                  placeholder="Filter by member, book title, ISBN, or loan code..."
                  aria-label="Search unreturned items"
                />
              </div>

              {unreturnedItems.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="h-5 w-5" />}
                  title="No copies awaiting return"
                  description="All checked-out books matching your current filter have been returned."
                />
              ) : (
                <div className="divide-y divide-border-subtle max-h-[540px] overflow-y-auto">
                  {unreturnedItems.map((item) => {
                    const selected = selectedDetailId === item.loanDetailId;
                    return (
                      <button
                        key={item.loanDetailId}
                        type="button"
                        onClick={() => {
                          setSelectedDetailId(item.loanDetailId);
                          setConfirmedReturnReceipt(null);
                          setReturnError(null);
                        }}
                        className={`flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? "bg-brand-soft/65"
                            : "hover:bg-surface-hover"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MemberAvatar name={item.memberName} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-medium text-ink-primary">
                                {item.bookTitle}
                              </span>
                              <span className="font-mono text-[11px] text-ink-muted shrink-0">
                                {formatLoanCode(item.loanId)}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs text-ink-muted">
                              {item.memberName} · Due{" "}
                              <span className="font-mono tabular-nums">
                                {formatDisplayDate(item.dueDate)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {item.status === "overdue" ? (
                            <div className="text-right">
                              <Badge tone="danger" dot>
                                {item.overdueDays}d overdue
                              </Badge>
                              <div className="mt-0.5 font-mono text-[11px] font-semibold text-status-danger-ink tabular-nums">
                                {formatCurrency(item.estimatedFine)}
                              </div>
                            </div>
                          ) : (
                            <Badge tone="info" dot>
                              On time
                            </Badge>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* Right Unified Return Receipt + Inline Check-in Controls */}
          <div className="xl:col-span-5 xl:sticky xl:top-22 space-y-3">
            {returnError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-status-danger-border bg-status-danger-bg px-4 py-3 text-[13px] text-status-danger-ink no-print"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{returnError}</span>
              </div>
            )}

            {liveReturnPreview ? (
              <ReceiptSlip
                data={liveReturnPreview}
                actionSlot={
                  activeReturnTarget && !confirmedReturnReceipt ? (
                    <div className="space-y-3 pt-1">
                      <FormField
                        label="Return date"
                        htmlFor="return-date"
                        hint={`Fine applies only if ReturnDate > ${formatDisplayDate(activeReturnTarget.dueDate)}.`}
                      >
                        <Input
                          id="return-date"
                          type="date"
                          min={activeReturnTarget.loanDate}
                          value={returnDate}
                          onChange={(e) => setReturnDate(e.target.value)}
                          className="font-mono tabular-nums"
                        />
                      </FormField>
                      <Button
                        variant="primary"
                        size="lg"
                        loading={returning}
                        onClick={handleConfirmReturn}
                        icon={<CheckCircle2 className="h-4 w-4" />}
                        className="w-full"
                      >
                        Confirm return &amp; restock copy
                      </Button>
                    </div>
                  ) : undefined
                }
              />
            ) : (
              <Card>
                <EmptyState
                  icon={<RotateCcw className="h-5 w-5" />}
                  title="Select a borrowed copy"
                  description="Choose any checked-out item from the list to preview automatic overdue fine math and check it in."
                />
              </Card>
            )}
          </div>
        </div>
      )}

      {/* LOAN LEDGER MODE */}
      {mode === "ledger" && (
        <Card padding="none" className="no-print">
          <div className="flex flex-col gap-2.5 border-b border-border-subtle p-4 sm:flex-row sm:items-center">
            <SearchInput
              value={ledgerSearch}
              onChange={setLedgerSearch}
              placeholder="Search ledger by member, book title, ISBN, or loan code..."
              className="flex-1 min-w-0"
              aria-label="Search loan ledger"
            />
            <Select
              aria-label="Filter loan status"
              value={ledgerFilter}
              onChange={(e) => setLedgerFilter(e.target.value)}
              className="w-full sm:w-44 shrink-0"
            >
              <option value="all">All records ({items.length})</option>
              <option value="active">Unreturned ({openCount})</option>
              <option value="overdue">Overdue ({overdueCount})</option>
              <option value="returned">
                Returned ({items.length - openCount})
              </option>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                  <th className="px-5 py-3">Loan</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Book</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Fine</th>
                  <th className="px-5 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {ledgerRows.map((row) => (
                  <tr
                    key={row.loanDetailId}
                    className="hover:bg-surface-hover transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-medium text-ink-primary whitespace-nowrap">
                      {formatLoanCode(row.loanId)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-[13px] font-medium text-ink-primary">
                        {row.memberName}
                      </div>
                      <div className="text-xs text-ink-muted">
                        Staff: {row.staffUsername}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-[13px] font-medium text-ink-primary">
                        {row.bookTitle}
                      </div>
                      <div className="font-mono text-xs text-ink-muted">
                        {row.isbn}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                      <div>Out: {row.loanDate}</div>
                      <div>Due: {row.dueDate}</div>
                      {row.returnDate && (
                        <div className="text-status-ok-ink">
                          Ret: {row.returnDate}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.status === "returned" ? (
                        <Badge tone="ok" dot>
                          Returned
                        </Badge>
                      ) : row.status === "overdue" ? (
                        <Badge tone="danger" dot>
                          {row.overdueDays}d overdue
                        </Badge>
                      ) : (
                        <Badge tone="info" dot>
                          Active
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          row.estimatedFine > 0
                            ? "font-semibold text-status-danger-ink"
                            : "text-ink-muted"
                        }
                      >
                        {formatCurrency(row.estimatedFine)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Printer className="h-3.5 w-3.5" />}
                        onClick={() => {
                          if (row.returnDate) {
                            setReprintSlip({
                              kind: "return",
                              confirmed: true,
                              loanId: row.loanId,
                              loanDetailId: row.loanDetailId,
                              libraryName: policy.libraryName,
                              memberName: row.memberName,
                              memberEmail: row.memberEmail,
                              memberPhone: row.memberPhone,
                              bookTitle: row.bookTitle,
                              bookAuthor: row.bookAuthor,
                              isbn: row.isbn,
                              loanDate: row.loanDate,
                              dueDate: row.dueDate,
                              returnDate: row.returnDate,
                              overdueDays: row.overdueDays,
                              fineRatePerDay: policy.fineRatePerDay,
                              fineAmount: row.fineAmount,
                              staffUsername: row.staffUsername,
                            });
                          } else {
                            const siblingItems = items.filter(
                              (i) => i.loanId === row.loanId
                            );
                            setReprintSlip({
                              kind: "borrow",
                              confirmed: true,
                              loanId: row.loanId,
                              libraryName: policy.libraryName,
                              loanDate: row.loanDate,
                              dueDate: row.dueDate,
                              fineRatePerDay: policy.fineRatePerDay,
                              staffUsername: row.staffUsername,
                              member: {
                                memberId: row.memberId,
                                memberName: row.memberName,
                                phone: row.memberPhone,
                                email: row.memberEmail,
                              },
                              books: siblingItems.map((s) => ({
                                bookId: s.bookId,
                                title: s.bookTitle,
                                author: s.bookAuthor,
                                isbn: s.isbn,
                              })),
                            });
                          }
                        }}
                      >
                        Slip
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Reprint Slip SlideOver */}
      <SlideOver
        open={Boolean(reprintSlip)}
        onClose={() => setReprintSlip(null)}
        title={reprintSlip?.kind === "return" ? "Return receipt" : "Borrow slip"}
        description="Official transaction copy formatted for counter printing."
      >
        {reprintSlip && <ReceiptSlip data={reprintSlip} />}
      </SlideOver>
    </div>
  );
}
