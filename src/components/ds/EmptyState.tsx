import * as React from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-subtle text-ink-muted">{icon}</div>
      <h3 className="mt-3.5 text-sm font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-ink-muted leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="divide-y divide-border-subtle">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div key={rowIdx} className="grid items-center gap-4 px-5 py-3.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, colIdx) => (
            <div key={colIdx} className="h-3.5 rounded bg-surface-subtle animate-pulse" style={{ width: colIdx === 0 ? "80%" : "60%" }} />
          ))}
        </div>
      ))}
    </div>
  );
}
