import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/domain/format";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-hover active:bg-brand-active border border-transparent",
  secondary: "bg-surface text-ink-primary border border-border-subtle hover:border-border-strong hover:bg-surface-hover active:bg-surface-subtle",
  ghost: "bg-transparent text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle active:bg-border-subtle/50 border border-transparent",
  danger: "bg-status-danger-ink text-white hover:bg-[#8d1920] active:bg-[#751319] border border-transparent",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-[7px]",
  md: "h-9 px-3.5 text-sm gap-2 rounded-[8px]",
  lg: "h-10 px-4.5 text-sm gap-2 rounded-[8px]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "secondary", size = "md", loading = false, disabled, icon, children, type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer select-none whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      ) : icon ? (
        <span className="shrink-0 flex items-center" aria-hidden="true">{icon}</span>
      ) : null}
      {children}
    </button>
  );
});
