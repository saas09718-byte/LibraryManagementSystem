"use client";

import * as React from "react";
import { SearchX } from "lucide-react";
import { PageHeader } from "@/components/ds/PageHeader";
import { Card } from "@/components/ds/Card";
import { Badge } from "@/components/ds/Badge";
import { CopyMeter } from "@/components/ds/CopyMeter";
import { EmptyState } from "@/components/ds/EmptyState";
import { SearchInput, Select } from "@/components/ds/Input";
import { CategoryTag } from "@/components/ds/VisualIdentity";

interface CatalogBook {
  bookId: number;
  title: string;
  author: string;
  isbn: string;
  categoryName: string;
  totalCopies: number;
  availableCopies: number;
}

export function MemberCatalogClient({
  books,
  categories,
}: {
  books: CatalogBook[];
  categories: string[];
}) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [onlyAvailable, setOnlyAvailable] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (category !== "all" && b.categoryName !== category) return false;
      if (onlyAvailable && b.availableCopies === 0) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q)
      );
    });
  }, [books, query, category, onlyAvailable]);

  return (
    <div>
      <PageHeader
        title="Browse catalog"
        description="See what is on the shelf right now. Ask the circulation desk to issue anything you want to borrow."
      />

      <Card padding="none">
        <div className="flex flex-col gap-3 border-b border-border-subtle p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search title, author or ISBN..."
              aria-label="Search catalog"
            />
          </div>
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="sm:w-48"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-secondary select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-brand)]"
            />
            Available only
          </label>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No books match"
            description="Try a different title, author or category."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                  <th className="px-5 py-3">Title</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">ISBN</th>
                  <th className="px-4 py-3">Copies</th>
                  <th className="px-5 py-3">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filtered.map((b) => (
                  <tr key={b.bookId} className="transition-colors hover:bg-surface-hover">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-ink-primary">{b.title}</div>
                      <div className="text-xs text-ink-muted">{b.author}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <CategoryTag name={b.categoryName} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-ink-secondary">
                      {b.isbn}
                    </td>
                    <td className="px-4 py-3.5">
                      <CopyMeter available={b.availableCopies} total={b.totalCopies} compact />
                    </td>
                    <td className="px-5 py-3.5">
                      {b.availableCopies > 0 ? (
                        <Badge tone="ok" dot>Available</Badge>
                      ) : (
                        <Badge tone="danger" dot>All copies out</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
