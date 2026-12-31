import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/domain/format";

const baseInputClasses =
  "h-9 rounded-[8px] border border-border-subtle bg-surface px-3 text-sm text-ink-primary placeholder:text-ink-muted transition-colors duration-150 hover:border-border-strong focus:border-brand focus:outline-none disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed";

function hasExplicitWidth(className?: string): boolean {
  return Boolean(className && /(?:^|\s)(?:[a-z0-9-]+:)?w-/.test(className));
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, hasError, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={cn(
        baseInputClasses,
        !hasExplicitWidth(className) && "w-full",
        hasError && "border-status-danger-ink focus:border-status-danger-ink",
        className
      )}
      {...props}
    />
  );
});

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, hasError, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      className={cn(
        baseInputClasses,
        !hasExplicitWidth(className) && "w-full",
        "pr-8 cursor-pointer",
        hasError && "border-status-danger-ink focus:border-status-danger-ink",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  value: string;
  onChange: (value: string) => void;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(baseInputClasses, "w-full pl-9", value ? "pr-8" : "pr-3")}
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] font-medium text-ink-primary">
        {label}
        {required && (
          <span className="ml-0.5 text-status-danger-ink" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-status-danger-ink" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}
