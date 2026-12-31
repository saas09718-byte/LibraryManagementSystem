import * as React from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between pb-5 mb-6 border-b border-border-subtle no-print">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink-primary leading-tight">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 text-[13.5px] text-ink-secondary max-w-[70ch] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
