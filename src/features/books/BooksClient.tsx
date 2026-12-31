"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  Tags,
  Pencil,
  Trash2,
  ArrowLeftRight,
  BookOpen,
  Check,
  X,
  List,
  LayoutGrid,
} from "lucide-react";
import { PageHeader } from "@/components/ds/PageHeader";
import { Button } from "@/components/ds/Button";
import { Card } from "@/components/ds/Card";
import { Badge } from "@/components/ds/Badge";
import { CopyMeter } from "@/components/ds/CopyMeter";
import { CategoryTag, getCategoryColor } from "@/components/ds/VisualIdentity";
import { Input, Select, SearchInput, FormField } from "@/components/ds/Input";
import { SegmentedControl } from "@/components/ds/SegmentedControl";
import { SlideOver } from "@/components/ds/SlideOver";
import { ConfirmDialog } from "@/components/ds/ConfirmDialog";
import { EmptyState } from "@/components/ds/EmptyState";
import { useToast } from "@/components/ds/Toast";
import { formatBookCode } from "@/lib/domain/format";
import type { StaffRole } from "@/lib/auth/session";

export interface BookRow {
  bookId: number;
  categoryId: number;
  categoryName: string;
  title: string;
  author: string;
  isbn: string;
  totalCopies: number;
  availableCopies: number;
  activeLoans: number;
}

export interface CategoryRow {
  categoryId: number;
  categoryName: string;
  bookCount: number;
}

type StockFilter = "all" | "available" | "low" | "out";
type ViewMode = "table" | "grid";

