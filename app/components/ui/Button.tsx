import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";

const variants = {
  primary:
    "bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white font-medium",
  secondary:
    "bg-slate-700 hover:bg-slate-800 disabled:opacity-50 text-white font-medium",
  ghost: "text-slate-600 hover:text-slate-900",
} as const;

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  loading?: boolean;
  loadingText?: string;
}

export function Button({
  variant = "primary",
  loading,
  loadingText,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`px-4 py-2 text-sm rounded-lg transition-colors ${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (loadingText ?? children) : children}
    </button>
  );
}

/** Link estilizado como botão primário */
export function ButtonLink({
  className = "",
  children,
  ...props
}: LinkProps & { children: ReactNode }) {
  return (
    <Link
      className={`${variants.primary} text-sm px-4 py-2 rounded-lg transition-colors ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}
