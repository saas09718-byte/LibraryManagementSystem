"use client";

import * as React from "react";
import { cn } from "@/lib/domain/format";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn("inline-flex items-center gap-1 rounded-[10px] border border-border-subtle bg-surface-subtle p-1", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap",
              active ? "bg-surface text-ink-primary border border-border-subtle" : "text-ink-secondary hover:text-ink-primary border border-transparent"
            )}
          >
            {option.icon && <span className="shrink-0" aria-hidden="true">{option.icon}</span>}
            <span>{option.label}</span>
            {option.count !== undefined && (
              <span className={cn("rounded-full px-1.5 py-0.2 font-mono text-[11px] tabular-nums", active ? "bg-brand-soft text-brand" : "bg-border-subtle/70 text-ink-secondary")}>
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