export function BooksClient({
  initialBooks,
  initialCategories,
  role,
}: {
  initialBooks: BookRow[];
  initialCategories: CategoryRow[];
  role: StaffRole;
}) {
  const isAdmin = role === "Admin";
  const searchParams = useSearchParams();
  const toast = useToast();

  const [books, setBooks] = React.useState<BookRow[]>(initialBooks);
  const [categories, setCategories] = React.useState<CategoryRow[]>(initialCategories);
  const [query, setQuery] = React.useState(searchParams.get("q") ?? "");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [stockFilter, setStockFilter] = React.useState<StockFilter>("all");
  const [sortBy, setSortBy] = React.useState("title");
  const [viewMode, setViewMode] = React.useState<ViewMode>("table");

  // Book inspect drawer
  const [inspectBook, setInspectBook] = React.useState<BookRow | null>(null);

  // Add/Edit SlideOver state
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingBook, setEditingBook] = React.useState<BookRow | null>(null);
  const [formTitle, setFormTitle] = React.useState("");
  const [formAuthor, setFormAuthor] = React.useState("");
  const [formIsbn, setFormIsbn] = React.useState("");
  const [formCategoryId, setFormCategoryId] = React.useState<string>("");
  const [formTotalCopies, setFormTotalCopies] = React.useState("3");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [savingBook, setSavingBook] = React.useState(false);

  // Delete book dialog
  const [deletingBook, setDeletingBook] = React.useState<BookRow | null>(null);
  const [deletingBusy, setDeletingBusy] = React.useState(false);

  // Categories drawer state
  const [catDrawerOpen, setCatDrawerOpen] = React.useState(false);
  const [newCatName, setNewCatName] = React.useState("");
  const [savingCat, setSavingCat] = React.useState(false);
  const [editingCatId, setEditingCatId] = React.useState<number | null>(null);
  const [editingCatName, setEditingCatName] = React.useState("");

  const urlQueryParam = searchParams.get("q");
  const [prevUrlQuery, setPrevUrlQuery] = React.useState(urlQueryParam);
  if (urlQueryParam !== prevUrlQuery) {
    setPrevUrlQuery(urlQueryParam);
    if (urlQueryParam !== null) setQuery(urlQueryParam);
  }

  async function refreshCatalog() {
    const [booksRes, catsRes] = await Promise.all([
      fetch("/api/books"),
      fetch("/api/categories"),
    ]);
    if (booksRes.ok) {
      const data = await booksRes.json();
      setBooks(data.books);
    }
    if (catsRes.ok) {
      const data = await catsRes.json();
      setCategories(data.categories);
    }
  }

  function openAddBook() {
    setInspectBook(null);
    setEditingBook(null);
    setFormTitle("");
    setFormAuthor("");
    setFormIsbn("");
    setFormCategoryId(categories[0] ? String(categories[0].categoryId) : "");
    setFormTotalCopies("3");
    setFormError(null);
    setDrawerOpen(true);
  }

  function openEditBook(book: BookRow) {
    setInspectBook(null);
    setEditingBook(book);
    setFormTitle(book.title);
    setFormAuthor(book.author);
    setFormIsbn(book.isbn);
    setFormCategoryId(String(book.categoryId));
    setFormTotalCopies(String(book.totalCopies));
    setFormError(null);
    setDrawerOpen(true);
  }

  async function handleSaveBook(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavingBook(true);

    try {
      const payload = {
        title: formTitle.trim(),
        author: formAuthor.trim(),
        isbn: formIsbn.trim(),
        categoryId: Number(formCategoryId),
        totalCopies: Number(formTotalCopies),
      };

      const url = editingBook ? `/api/books/${editingBook.bookId}` : "/api/books";
      const method = editingBook ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Unable to save book.");
        return;
      }

      await refreshCatalog();
      setDrawerOpen(false);
      toast.success(
        editingBook ? "Book updated" : "Book added to catalog",
        `"${data.book.title}" is now ${data.book.availableCopies}/${data.book.totalCopies} available.`
      );
    } catch {
      setFormError("Network error while saving book.");
    } finally {
      setSavingBook(false);
    }
  }

  async function handleDeleteBook() {
    if (!deletingBook) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(`/api/books/${deletingBook.bookId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Cannot delete book", data.error || "Operation blocked.");
        setDeletingBook(null);
        return;
      }
      await refreshCatalog();
      toast.success("Book removed", `"${deletingBook.title}" was deleted from the catalog.`);
      setDeletingBook(null);
      setInspectBook(null);
    } finally {
      setDeletingBusy(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setSavingCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryName: newCatName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Category not added", data.error || "Check name and try again.");
        return;
      }
      setNewCatName("");
      await refreshCatalog();
      toast.success("Category created", `"${data.category.categoryName}" added.`);
    } finally {
      setSavingCat(false);
    }
  }

  async function handleRenameCategory(categoryId: number) {
    if (!editingCatName.trim()) return;
    const res = await fetch(`/api/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryName: editingCatName.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Rename failed", data.error || "Could not update category.");
      return;
    }
    setEditingCatId(null);
    await refreshCatalog();
    toast.success("Category updated", `Renamed to "${data.category.categoryName}".`);
  }

  async function handleDeleteCategory(cat: CategoryRow) {
    const res = await fetch(`/api/categories/${cat.categoryId}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error("Cannot delete category", data.error);
      return;
    }
    await refreshCatalog();
    toast.success("Category deleted", `"${cat.categoryName}" removed.`);
  }

  const counts = React.useMemo(
    () => ({
      all: books.length,
      available: books.filter((b) => b.availableCopies > 0).length,
      low: books.filter((b) => b.availableCopies === 1).length,
      out: books.filter((b) => b.availableCopies === 0).length,
    }),
    [books]
  );

  const filteredBooks = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return books
      .filter((b) => {
        if (categoryFilter !== "all" && String(b.categoryId) !== categoryFilter) return false;
        if (stockFilter === "available" && b.availableCopies <= 0) return false;
        if (stockFilter === "low" && b.availableCopies !== 1) return false;
        if (stockFilter === "out" && b.availableCopies !== 0) return false;
        if (q) {
          const hay = `${b.title} ${b.author} ${b.isbn} ${b.categoryName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "author") return a.author.localeCompare(b.author);
        if (sortBy === "available") return a.availableCopies - b.availableCopies;
        if (sortBy === "newest") return b.bookId - a.bookId;
        return a.title.localeCompare(b.title);
      });
  }, [books, query, categoryFilter, stockFilter, sortBy]);

  const totalCopies = filteredBooks.reduce((s, b) => s + b.totalCopies, 0);
  const availableCopies = filteredBooks.reduce((s, b) => s + b.availableCopies, 0);

  return (
    <div>
      <PageHeader
        title="Book catalog"
        description={`${filteredBooks.length} matching titles · ${availableCopies} of ${totalCopies} copies currently on shelf`}
        actions={
          <>
            {isAdmin && (
              <Button
                variant="secondary"
                icon={<Tags className="h-4 w-4" />}
                onClick={() => setCatDrawerOpen(true)}
              >
                Categories ({categories.length})
              </Button>
            )}
            {isAdmin && (
              <Button
                variant="primary"
                icon={<Plus className="h-4 w-4" />}
                onClick={openAddBook}
              >
                Add book
              </Button>
            )}
          </>
        }
      />

      {/* Top Filter & View Controls */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SegmentedControl<StockFilter>
          value={stockFilter}
          onChange={setStockFilter}
          options={[
            { value: "all", label: "All", count: counts.all },
            { value: "available", label: "Available", count: counts.available },
            { value: "low", label: "Low stock", count: counts.low },
            { value: "out", label: "Out of stock", count: counts.out },
          ]}
        />

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <div className="inline-flex items-center rounded-lg border border-border-subtle bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              aria-pressed={viewMode === "table"}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-surface-subtle text-ink-primary"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Shelf grid view"
              aria-pressed={viewMode === "grid"}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-surface-subtle text-ink-primary"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Shelf</span>
            </button>
          </div>
        </div>
      </div>

      <Card padding="none">
        {/* Clean Single-Row Search & Select Bar */}
        <div className="flex flex-col gap-2.5 border-b border-border-subtle p-4 md:flex-row md:items-center">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search by title, author, or ISBN..."
            className="flex-1 min-w-0"
            aria-label="Search books"
          />
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={String(c.categoryId)}>
                  {c.categoryName} ({c.bookCount})
                </option>
              ))}
            </Select>

            <Select
              aria-label="Sort books"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full sm:w-44"
            >
              <option value="title">Sort: Title A–Z</option>
              <option value="author">Sort: Author A–Z</option>
              <option value="available">Sort: Lowest stock</option>
              <option value="newest">Sort: Recently added</option>
            </Select>
          </div>
        </div>

        {/* Empty State */}
        {filteredBooks.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No matching books"
            description="Adjust your search query, category filter, or stock status tab to see matching titles."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setCategoryFilter("all");
                  setStockFilter("all");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border-subtle bg-surface-subtle/60 text-xs font-medium text-ink-secondary">
                  <th className="px-5 py-3">Title &amp; Author</th>
                  <th className="px-4 py-3">ISBN</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Shelf availability</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredBooks.map((book) => {
                  const statusBadge =
                    book.availableCopies === 0 ? (
                      <Badge tone="danger" dot>
                        Out of stock
                      </Badge>
                    ) : book.availableCopies === 1 ? (
                      <Badge tone="warn" dot>
                        Low stock
                      </Badge>
                    ) : (
                      <Badge tone="ok" dot>
                        Available
                      </Badge>
                    );

                  return (
                    <tr
                      key={book.bookId}
                      className="group hover:bg-surface-hover transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => setInspectBook(book)}
                          className="text-left font-medium text-ink-primary hover:text-brand transition-colors cursor-pointer"
                        >
                          {book.title}
                        </button>
                        <div className="mt-0.5 text-xs text-ink-muted">
                          {book.author} ·{" "}
                          <span className="font-mono">
                            {formatBookCode(book.bookId)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-secondary whitespace-nowrap">
                        {book.isbn}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <CategoryTag name={book.categoryName} />
                      </td>
                      <td className="px-4 py-3.5">
                        <CopyMeter
                          available={book.availableCopies}
                          total={book.totalCopies}
                        />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {statusBadge}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {book.availableCopies > 0 && (
                            <Link
                              href={`/loans?mode=borrow&bookId=${book.bookId}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary hover:border-brand hover:bg-brand-soft/40 hover:text-brand transition-colors"
                            >
                              <ArrowLeftRight className="h-3 w-3" />
                              Borrow
                            </Link>
                          )}
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditBook(book)}
                                aria-label={`Edit ${book.title}`}
                                className="rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingBook(book)}
                                aria-label={`Delete ${book.title}`}
                                className="rounded-md p-1.5 text-ink-muted hover:bg-status-danger-bg hover:text-status-danger-ink transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Clean Shelf Grid View */
          <div className="grid grid-cols-1 gap-px bg-border-subtle sm:grid-cols-2 xl:grid-cols-3">
            {filteredBooks.map((book) => {
              const color = getCategoryColor(book.categoryName);
              return (
                <div
                  key={book.bookId}
                  className="flex flex-col justify-between bg-surface p-5 hover:bg-surface-hover transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {book.categoryName}
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted">
                        {formatBookCode(book.bookId)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectBook(book)}
                      className="mt-2.5 block text-left text-[15px] font-semibold text-ink-primary hover:text-brand leading-snug cursor-pointer"
                    >
                      {book.title}
                    </button>
                    <p className="mt-1 text-xs text-ink-secondary line-clamp-1">
                      {book.author}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-ink-muted">
                      ISBN {book.isbn}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-border-subtle flex items-center justify-between gap-3">
                    <CopyMeter
                      available={book.availableCopies}
                      total={book.totalCopies}
                      compact
                    />
                    <div className="flex items-center gap-1.5">
                      {book.availableCopies > 0 ? (
                        <Link
                          href={`/loans?mode=borrow&bookId=${book.bookId}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary hover:border-brand hover:text-brand"
                        >
                          Borrow
                        </Link>
                      ) : (
                        <Badge tone="danger">0 left</Badge>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => openEditBook(book)}
                          aria-label={`Edit ${book.title}`}
                          className="rounded-md p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Book Inspection SlideOver */}
      <SlideOver
        open={Boolean(inspectBook)}
        onClose={() => setInspectBook(null)}
        title={inspectBook?.title ?? "Book record"}
        description={
          inspectBook
            ? `${inspectBook.author} · ${formatBookCode(inspectBook.bookId)}`
            : undefined
        }
        width="sm"
        footer={
          inspectBook ? (
            <>
              {isAdmin && (
                <Button variant="secondary" onClick={() => openEditBook(inspectBook)}>
                  Edit details
                </Button>
              )}
              {inspectBook.availableCopies > 0 && (
                <Link href={`/loans?mode=borrow&bookId=${inspectBook.bookId}`}>
                  <Button variant="primary" icon={<ArrowLeftRight className="h-4 w-4" />}>
                    Issue loan
                  </Button>
                </Link>
              )}
            </>
          ) : undefined
        }
      >
        {inspectBook && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <CategoryTag name={inspectBook.categoryName} />
              <Badge
                tone={
                  inspectBook.availableCopies === 0
                    ? "danger"
                    : inspectBook.availableCopies === 1
                    ? "warn"
                    : "ok"
                }
                dot
              >
                {inspectBook.availableCopies === 0
                  ? "Out of stock"
                  : inspectBook.availableCopies === 1
                  ? "Low stock"
                  : "Available"}
              </Badge>
            </div>

            <dl className="divide-y divide-border-subtle rounded-lg border border-border-subtle text-sm">
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">ISBN</dt>
                <dd className="font-mono text-ink-primary">{inspectBook.isbn}</dd>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">Total copies</dt>
                <dd className="font-mono font-semibold text-ink-primary tabular-nums">
                  {inspectBook.totalCopies}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">Available on shelf</dt>
                <dd className="font-mono font-semibold text-ink-primary tabular-nums">
                  {inspectBook.availableCopies}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="text-ink-muted">Currently checked out</dt>
                <dd className="font-mono text-ink-primary tabular-nums">
                  {inspectBook.activeLoans}
                </dd>
              </div>
            </dl>

            <div>
              <div className="mb-2 text-xs font-medium text-ink-secondary">
                Shelf ratio
              </div>
              <CopyMeter
                available={inspectBook.availableCopies}
                total={inspectBook.totalCopies}
              />
            </div>
          </div>
        )}
      </SlideOver>

      {/* Add / Edit Book SlideOver */}
      <SlideOver
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingBook ? "Edit book details" : "Add new book"}
        description={
          editingBook
            ? `Editing ${formatBookCode(editingBook.bookId)} · ${editingBook.totalCopies - editingBook.availableCopies} copy(ies) currently checked out.`
            : "Add a catalog record to BOOKS. Initial available copies match total copies."
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="book-form"
              loading={savingBook}
            >
              {editingBook ? "Save changes" : "Add to catalog"}
            </Button>
          </>
        }
      >
        <form id="book-form" onSubmit={handleSaveBook} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-xs text-status-danger-ink"
            >
              {formError}
            </div>
          )}

          <FormField label="Book title" htmlFor="book-title" required>
            <Input
              id="book-title"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="e.g. Clean Architecture"
              required
            />
          </FormField>

          <FormField label="Author" htmlFor="book-author" required>
            <Input
              id="book-author"
              value={formAuthor}
              onChange={(e) => setFormAuthor(e.target.value)}
              placeholder="e.g. Robert C. Martin"
              required
            />
          </FormField>

          <FormField
            label="ISBN"
            htmlFor="book-isbn"
            hint="Unique ISBN-10 or ISBN-13 identifier."
            required
          >
            <Input
              id="book-isbn"
              value={formIsbn}
              onChange={(e) => setFormIsbn(e.target.value)}
              placeholder="978-0134494166"
              className="font-mono"
              required
            />
          </FormField>

          <FormField label="Category" htmlFor="book-category" required>
            <Select
              id="book-category"
              value={formCategoryId}
              onChange={(e) => setFormCategoryId(e.target.value)}
              required
            >
              {categories.map((c) => (
                <option key={c.categoryId} value={String(c.categoryId)}>
                  {c.categoryName}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Total copies"
            htmlFor="book-copies"
            hint={
              editingBook
                ? `Minimum allowed: ${Math.max(1, editingBook.totalCopies - editingBook.availableCopies)} (currently checked out).`
                : "All newly added copies start on the shelf as available."
            }
            required
          >
            <Input
              id="book-copies"
              type="number"
              min={
                editingBook
                  ? Math.max(1, editingBook.totalCopies - editingBook.availableCopies)
                  : 1
              }
              max={10000}
              value={formTotalCopies}
              onChange={(e) => setFormTotalCopies(e.target.value)}
              className="font-mono tabular-nums"
              required
            />
          </FormField>
        </form>
      </SlideOver>

      {/* Categories Manager SlideOver (Admin) */}
      <SlideOver
        open={catDrawerOpen}
        onClose={() => setCatDrawerOpen(false)}
        title="Manage categories"
        description="Organize catalog holdings in CATEGORIES. Categories containing books cannot be deleted."
        width="sm"
      >
        <form onSubmit={handleAddCategory} className="flex gap-2 mb-5">
          <Input
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name..."
            aria-label="New category name"
          />
          <Button type="submit" variant="primary" loading={savingCat}>
            Add
          </Button>
        </form>

        <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle">
          {categories.map((cat) => {
            const isEditing = editingCatId === cat.categoryId;
            return (
              <div
                key={cat.categoryId}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5"
              >
                {isEditing ? (
                  <div className="flex flex-1 items-center gap-1.5">
                    <Input
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      className="h-8 text-xs"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameCategory(cat.categoryId)}
                      aria-label="Save category name"
                      className="rounded p-1.5 text-status-ok-ink hover:bg-status-ok-bg cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      aria-label="Cancel rename"
                      className="rounded p-1.5 text-ink-muted hover:bg-surface-subtle cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: getCategoryColor(cat.categoryName) }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink-primary">
                          {cat.categoryName}
                        </div>
                        <div className="text-xs text-ink-muted tabular-nums">
                          {cat.bookCount} {cat.bookCount === 1 ? "book" : "books"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.categoryId);
                          setEditingCatName(cat.categoryName);
                        }}
                        aria-label={`Rename ${cat.categoryName}`}
                        className="rounded p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        disabled={cat.bookCount > 0}
                        title={
                          cat.bookCount > 0
                            ? "Reassign books before deleting"
                            : "Delete category"
                        }
                        aria-label={`Delete ${cat.categoryName}`}
                        className="rounded p-1.5 text-ink-muted hover:bg-status-danger-bg hover:text-status-danger-ink disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(deletingBook)}
        onClose={() => setDeletingBook(null)}
        onConfirm={handleDeleteBook}
        title="Delete book from catalog?"
        message={
          deletingBook
            ? `Permanently remove "${deletingBook.title}" (${deletingBook.isbn})? Books with existing loan history cannot be deleted.`
            : ""
        }
        confirmLabel="Delete book"
        loading={deletingBusy}
      />
    </div>
  );
}
