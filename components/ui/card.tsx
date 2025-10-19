"use client";

import clsx from "clsx";
import { HTMLAttributes } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "rounded-xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg shadow-black/20",
        className
      )}
      {...props}
    />
  );
}
