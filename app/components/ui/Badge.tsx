import type { ReactNode } from "react";

const styles = {
  active: "bg-slate-200 text-slate-700",
  inactive: "bg-slate-100 text-slate-600",
  muted: "bg-slate-100 text-slate-500",
} as const;

interface BadgeProps {
  variant?: keyof typeof styles;
  children: ReactNode;
  className?: string;
}

export function Badge({
  variant = "active",
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
