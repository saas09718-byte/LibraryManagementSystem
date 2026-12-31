import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/domain/format";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: "none" | "sm" | "md" | "lg";
}

const padMap = { none: "", sm: "p-4", md: "p-5", lg: "p-6" };

export function Card({ padding = "md", className, children, ...props }: CardProps) {
  return (
    <div className={cn("rounded-xl border border-border-subtle bg-surface", padMap[padding], className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-ink-primary leading-snug">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-ink-muted leading-normal">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export interface KpiCardProps {
  label: string;
  value: string | number;
  detail: string;
  icon: React.ReactNode;
  tone?: "default" | "ok" | "warn" | "danger" | "info";
  href?: string;
}

const iconToneStyles = {
  default: "bg-brand-soft text-brand",
  ok: "bg-status-ok-bg text-status-ok-ink",
  warn: "bg-status-warn-bg text-status-warn-ink",
  danger: "bg-status-danger-bg text-status-danger-ink",
  info: "bg-status-info-bg text-status-info-ink",
};

export function KpiCard({ label, value, detail, icon, tone = "default", href }: KpiCardProps) {
  const inner = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-ink-secondary">{label}</span>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg shrink-0", iconToneStyles[tone])} aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="mt-3.5">
        <div className="text-[28px] font-semibold tracking-tight text-ink-primary tabular-nums leading-none">
          {value}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="truncate">{detail}</span>
          {href && <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ink-muted group-hover:text-brand transition-colors" />}
        </div>
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="group block rounded-xl border border-border-subtle bg-surface p-5 transition-colors duration-150 hover:border-border-strong hover:bg-surface-hover">
        {inner}
      </Link>
    );
  }
  return <div className="rounded-xl border border-border-subtle bg-surface p-5">{inner}</div>;
}
