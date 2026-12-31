"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  ArrowLeftRight,
  FileBarChart2,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  Plus,
  RotateCcw,
  Library,
} from "lucide-react";
import { cn } from "@/lib/domain/format";
import { Button } from "@/components/ds/Button";
import { CommandPalette } from "@/components/layout/CommandPalette";
import type { SessionPayload } from "@/lib/auth/session";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/books": "Books & Catalog",
  "/members": "Members",
  "/loans": "Borrow & Return",
  "/reports": "Reports",
  "/settings": "Settings",
};

export function AppShell({
  session,
  libraryName,
  overdueCount,
  children,
}: {
  session: SessionPayload;
  libraryName: string;
  overdueCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navGroups: NavGroup[] = [
    {
      label: "Operations",
      items: [
        { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
        {
          href: "/loans",
          label: "Borrow & Return",
          icon: ArrowLeftRight,
          badge: overdueCount > 0 ? overdueCount : undefined,
        },
      ],
    },
    {
      label: "Catalog & Directory",
      items: [
        { href: "/books", label: "Books & Catalog", icon: BookOpen },
        { href: "/members", label: "Members", icon: Users },
      ],
    },
    {
      label: "Oversight",
      items: [
        { href: "/reports", label: "Reports", icon: FileBarChart2 },
        { href: "/settings", label: "Settings", icon: Settings },
      ],
    },
  ];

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

  const currentTitle =
    Object.entries(ROUTE_TITLES).find(
      ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )?.[1] ?? "Workspace";

  const railContent = (
    <div className="flex h-full flex-col bg-rail-bg text-rail-ink select-none">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-rail-border px-5">
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 min-w-0"
        >
          <span className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg bg-rail-accent/15 text-rail-accent border border-rail-accent/25">
            <Library className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[14px] font-semibold tracking-tight text-rail-ink leading-tight">
              {libraryName}
            </div>
            <div className="truncate text-[11px] tracking-[0.01em] text-rail-muted">
              Circulation &amp; Catalog
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-rail-muted hover:bg-rail-hover hover:text-rail-ink lg:hidden cursor-pointer"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-medium tracking-[0.04em] uppercase text-rail-muted/75">
              {group.label}
            </div>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] leading-[1.4] tracking-[0.005em] font-medium transition-colors duration-150",
                        active
                          ? "bg-rail-surface text-rail-ink"
                          : "text-rail-muted hover:bg-rail-hover/70 hover:text-rail-ink"
                      )}
                    >
                      {active && (
                        <span
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-rail-accent"
                          aria-hidden="true"
                        />
                      )}
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-rail-accent" : "text-rail-muted"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className="rounded-full bg-[#8c1d24] px-2 py-0.5 font-mono text-[11px] font-medium text-[#fee2e2] tabular-nums"
                          title={`${item.badge} overdue items`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Signed-in Staff Footer */}
      <div className="border-t border-rail-border p-3.5">
        <div className="flex items-center justify-between gap-2.5 rounded-lg bg-rail-surface px-3 py-2.5 border border-rail-border/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rail-accent/20 font-mono text-xs font-semibold uppercase text-rail-accent">
              {session.username.slice(0, 2)}
            </span>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-medium text-rail-ink leading-tight">
                {session.username}
              </div>
              <div className="truncate text-[11px] text-rail-muted mt-0.5">
                {session.role}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-rail-muted hover:bg-rail-hover hover:text-rail-ink transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-ink-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[256px] lg:shrink-0 no-print">
        <div className="fixed inset-y-0 left-0 w-[256px] z-30">{railContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-[#0d2024]/55"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[268px] max-w-[84vw] h-full shadow-[var(--shadow-overlay)]">
            {railContent}
          </div>
        </div>
      )}

      {/* Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header — overflow-safe on all viewports */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2.5 sm:gap-4 border-b border-border-subtle bg-surface/95 px-3.5 sm:px-6 lg:px-8 backdrop-blur-xs no-print">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary lg:hidden shrink-0 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <span className="hidden xl:inline-flex items-center gap-2 text-xs font-medium text-ink-muted shrink-0">
              <span>Desk</span>
              <span aria-hidden="true">/</span>
              <span className="text-ink-primary font-semibold">{currentTitle}</span>
            </span>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-9 min-w-0 flex-1 max-w-md items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-subtle/70 px-3 text-left text-[13px] text-ink-muted hover:border-border-strong hover:bg-surface transition-colors cursor-pointer overflow-hidden"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Search className="h-4 w-4 shrink-0 text-ink-muted" />
                <span className="truncate sm:hidden">Search catalog...</span>
                <span className="truncate hidden sm:inline">
                  Search books, ISBN, or members...
                </span>
              </span>
              <kbd className="hidden md:inline-flex shrink-0 items-center rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/loans?mode=return" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />}>
                Return
              </Button>
            </Link>
            <Link href="/loans?mode=borrow">
              <Button variant="primary" size="sm" icon={<Plus className="h-4 w-4" />}>
                <span className="hidden sm:inline">Issue loan</span>
                <span className="sm:hidden">Loan</span>
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
