import * as React from "react";
import { cn } from "@/lib/domain/format";

export function CopyMeter({
  available,
  total,
  compact = false,
}: {
  available: number;
  total: number;
  compact?: boolean;
}) {
  const safeTotal = Math.max(1, total);
  const ratio = Math.max(0, Math.min(1, available / safeTotal));
  const pct = Math.round(ratio * 100);
  const state = available === 0 ? "out" : available === 1 || ratio <= 0.25 ? "low" : "ok";
  const barColor = state === "out" ? "bg-status-danger-ink" : state === "low" ? "bg-[#d97706]" : "bg-[#0d9488]";
  const textColor = state === "out" ? "text-status-danger-ink" : state === "low" ? "text-status-warn-ink" : "text-ink-primary";

  return (
    <div className={cn("flex items-center gap-2.5", compact ? "min-w-[84px]" : "min-w-[118px]")}>
      <div className="flex-1 h-1.5 rounded-full bg-surface-subtle overflow-hidden border border-border-subtle/70">
        <div className={cn("h-full rounded-full transition-all duration-200", barColor)} style={{ width: `${pct}%` }} />
      </div>
      <span className={cn("font-mono text-xs font-medium tabular-nums shrink-0", textColor)} title={`${available} of ${total} copies currently on shelf`}>
        {available}<span className="text-ink-muted font-normal">/{total}</span>
      </span>
    </div>
  );
}
