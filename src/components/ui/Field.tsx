import { InputHTMLAttributes, ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-500 text-muted">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-coral">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

export function Input({
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-input border border-line bg-base px-3.5 py-3 text-sm text-title placeholder:text-faint outline-none transition-colors duration-150 focus:border-lime/70 focus:ring-2 focus:ring-lime/15 ${className}`}
      {...rest}
    />
  );
}
