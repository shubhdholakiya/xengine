"use client";

import clsx from "clsx";
import { HTMLAttributes } from "react";

type Variant = "default" | "success" | "warning" | "danger";

const styles: Record<Variant, string> = {
  default: "bg-slate-800 text-slate-100 border border-slate-700",
  success: "bg-green-500/10 text-green-200 border border-green-500/50",
  warning: "bg-amber-500/10 text-amber-200 border border-amber-500/50",
  danger: "bg-red-500/10 text-red-200 border border-red-500/50"
};

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide",
        styles[variant],
        className
      )}
      {...props}
    />
  );
}
