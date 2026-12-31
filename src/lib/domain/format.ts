export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDisplayDate(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  }).format(d);
}

export function formatLoanCode(loanId: number): string {
  return `LN-${String(loanId).padStart(4, "0")}`;
}

export function formatMemberCode(memberId: number): string {
  return `MB-${String(memberId).padStart(4, "0")}`;
}

export function formatBookCode(bookId: number): string {
  return `BK-${String(bookId).padStart(4, "0")}`;
}
