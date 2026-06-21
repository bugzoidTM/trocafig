import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-lime text-base font-600 hover:brightness-105 active:brightness-95",
  secondary:
    "border border-line bg-surface text-title hover:border-faint active:bg-[#1a1a1a]",
  ghost: "text-muted hover:text-title",
  danger:
    "border border-coral/40 text-coral hover:bg-coral/10 active:bg-coral/15",
};

export function Button({
  children,
  variant = "primary",
  className = "",
  ...rest
}: {
  children: ReactNode;
  variant?: Variant;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-btn px-4 py-3 text-sm transition-all duration-150 ease-smooth disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
