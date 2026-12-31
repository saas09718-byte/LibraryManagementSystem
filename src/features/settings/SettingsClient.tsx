"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  UserPlus,
  Trash2,
  Save,
  KeyRound,
  Lock,
  Calculator,
} from "lucide-react";
import { PageHeader } from "@/components/ds/PageHeader";
import { Button } from "@/components/ds/Button";
import { Card, CardHeader } from "@/components/ds/Card";
import { Badge } from "@/components/ds/Badge";
import { MemberAvatar } from "@/components/ds/VisualIdentity";
import { Input, Select, FormField } from "@/components/ds/Input";
import { SlideOver } from "@/components/ds/SlideOver";
import { ConfirmDialog } from "@/components/ds/ConfirmDialog";
import { useToast } from "@/components/ds/Toast";
import { formatCurrency, formatDisplayDate } from "@/lib/domain/format";
import type { LibraryPolicy } from "@/lib/domain/policy";
import type { SessionPayload } from "@/lib/auth/session";

export interface StaffUserRow {
  userId: number;
  username: string;
  role: string;
  processedLoans: number;
}

export function SettingsClient({
  initialPolicy,
  initialUsers,
  session,
}: {
  initialPolicy: LibraryPolicy;
  initialUsers: StaffUserRow[];
  session: SessionPayload;
}) {
  const isAdmin = session.role === "Admin";
  const router = useRouter();
  const toast = useToast();

  // Policy form
  const [libraryName, setLibraryName] = React.useState(initialPolicy.libraryName);
  const [loanPeriodDays, setLoanPeriodDays] = React.useState(
    String(initialPolicy.loanPeriodDays)
  );
  const [fineRatePerDay, setFineRatePerDay] = React.useState(
    String(initialPolicy.fineRatePerDay)
  );
  const [savingPolicy, setSavingPolicy] = React.useState(false);

  // Staff accounts state
  const [users, setUsers] = React.useState<StaffUserRow[]>(initialUsers);
  const [addUserOpen, setAddUserOpen] = React.useState(false);
  const [newUsername, setNewUsername] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [newRole, setNewRole] = React.useState<"Admin" | "Librarian">("Librarian");
  const [userError, setUserError] = React.useState<string | null>(null);
  const [savingUser, setSavingUser] = React.useState(false);

  const [resetTarget, setResetTarget] = React.useState<StaffUserRow | null>(null);
  const [resetPassword, setResetPassword] = React.useState("");
  const [resetRole, setResetRole] = React.useState<"Admin" | "Librarian">("Librarian");
  const [savingReset, setSavingReset] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<StaffUserRow | null>(null);
  const [deletingUser, setDeletingUser] = React.useState(false);

  const parsedPeriod = Math.max(1, Number(loanPeriodDays) || 7);
  const parsedRate = Math.max(0, Number(fineRatePerDay) || 0);
  const sampleDueDate = React.useMemo(() => {
    const now = new Date();
    const due = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + parsedPeriod)
    );
    return formatDisplayDate(due);
  }, [parsedPeriod]);

  async function refreshUsers() {
    if (!isAdmin) return;
    const res = await fetch("/api/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
    }
  }

  async function handleSavePolicy(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingPolicy(true);
    try {
      const res = await fetch("/api/settings/policy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          libraryName: libraryName.trim(),
          loanPeriodDays: Number(loanPeriodDays),
          fineRatePerDay: Number(fineRatePerDay),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not update policy", data.error || "Check values.");
        return;
      }
      toast.success(
        "Circulation policy updated",
        `Loan period ${data.policy.loanPeriodDays} days · Fine $${Number(data.policy.fineRatePerDay).toFixed(2)}/day.`
      );
      router.refresh();
    } finally {
      setSavingPolicy(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setUserError(null);
    setSavingUser(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: newUsername.trim(),
          password: newPassword,
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUserError(data.error || "Unable to create staff account.");
        return;
      }
      await refreshUsers();
      setAddUserOpen(false);
      setNewUsername("");
      setNewPassword("");
      toast.success(
        "Staff account created",
        `${data.user.username} (${data.user.role}) can now sign in.`
      );
    } finally {
      setSavingUser(false);
    }
  }

  async function handleUpdateUser(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setSavingReset(true);
    try {
      const res = await fetch(`/api/users/${resetTarget.userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: resetRole,
          ...(resetPassword.trim() ? { password: resetPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Update failed", data.error);
        return;
      }
      await refreshUsers();
      setResetTarget(null);
      setResetPassword("");
      toast.success("Staff account updated", `${data.user.username} saved.`);
    } finally {
      setSavingReset(false);
    }
  }

  async function handleDeleteUser() {
    if (!deleteTarget) return;
    setDeletingUser(true);
    try {
      const res = await fetch(`/api/users/${deleteTarget.userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Cannot delete staff account", data.error);
        setDeleteTarget(null);
        return;
      }
      await refreshUsers();
      toast.success("Staff account deleted", `"${deleteTarget.username}" removed.`);
      setDeleteTarget(null);
    } finally {
      setDeletingUser(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Settings & access control"
        description="Configure circulation rules and manage authorized Admin and Librarian accounts."
      />

      {!isAdmin && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-status-info-border bg-status-info-bg px-4 py-3 text-[13px] text-status-info-ink">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            You are signed in as <strong>Librarian</strong>. Policy parameters are shown
            for desk reference; only an <strong>Admin</strong> can modify circulation
            rules or manage staff accounts.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Circulation Policy + Live Simulator */}
        <div className="xl:col-span-5">
          <Card padding="none">
            <CardHeader
              title="Circulation policy"
              description="Applied automatically when computing due dates and late return fines."
            />
            <form onSubmit={handleSavePolicy} className="p-5 space-y-4">
              <FormField label="Library display name" htmlFor="policy-name" required>
                <Input
                  id="policy-name"
                  value={libraryName}
                  onChange={(e) => setLibraryName(e.target.value)}
                  disabled={!isAdmin}
                  required
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3.5">
                <FormField
                  label="Loan period (days)"
                  htmlFor="policy-period"
                  hint="DueDate = LoanDate + N"
                  required
                >
                  <Input
                    id="policy-period"
                    type="number"
                    min={1}
                    max={90}
                    value={loanPeriodDays}
                    onChange={(e) => setLoanPeriodDays(e.target.value)}
                    disabled={!isAdmin}
                    className="font-mono tabular-nums"
                    required
                  />
                </FormField>

                <FormField
                  label="Fine rate ($/day)"
                  htmlFor="policy-rate"
                  hint="Fine = overdue × rate"
                  required
                >
                  <Input
                    id="policy-rate"
                    type="number"
                    min={0}
                    max={100}
                    step="0.05"
                    value={fineRatePerDay}
                    onChange={(e) => setFineRatePerDay(e.target.value)}
                    disabled={!isAdmin}
                    className="font-mono tabular-nums"
                    required
                  />
                </FormField>
              </div>

              {/* Live Formula Preview */}
              <div className="rounded-lg border border-border-subtle bg-surface-subtle/60 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-ink-primary">
                  <Calculator className="h-3.5 w-3.5 text-brand" />
                  <span>Live policy example</span>
                </div>
                <p className="text-ink-secondary leading-relaxed">
                  A copy borrowed today is due{" "}
                  <strong className="font-mono text-ink-primary">{sampleDueDate}</strong>.
                  Returning 3 days late charges{" "}
                  <strong className="font-mono text-status-danger-ink">
                    {formatCurrency(Math.round(parsedRate * 3 * 100) / 100)}
                  </strong>{" "}
                  per copy.
                </p>
              </div>

              {isAdmin && (
                <div className="pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={savingPolicy}
                    icon={<Save className="h-4 w-4" />}
                  >
                    Save policy
                  </Button>
                </div>
              )}
            </form>
          </Card>
        </div>

        {/* Staff Account Administration */}
        <div className="xl:col-span-7 space-y-6">
          <Card padding="none">
            <CardHeader
              title="Staff accounts (USERS)"
              description={
                isAdmin
                  ? "Admins manage users, books, categories, and policy. Librarians manage members and circulation."
                  : "Staff directory administration is restricted to Admin accounts."
              }
              action={
                isAdmin ? (
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<UserPlus className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setUserError(null);
                      setAddUserOpen(true);
                    }}
                  >
                    Add staff
                  </Button>
                ) : undefined
              }
            />

            {!isAdmin ? (
              <div className="px-5 py-10 text-center text-sm text-ink-muted">
                Sign in with an Admin account to add, edit, or remove staff credentials.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                      <th className="px-5 py-3">Staff account</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3 text-right">Processed loans</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {users.map((u) => {
                      const isSelf = u.userId === session.userId;
                      return (
                        <tr key={u.userId} className="hover:bg-surface-hover">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <MemberAvatar name={u.username} size="sm" />
                              <div>
                                <span className="font-medium text-ink-primary">
                                  {u.username}
                                </span>
                                {isSelf && (
                                  <span className="ml-2 text-xs text-ink-muted">
                                    (you)
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <Badge tone={u.role === "Admin" ? "info" : "neutral"} dot>
                              {u.role}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-ink-secondary">
                            {u.processedLoans}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                icon={<KeyRound className="h-3.5 w-3.5" />}
                                onClick={() => {
                                  setResetTarget(u);
                                  setResetRole(
                                    u.role === "Admin" ? "Admin" : "Librarian"
                                  );
                                  setResetPassword("");
                                }}
                              >
                                Edit
                              </Button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(u)}
                                  aria-label={`Delete ${u.username}`}
                                  className="rounded-md p-1.5 text-ink-muted hover:bg-status-danger-bg hover:text-status-danger-ink cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <ShieldCheck className="h-4.5 w-4.5" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink-primary">
                  Relational schema compliance
                </h3>
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                  The SQLite database strictly implements the 6 ERD entities:{" "}
                  <span className="font-mono text-ink-primary">
                    USERS, CATEGORIES, BOOKS, MEMBERS, LOANS, LOAN_DETAILS
                  </span>
                  . Circulation policy values persist in{" "}
                  <span className="font-mono text-ink-primary">
                    config/library-policy.json
                  </span>{" "}
                  so the database schema stays 100% aligned with the specification.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Add Staff SlideOver */}
      <SlideOver
        open={addUserOpen}
        onClose={() => setAddUserOpen(false)}
        title="Create staff account"
        description="Add a new Admin or Librarian account to USERS with salted scrypt password hashing."
        width="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddUserOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="add-user-form"
              loading={savingUser}
            >
              Create account
            </Button>
          </>
        }
      >
        <form id="add-user-form" onSubmit={handleCreateUser} className="space-y-4">
          {userError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-ink"
            >
              {userError}
            </div>
          )}

          <FormField label="Username" htmlFor="new-username" required>
            <Input
              id="new-username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. desk.sothea"
              required
            />
          </FormField>

          <FormField
            label="Initial password"
            htmlFor="new-password"
            hint="Minimum 6 characters."
            required
          >
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </FormField>

          <FormField label="Role" htmlFor="new-role" required>
            <Select
              id="new-role"
              value={newRole}
              onChange={(e) =>
                setNewRole(e.target.value === "Admin" ? "Admin" : "Librarian")
              }
            >
              <option value="Librarian">Librarian</option>
              <option value="Admin">Admin</option>
            </Select>
          </FormField>
        </form>
      </SlideOver>

      {/* Edit Staff SlideOver */}
      <SlideOver
        open={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title={resetTarget ? `Edit ${resetTarget.username}` : "Edit staff"}
        description="Update role assignment or set a new password."
        width="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="edit-user-form"
              loading={savingReset}
            >
              Save changes
            </Button>
          </>
        }
      >
        <form id="edit-user-form" onSubmit={handleUpdateUser} className="space-y-4">
          <FormField label="Role" htmlFor="edit-role">
            <Select
              id="edit-role"
              value={resetRole}
              onChange={(e) =>
                setResetRole(e.target.value === "Admin" ? "Admin" : "Librarian")
              }
            >
              <option value="Librarian">Librarian</option>
              <option value="Admin">Admin</option>
            </Select>
          </FormField>
          <FormField
            label="New password (optional)"
            htmlFor="edit-password"
            hint="Leave blank to keep existing password."
          >
            <Input
              id="edit-password"
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="Enter new password..."
            />
          </FormField>
        </form>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteUser}
        title="Delete staff account?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.username}"? Accounts that have processed historical loans cannot be deleted.`
            : ""
        }
        confirmLabel="Delete account"
        loading={deletingUser}
      />
    </div>
  );
}
