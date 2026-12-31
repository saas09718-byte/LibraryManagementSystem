import * as React from "react";
import { cn } from "@/lib/domain/format";

const CATEGORY_COLORS: Record<string, string> = {
  fiction: "#4f46e5",
  technology: "#0e5a68",
  "non-fiction": "#2e7d57",
  "self-help": "#b45309",
  science: "#0369a1",
  history: "#7e3b63",
};

const FALLBACK_SWATCHES = [
  "#0e5a68",
  "#4f46e5",
  "#2e7d57",
  "#b45309",
  "#0369a1",
  "#7e3b63",
  "#475569",
];

export function getCategoryColor(name: string): string {
  const key = name.trim().toLowerCase();
  if (CATEGORY_COLORS[key]) return CATEGORY_COLORS[key];
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_SWATCHES[hash % FALLBACK_SWATCHES.length];
}

export function CategoryTag({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const color = getCategoryColor(name);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-xs font-medium text-ink-secondary whitespace-nowrap",
        className
      )}
    >
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span>{name}</span>
    </span>
  );
}

const AVATAR_TONES = [
  "bg-[#e6f3f4] text-[#0e5a68]",
  "bg-[#ede9fe] text-[#4c1d95]",
  "bg-[#e8f5ee] text-[#14532d]",
  "bg-[#fef3c7] text-[#92400e]",
  "bg-[#e0f2fe] text-[#075985]",
  "bg-[#fce7f3] text-[#831843]",
];

export function MemberAvatar({
  name,
  size = "md",
  inactive = false,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  inactive?: boolean;
}) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const tone = inactive
    ? "bg-surface-subtle text-ink-muted"
    : AVATAR_TONES[hash % AVATAR_TONES.length];

  const sizeClass =
    size === "sm"
      ? "h-7 w-7 text-[11px]"
      : size === "lg"
      ? "h-10 w-10 text-sm"
      : "h-8.5 w-8.5 text-xs";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight select-none",
        tone,
        sizeClass
      )}
    >
      {initials}
    </span>
  );
}
