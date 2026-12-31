"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, AlertCircle, Lock, User, ArrowRight } from "lucide-react";
import { Button } from "@/components/ds/Button";
import { Input, FormField } from "@/components/ds/Input";

export function LoginForm({ showDemoMember = false }: { showDemoMember?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError("Enter both your username (or member e-mail) and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid username or password.");
        return;
      }

      // Server decides the home screen by account type (staff desk vs member portal).
      const home: string = data.redirectTo || "/dashboard";
      const isMember = home.startsWith("/my");
      const wanted = nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : null;
      const allowed =
        wanted && (isMember ? wanted.startsWith("/my") : !wanted.startsWith("/my"));
      router.push(allowed && wanted ? wanted : home);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role: "admin" | "librarian" | "member") {
    setError(null);
    if (role === "admin") {
      setUsername("admin");
      setPassword("admin123");
    } else if (role === "librarian") {
      setUsername("librarian");
      setPassword("librarian123");
    } else {
      setUsername("sokha.chan@setec.edu.kh");
      setPassword("member123");
    }
  }

  return (
    <div className="w-full">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink-primary">
          Sign in
        </h1>
        <p className="mt-1.5 text-[13.5px] text-ink-secondary leading-relaxed">
          Staff sign in with Admin or Librarian credentials to open the desk.
          {showDemoMember && " Members sign in with their registered e-mail."}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-3 text-[13px] text-status-danger-ink"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <FormField label="Username" htmlFor="login-username" required>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <Input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={showDemoMember ? "Username or member e-mail" : "admin or librarian"}
              className="pl-9 h-10"
              hasError={Boolean(error)}
            />
          </div>
        </FormField>

        <FormField label="Password" htmlFor="login-password" required>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <Input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="pl-9 pr-10 h-10"
              hasError={Boolean(error)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink-primary cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </FormField>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="w-full mt-2"
        >
          <span>Sign in to circulation desk</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-6 border-t border-border-subtle pt-5">
        <p className="text-xs font-medium text-ink-muted mb-2.5">
          Quick-fill demo accounts
        </p>
        <div className={showDemoMember ? "grid grid-cols-1 sm:grid-cols-3 gap-2.5" : "grid grid-cols-2 gap-2.5"}>
          <button
            type="button"
            onClick={() => fillDemo("admin")}
            className="flex flex-col items-start rounded-lg border border-border-subtle bg-surface-subtle/50 px-3 py-2.5 text-left hover:border-brand/50 hover:bg-brand-soft/40 transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-ink-primary">Admin</span>
            <span className="mt-0.5 font-mono text-[11px] text-ink-muted">
              admin / admin123
            </span>
          </button>
          <button
            type="button"
            onClick={() => fillDemo("librarian")}
            className="flex flex-col items-start rounded-lg border border-border-subtle bg-surface-subtle/50 px-3 py-2.5 text-left hover:border-brand/50 hover:bg-brand-soft/40 transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-ink-primary">Librarian</span>
            <span className="mt-0.5 font-mono text-[11px] text-ink-muted">
              librarian / librarian123
            </span>
          </button>
          {showDemoMember && (
            <button
              type="button"
              onClick={() => fillDemo("member")}
              className="flex flex-col items-start rounded-lg border border-border-subtle bg-surface-subtle/50 px-3 py-2.5 text-left hover:border-brand/50 hover:bg-brand-soft/40 transition-colors cursor-pointer min-w-0"
            >
              <span className="text-xs font-semibold text-ink-primary">Member</span>
              <span className="mt-0.5 w-full truncate font-mono text-[11px] text-ink-muted">
                sokha.chan@… / member123
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
