import * as React from "react";
import { cn } from "@/lib/domain/format";

export type BadgeTone = "ok" | "warn" | "danger" | "info" | "neutral";

const toneStyles: Record<BadgeTone, string> = {
  ok: "bg-status-ok-bg text-status-ok-ink border-status-ok-border",
  warn: "bg-status-warn-bg text-status-warn-ink border-status-warn-border",
  danger: "bg-status-danger-bg text-status-danger-ink border-status-danger-border",
  info: "bg-status-info-bg text-status-info-ink border-status-info-border",
  neutral: "bg-surface-subtle text-ink-secondary border-border-subtle",
};

const dotStyles: Record<BadgeTone, string> = {
  ok: "bg-status-ok-ink",
  warn: "bg-status-warn-ink",
  danger: "bg-status-danger-ink",
  info: "bg-status-info-ink",
  neutral: "bg-ink-muted",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({ tone = "neutral", dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotStyles[tone])} aria-hidden="true" />}
      {children}
    </span>
  );
}
