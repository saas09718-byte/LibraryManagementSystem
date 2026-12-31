import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/domain/format";

export interface MetricStripItem {
  label: string;
  value: string | number;
  detail: string;
  tone?: "default" | "ok" | "warn" | "danger" | "info";
  progress?: number; // 0..100 optional subtle bar
  href?: string;
}

const valueToneClasses: Record<NonNullable<MetricStripItem["tone"]>, string> = {
  default: "text-ink-primary",
  ok: "text-status-ok-ink",
  warn: "text-status-warn-ink",
  danger: "text-status-danger-ink",
  info: "text-brand",
};

const barToneClasses: Record<NonNullable<MetricStripItem["tone"]>, string> = {
  default: "bg-brand",
  ok: "bg-[#0d9488]",
  warn: "bg-[#d97706]",
  danger: "bg-status-danger-ink",
  info: "bg-[#0284c7]",
};

export function MetricStrip({
  items,
  className,
}: {
  items: MetricStripItem[];
  className?: string;
}) {
  const gridCols =
    items.length === 3
      ? "sm:grid-cols-3"
      : items.length === 2
      ? "sm:grid-cols-2"
      : "sm:grid-cols-2 xl:grid-cols-4";

  return (
    <section
      aria-label="Summary metrics"
      className={cn(
        "overflow-hidden rounded-xl border border-border-subtle bg-surface grid grid-cols-1 divide-y divide-border-subtle sm:divide-y-0",
        gridCols,
        className
      )}
    >
      {items.map((item, idx) => {
        const tone = item.tone ?? "default";
        const content = (
          <div className="flex h-full flex-col justify-between px-5 py-4.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium text-ink-secondary">
                {item.label}
              </span>
              {item.href && (
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted opacity-60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand group-hover:opacity-100" />
              )}
            </div>

            <div className="mt-2.5 flex items-baseline gap-2.5">
              <span
                className={cn(
                  "text-[28px] font-semibold tracking-[-0.03em] tabular-nums leading-none",
                  valueToneClasses[tone]
                )}
              >
                {item.value}
              </span>
            </div>

            <div className="mt-2.5 space-y-2">
              <p className="truncate text-xs text-ink-muted">{item.detail}</p>
              {item.progress !== undefined && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={cn("h-full rounded-full transition-all duration-300", barToneClasses[tone])}
                    style={{ width: `${Math.max(0, Math.min(100, item.progress))}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        );

        const borderClass = cn(
          idx > 0 && "xl:border-l xl:border-border-subtle",
          idx % 2 === 1 && "sm:border-l sm:border-border-subtle",
          idx >= 2 && "sm:border-t sm:border-border-subtle xl:border-t-0"
        );

        if (item.href) {
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "group block transition-colors duration-150 hover:bg-surface-hover",
                borderClass
              )}
            >
              {content}
            </Link>
          );
        }

        return (
          <div key={item.label} className={borderClass}>
            {content}
          </div>
        );
      })}
    </section>
  );
}
