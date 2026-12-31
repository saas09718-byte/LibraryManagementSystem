"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/domain/format";

export interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  width?: "sm" | "md" | "lg";
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const widthMap = { sm: "max-w-[420px]", md: "max-w-[520px]", lg: "max-w-[660px]" };

export function SlideOver({ open, onClose, title, description, width = "md", footer, children }: SlideOverProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print" role="dialog" aria-modal="true" aria-labelledby="slideover-title">
      <div className="fixed inset-0 bg-[#0e2228]/35 transition-opacity" onClick={onClose} aria-hidden="true" />
      <div className={cn("relative z-10 flex h-full w-full flex-col bg-surface shadow-[var(--shadow-overlay)] animate-drawer-in", widthMap[width])}>
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-6 py-4.5">
          <div className="min-w-0">
            <h2 id="slideover-title" className="text-base font-semibold text-ink-primary leading-snug">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-ink-muted leading-normal">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close panel" className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary transition-colors cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle bg-surface-subtle/60 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
