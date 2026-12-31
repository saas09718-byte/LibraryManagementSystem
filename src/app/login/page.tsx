import * as React from "react";
import { redirect } from "next/navigation";
import { Library } from "lucide-react";
import { getAnySession, isDemoMemberLoginEnabled } from "@/lib/auth/session";
import { getLibraryPolicy } from "@/lib/domain/policy";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata = {
  title: "Sign In",
};

export default async function LoginPage() {
  const session = await getAnySession();
  if (session) redirect(session.kind === "member" ? "/my" : "/dashboard");

  const policy = await getLibraryPolicy();

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-canvas">
      {/* Left Architectural Brand Column */}
      <section className="relative hidden lg:flex lg:col-span-5 flex-col justify-between bg-rail-bg text-rail-ink p-10 xl:p-12 overflow-hidden border-r border-rail-border">
        {/* Crisp Architectural Shelf Geometry (pure geometric vectors, low-contrast) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 520"
          fill="none"
          className="pointer-events-none absolute -right-14 bottom-12 w-[340px] opacity-[0.12] text-rail-accent"
        >
          <rect x="24" y="32" width="44" height="210" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="80" y="64" width="36" height="178" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="128" y="16" width="54" height="226" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="194" y="48" width="40" height="194" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <rect x="246" y="84" width="48" height="158" rx="4" stroke="currentColor" strokeWidth="1.5" />
          <line x1="12" y1="256" x2="360" y2="256" stroke="currentColor" strokeWidth="1.5" />
          <rect x="24" y="280" width="136" height="86" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <line x1="42" y1="306" x2="142" y2="306" stroke="currentColor" strokeWidth="1.5" />
          <line x1="42" y1="324" x2="116" y2="324" stroke="currentColor" strokeWidth="1.5" />
          <line x1="42" y1="342" x2="130" y2="342" stroke="currentColor" strokeWidth="1.5" />
          <rect x="176" y="280" width="136" height="86" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <line x1="194" y1="306" x2="294" y2="306" stroke="currentColor" strokeWidth="1.5" />
          <line x1="194" y1="324" x2="262" y2="324" stroke="currentColor" strokeWidth="1.5" />
          <line x1="12" y1="392" x2="360" y2="392" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rail-accent/15 text-rail-accent border border-rail-accent/25">
            <Library className="h-5 w-5" />
          </span>
          <div>
            <div className="text-[15px] font-semibold tracking-tight text-rail-ink">
              {policy.libraryName}
            </div>
            <div className="text-xs text-rail-muted">
              Library Management System
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h2 className="text-[32px] font-semibold tracking-[-0.03em] leading-[1.16] text-rail-ink">
            Every copy accounted for. Every return calculated cleanly.
          </h2>
          <p className="text-[14px] leading-[1.6] text-rail-muted">
            An operational circulation desk for catalog inventory, member
            eligibility, multi-book loans, automatic overdue fines, and
            print-ready slips.
          </p>

          {/* Compact Policy Spec Ledger */}
          <dl className="grid grid-cols-3 gap-4 border-t border-rail-border pt-6">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.04em] text-rail-muted">
                Loan term
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-rail-ink tabular-nums">
                {policy.loanPeriodDays} days
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.04em] text-rail-muted">
                Late fine
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-rail-ink tabular-nums">
                ${policy.fineRatePerDay.toFixed(2)}/d
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.04em] text-rail-muted">
                Schema
              </dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-rail-accent tabular-nums">
                6 Tables
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-rail-border pt-5 text-xs text-rail-muted">
          <span>System Analysis · Group SW8</span>
          <span className="font-mono">Admin &amp; Librarian Portal</span>
        </div>
      </section>

      {/* Right Focused Sign-in Surface */}
      <main className="lg:col-span-7 flex flex-col items-center justify-center px-5 py-12">
        <div className="mb-7 flex items-center gap-2.5 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rail-bg text-rail-accent">
            <Library className="h-4.5 w-4.5" />
          </span>
          <span className="text-base font-semibold text-ink-primary">
            {policy.libraryName}
          </span>
        </div>

        <div className="w-full max-w-[432px] rounded-2xl border border-border-subtle bg-surface p-7 sm:p-9">
          <React.Suspense fallback={<div className="h-88" />}>
            <LoginForm showDemoMember={isDemoMemberLoginEnabled()} />
          </React.Suspense>
        </div>
      </main>
    </div>
  );
}
