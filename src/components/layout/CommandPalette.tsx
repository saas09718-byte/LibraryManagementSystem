"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, BookOpen, Users, ArrowLeftRight, FileBarChart2, Settings, LayoutDashboard, X } from "lucide-react";
import { Badge } from "@/components/ds/Badge";
import { CopyMeter } from "@/components/ds/CopyMeter";

interface SearchBookResult { bookId: number; title: string; author: string; isbn: string; availableCopies: number; totalCopies: number; categoryName: string; }
interface SearchMemberResult { memberId: number; memberName: string; email: string; phone: string; status: string; }

const QUICK_ROUTES = [
  { label: "Issue a new book loan", href: "/loans?mode=borrow", icon: ArrowLeftRight },
  { label: "Process a book return", href: "/loans?mode=return", icon: ArrowLeftRight },
  { label: "Open Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Browse Book Inventory", href: "/books", icon: BookOpen },
  { label: "Manage Members", href: "/members", icon: Users },
  { label: "Generate Reports & CSV", href: "/reports", icon: FileBarChart2 },
  { label: "Circulation Settings", href: "/settings", icon: Settings },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <CommandPaletteDialog onClose={onClose} />;
}

function CommandPaletteDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [books, setBooks] = React.useState<SearchBookResult[]>([]);
  const [members, setMembers] = React.useState<SearchMemberResult[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const trimmedQuery = query.trim();

  React.useEffect(() => {
    if (trimmedQuery.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmedQuery)}`, { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setBooks(data.books ?? []);
          setMembers(data.members ?? []);
        }
      } catch {
        // Ignore abort
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [trimmedQuery]);

  const visibleBooks = trimmedQuery.length >= 2 ? books : [];
  const visibleMembers = trimmedQuery.length >= 2 ? members : [];

  const navigate = (href: string) => { onClose(); router.push(href); };
  const filteredRoutes = trimmedQuery
    ? QUICK_ROUTES.filter((r) => r.label.toLowerCase().includes(trimmedQuery.toLowerCase()))
    : QUICK_ROUTES;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh] no-print" role="dialog" aria-modal="true" aria-label="Quick desk search">
      <div className="fixed inset-0 bg-[#0e2228]/45" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-[var(--shadow-overlay)] animate-popover-in">
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3">
          <Search className="h-4.5 w-4.5 shrink-0 text-ink-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search books by title, author, ISBN, or search members..."
            className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close quick search" className="rounded p-1 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {trimmedQuery.length >= 2 && (
            <>
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Books {loading ? "· searching..." : `(${visibleBooks.length})`}
              </div>
              {visibleBooks.length === 0 && !loading ? (
                <p className="px-3 py-2 text-xs text-ink-muted">No matching books in catalog.</p>
              ) : (
                <div className="space-y-0.5 mb-2">
                  {visibleBooks.map((book) => (
                    <button key={book.bookId} type="button" onClick={() => navigate(`/books?q=${encodeURIComponent(book.isbn)}`)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-surface-subtle transition-colors cursor-pointer">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink-primary">{book.title}</div>
                        <div className="truncate text-xs text-ink-muted">{book.author} · <span className="font-mono">{book.isbn}</span></div>
                      </div>
                      <CopyMeter available={book.availableCopies} total={book.totalCopies} compact />
                    </button>
                  ))}
                </div>
              )}

              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Members ({visibleMembers.length})</div>
              {visibleMembers.length === 0 && !loading ? (
                <p className="px-3 py-2 text-xs text-ink-muted">No matching members.</p>
              ) : (
                <div className="space-y-0.5 mb-2">
                  {visibleMembers.map((member) => (
                    <button key={member.memberId} type="button" onClick={() => navigate(`/members?q=${encodeURIComponent(member.memberName)}`)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-surface-subtle transition-colors cursor-pointer">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink-primary">{member.memberName}</div>
                        <div className="truncate text-xs text-ink-muted">{member.email} · {member.phone}</div>
                      </div>
                      <Badge tone={member.status === "active" ? "ok" : "danger"} dot>{member.status === "active" ? "Active" : "Inactive"}</Badge>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {filteredRoutes.length > 0 && (
            <>
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Quick Actions</div>
              <div className="space-y-0.5">
                {filteredRoutes.map((route) => {
                  const Icon = route.icon;
                  return (
                    <button key={route.href} type="button" onClick={() => navigate(route.href)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer">
                      <Icon className="h-4 w-4 text-brand shrink-0" />
                      <span>{route.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle bg-surface-subtle/60 px-4 py-2 text-[11px] text-ink-muted">
          <span>Type at least 2 characters to search catalog &amp; members</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
