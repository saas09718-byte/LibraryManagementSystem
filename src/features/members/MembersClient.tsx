"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  UserPlus,
  Pencil,
  History,
  Users,
  Phone,
  Mail,
  ArrowLeftRight,
} from "lucide-react";
import { PageHeader } from "@/components/ds/PageHeader";
import { Button } from "@/components/ds/Button";
import { Card } from "@/components/ds/Card";
import { MetricStrip } from "@/components/ds/MetricStrip";
import { Badge } from "@/components/ds/Badge";
import { MemberAvatar } from "@/components/ds/VisualIdentity";
import { Input, Select, SearchInput, FormField } from "@/components/ds/Input";
import { SegmentedControl } from "@/components/ds/SegmentedControl";
import { SlideOver } from "@/components/ds/SlideOver";
import { EmptyState } from "@/components/ds/EmptyState";
import { useToast } from "@/components/ds/Toast";
import {
  formatCurrency,
  formatDisplayDate,
  formatLoanCode,
  formatMemberCode,
} from "@/lib/domain/format";

export interface MemberRow {
  memberId: number;
  memberName: string;
  phone: string;
  email: string;
  status: string;
  activeLoans: number;
  overdueLoans: number;
  totalBorrows: number;
  totalFines: number;
}

interface MemberHistory {
  memberId: number;
  memberName: string;
  phone: string;
  email: string;
  status: string;
  loans: Array<{
    loanId: number;
    loanDate: string;
    dueDate: string;
    processedBy: string;
    items: Array<{
      loanDetailId: number;
      bookId: number;
      title: string;
      isbn: string;
      returnDate: string | null;
      fineAmount: number;
    }>;
  }>;
}

type MemberFilter = "all" | "active" | "inactive" | "overdue";

