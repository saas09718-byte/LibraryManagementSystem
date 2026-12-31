"use client";

import * as React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/domain/format";

export type ToastTone = "success" | "error" | "info";
export interface ToastItem { id: string; title: string; description?: string; tone: ToastTone; }
interface ToastContextValue {
  push: (toast: Omit<ToastItem, "id">) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const remove = React.useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);
  const push = React.useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setItems((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => remove(id), 4200);
  }, [remove]);

  const api = React.useMemo<ToastContextValue>(() => ({
    push,
    success: (title, description) => push({ title, description, tone: "success" }),
    error: (title, description) => push({ title, description, tone: "error" }),
    info: (title, description) => push({ title, description, tone: "info" }),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div aria-live="polite" className="fixed bottom-5 right-5 z-[60] flex w-full max-w-sm flex-col gap-2.5 pointer-events-none no-print">
        {items.map((item) => {
          const Icon = item.tone === "success" ? CheckCircle2 : item.tone === "error" ? AlertCircle : Info;
          const toneClass = item.tone === "success" ? "text-status-ok-ink" : item.tone === "error" ? "text-status-danger-ink" : "text-brand";
          return (
            <div key={item.id} className="pointer-events-auto flex items-start gap-3 rounded-xl border border-border-subtle bg-surface px-4 py-3.5 shadow-[var(--shadow-popover)] animate-popover-in">
              <Icon className={cn("mt-0.5 h-4.5 w-4.5 shrink-0", toneClass)} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-ink-primary">{item.title}</p>
                {item.description && <p className="mt-0.5 text-xs text-ink-secondary leading-relaxed">{item.description}</p>}
              </div>
              <button type="button" onClick={() => remove(item.id)} aria-label="Dismiss notification" className="rounded p-0.5 text-ink-muted hover:text-ink-primary cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
