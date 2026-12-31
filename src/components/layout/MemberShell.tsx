"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Library, LogOut, UserRound } from "lucide-react";
import { cn } from "@/lib/domain/format";
import { Badge } from "@/components/ds/Badge";
import { MemberAvatar } from "@/components/ds/VisualIdentity";

const NAV = [
  { href: "/my", label: "My account", icon: UserRound, exact: true },
  { href: "/my/catalog", label: "Browse catalog", icon: BookOpen, exact: false },
];

export function MemberShell({
  memberName,
  libraryName,
  children,
}: {
  memberName: string;
  libraryName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = React.useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <header className="sticky top-0 z-20 border-b border-rail-border bg-rail-bg text-rail-ink">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/my" className="flex min-w-0 items-center gap-3">
            <span className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg border border-rail-accent/25 bg-rail-accent/15 text-rail-accent">
              <Library className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold leading-tight tracking-tight">
                {libraryName}
              </span>
              <span className="block truncate text-[11px] text-rail-muted">
                Member portal
              </span>
            </span>
          </Link>

          <nav aria-label="Member navigation" className="hidden items-center gap-1 sm:flex">
            {NAV.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                    active
                      ? "bg-rail-surface text-rail-ink"
                      : "text-rail-muted hover:bg-rail-hover/70 hover:text-rail-ink"
                  )}
                >
                  <Icon className={cn("h-4 w-4", active ? "text-rail-accent" : "")} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden text-[13px] font-medium md:inline">{memberName}</span>
            <MemberAvatar name={memberName} size="sm" />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              title="Sign out"
              aria-label="Sign out"
              className="cursor-pointer rounded-lg p-1.5 text-rail-muted transition-colors hover:bg-rail-hover hover:text-rail-ink disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav
          aria-label="Member navigation"
          className="flex gap-1 border-t border-rail-border px-3 py-1.5 sm:hidden"
        >
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex-1 rounded-lg px-3 py-2 text-center text-[13px] font-medium",
                  active ? "bg-rail-surface text-rail-ink" : "text-rail-muted"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <div className="border-b border-status-info-border bg-status-info-bg">
        <div className="mx-auto flex max-w-[1100px] items-center gap-2 px-4 py-2 text-xs text-status-info-ink sm:px-6">
          <Badge tone="info">Demo</Badge>
          <span>Read-only member view. Borrowing and returns are handled at the circulation desk.</span>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1100px] px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