export function MembersClient({ initialMembers }: { initialMembers: MemberRow[] }) {
  const searchParams = useSearchParams();
  const toast = useToast();

  const [members, setMembers] = React.useState<MemberRow[]>(initialMembers);
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = React.useState<MemberFilter>("all");

  // Add/Edit SlideOver
  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<MemberRow | null>(null);
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<"active" | "inactive">("active");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // History SlideOver
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const [historyData, setHistoryData] = React.useState<MemberHistory | null>(null);
  const [historyLoading, setHistoryLoading] = React.useState(false);

  const urlQueryParam = searchParams.get("q");
  const [prevUrlQuery, setPrevUrlQuery] = React.useState(urlQueryParam);
  if (urlQueryParam !== prevUrlQuery) {
    setPrevUrlQuery(urlQueryParam);
    if (urlQueryParam !== null) setQuery(urlQueryParam);
  }

  async function refreshMembers() {
    const res = await fetch("/api/members");
    if (res.ok) {
      const data = await res.json();
      setMembers(data.members);
    }
  }

  function openAdd() {
    setEditing(null);
    setName("");
    setPhone("");
    setEmail("");
    setStatus("active");
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(member: MemberRow) {
    setHistoryOpen(false);
    setEditing(member);
    setName(member.memberName);
    setPhone(member.phone);
    setEmail(member.email);
    setStatus(member.status === "inactive" ? "inactive" : "active");
    setFormError(null);
    setFormOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const url = editing ? `/api/members/${editing.memberId}` : "/api/members";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberName: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Unable to save member.");
        return;
      }

      await refreshMembers();
      setFormOpen(false);
      toast.success(
        editing ? "Member updated" : "Member registered",
        `${name.trim()} is set to ${status}.`
      );
    } catch {
      setFormError("Network error while saving member.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(member: MemberRow) {
    const nextStatus = member.status === "active" ? "inactive" : "active";
    const res = await fetch(`/api/members/${member.memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        memberName: member.memberName,
        phone: member.phone,
        email: member.email,
        status: nextStatus,
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      toast.error("Status update failed", data.error || "Try again.");
      return;
    }
    await refreshMembers();
    toast.info("Member status updated", `${member.memberName} is now ${nextStatus}.`);
  }

  async function openHistory(member: MemberRow) {
    setHistoryOpen(true);
    setHistoryData(null);
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/members/${member.memberId}`);
      if (res.ok) {
        const data = await res.json();
        setHistoryData(data.member);
      }
    } finally {
      setHistoryLoading(false);
    }
  }

  const activeCount = members.filter((m) => m.status === "active").length;
  const inactiveCount = members.length - activeCount;
  const borrowingCount = members.filter((m) => m.activeLoans > 0).length;
  const overdueMembersCount = members.filter((m) => m.overdueLoans > 0).length;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter === "active" && m.status !== "active") return false;
      if (statusFilter === "inactive" && m.status !== "inactive") return false;
      if (statusFilter === "overdue" && m.overdueLoans === 0) return false;
      if (q) {
        const hay = `${m.memberName} ${m.email} ${m.phone} ${formatMemberCode(m.memberId)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [members, query, statusFilter]);

  return (
    <div>
      <PageHeader
        title="Member directory"
        description="Manage student and faculty borrower accounts. Inactive members are automatically blocked at checkout."
        actions={
          <Button
            variant="primary"
            icon={<UserPlus className="h-4 w-4" />}
            onClick={openAdd}
          >
            Register member
          </Button>
        }
      />

      <MetricStrip
        className="mb-6"
        items={[
          {
            label: "Registered members",
            value: members.length,
            detail: `${activeCount} active · ${inactiveCount} inactive`,
          },
          {
            label: "Borrowing eligibility",
            value: `${members.length > 0 ? Math.round((activeCount / members.length) * 100) : 0}%`,
            detail: `${activeCount} accounts cleared for checkout`,
            progress: members.length > 0 ? Math.round((activeCount / members.length) * 100) : 0,
            tone: "ok",
          },
          {
            label: "Currently borrowing",
            value: borrowingCount,
            detail: "Members with unreturned copies out",
            tone: "info",
          },
          {
            label: "Members with overdue",
            value: overdueMembersCount,
            detail:
              overdueMembersCount > 0
                ? "Follow-up recommended"
                : "No members currently overdue",
            tone: overdueMembersCount > 0 ? "danger" : "ok",
          },
        ]}
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl<MemberFilter>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "all", label: "All", count: members.length },
            { value: "active", label: "Active", count: activeCount },
            { value: "inactive", label: "Inactive", count: inactiveCount },
            { value: "overdue", label: "Overdue", count: overdueMembersCount },
          ]}
        />
      </div>

      <Card padding="none">
        <div className="border-b border-border-subtle p-4">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search by name, phone, email, or member ID..."
            className="max-w-lg"
            aria-label="Search members"
          />
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No matching members"
            description="No members match your current filter. Register a new member or clear the search query."
            action={
              <Button variant="primary" onClick={openAdd}>
                Register member
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                  <th className="px-5 py-3">Member</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Circulation</th>
                  <th className="px-4 py-3 text-right">Fines recorded</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((m) => (
                  <tr
                    key={m.memberId}
                    className="hover:bg-surface-hover transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <MemberAvatar
                          name={m.memberName}
                          inactive={m.status !== "active"}
                        />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openHistory(m)}
                            className="font-medium text-ink-primary hover:text-brand transition-colors cursor-pointer text-left"
                          >
                            {m.memberName}
                          </button>
                          <div className="mt-0.5 font-mono text-xs text-ink-muted">
                            {formatMemberCode(m.memberId)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-ink-primary">
                        <Phone className="h-3 w-3 text-ink-muted shrink-0" />
                        <span className="font-mono">{m.phone}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span>{m.email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-medium text-ink-primary tabular-nums">
                          {m.activeLoans} active
                        </span>
                        <span className="text-ink-muted">· {m.totalBorrows} total</span>
                        {m.overdueLoans > 0 && (
                          <Badge tone="danger" dot>
                            {m.overdueLoans} overdue
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <span
                        className={
                          m.totalFines > 0
                            ? "font-semibold text-status-danger-ink"
                            : "text-ink-muted"
                        }
                      >
                        {formatCurrency(m.totalFines)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(m)}
                        title="Click to toggle active/inactive status"
                        className="cursor-pointer"
                      >
                        <Badge tone={m.status === "active" ? "ok" : "danger"} dot>
                          {m.status === "active" ? "Active" : "Inactive"}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {m.status === "active" && (
                          <Link
                            href={`/loans?mode=borrow&memberId=${m.memberId}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary hover:border-brand hover:bg-brand-soft/40 hover:text-brand transition-colors"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            Loan
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openHistory(m)}
                          aria-label={`View history for ${m.memberName}`}
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors cursor-pointer"
                        >
                          <History className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          aria-label={`Edit ${m.memberName}`}
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Register / Edit Member Drawer */}
      <SlideOver
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit member profile" : "Register new member"}
        description={
          editing
            ? `Updating ${formatMemberCode(editing.memberId)}`
            : "Add a student or faculty borrower to MEMBERS."
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="member-form"
              loading={saving}
            >
              {editing ? "Save changes" : "Register member"}
            </Button>
          </>
        }
      >
        <form id="member-form" onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-ink"
            >
              {formError}
            </div>
          )}

          <FormField label="Full name" htmlFor="member-name" required>
            <Input
              id="member-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Channary Pich"
              required
            />
          </FormField>

          <FormField label="Phone number" htmlFor="member-phone" required>
            <Input
              id="member-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="012-555-829"
              className="font-mono"
              required
            />
          </FormField>

          <FormField label="Email address" htmlFor="member-email" required>
            <Input
              id="member-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="member@setec.edu.kh"
              required
            />
          </FormField>

          <FormField
            label="Membership status"
            htmlFor="member-status"
            hint="Inactive members are blocked from borrowing new books."
          >
            <Select
              id="member-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value === "inactive" ? "inactive" : "active")
              }
            >
              <option value="active">Active (eligible to borrow)</option>
              <option value="inactive">Inactive (borrowing suspended)</option>
            </Select>
          </FormField>
        </form>
      </SlideOver>

      {/* Member Dossier & Loan History Drawer */}
      <SlideOver
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={historyData ? historyData.memberName : "Member dossier"}
        description={
          historyData
            ? `${formatMemberCode(historyData.memberId)} · ${historyData.email} · ${historyData.phone}`
            : "Loading borrower circulation history..."
        }
        width="lg"
        footer={
          historyData ? (
            <>
              <Button
                variant="secondary"
                onClick={() => {
                  const row = members.find((m) => m.memberId === historyData.memberId);
                  if (row) openEdit(row);
                }}
              >
                Edit profile
              </Button>
              {historyData.status === "active" && (
                <Link href={`/loans?mode=borrow&memberId=${historyData.memberId}`}>
                  <Button variant="primary" icon={<ArrowLeftRight className="h-4 w-4" />}>
                    New loan
                  </Button>
                </Link>
              )}
            </>
          ) : undefined
        }
      >
        {historyLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-lg bg-surface-subtle animate-pulse" />
            ))}
          </div>
        ) : !historyData || historyData.loans.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No loans recorded yet"
            description="This member has not borrowed any books yet."
          />
        ) : (
          <div className="space-y-4">
            {historyData.loans.map((loan) => (
              <div
                key={loan.loanId}
                className="rounded-lg border border-border-subtle overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-subtle/70 px-4 py-2.5 text-xs border-b border-border-subtle">
                  <span className="font-mono font-semibold text-ink-primary">
                    {formatLoanCode(loan.loanId)}
                  </span>
                  <span className="text-ink-secondary tabular-nums">
                    Borrowed {formatDisplayDate(loan.loanDate)} · Due{" "}
                    {formatDisplayDate(loan.dueDate)} · Staff: {loan.processedBy}
                  </span>
                </div>
                <div className="divide-y divide-border-subtle">
                  {loan.items.map((item) => (
                    <div
                      key={item.loanDetailId}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-ink-primary">
                          {item.title}
                        </div>
                        <div className="font-mono text-xs text-ink-muted">
                          {item.isbn}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {item.returnDate ? (
                          <>
                            <Badge tone="ok" dot>
                              Returned {formatDisplayDate(item.returnDate)}
                            </Badge>
                            {item.fineAmount > 0 && (
                              <span className="font-mono text-xs font-medium text-status-danger-ink">
                                {formatCurrency(item.fineAmount)}
                              </span>
                            )}
                          </>
                        ) : (
                          <Link
                            href={`/loans?mode=return&detailId=${item.loanDetailId}`}
                            className="inline-flex items-center rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-brand hover:border-brand transition-colors"
                          >
                            Check in
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </SlideOver>
    </div>
  );
}
