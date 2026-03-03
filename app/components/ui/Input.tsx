import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

const base =
  "px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-400";

export function Input({ className = "", ...props }: InputProps) {
  return <input className={`w-full ${base} ${className}`} {...props} />;
}

export function FilterInput({ className = "", ...props }: InputProps) {
  return <input className={`${base} ${className}`} {...props} />;
}
