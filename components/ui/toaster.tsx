"use client";

import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";
import clsx from "clsx";

type ToastIntent = "success" | "error" | "info";

export interface Toast {
  id: string;
  title: string;
  description?: string;
  intent?: ToastIntent;
}

interface ToastContextValue {
  toasts: Toast[];
  dismiss: (id: string) => void;
  push: (toast: Omit<Toast, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((toast: Omit<Toast, "id">) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);

  const value = useMemo(() => ({ toasts, dismiss, push }), [dismiss, push, toasts]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-3"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={clsx(
              "rounded-lg border px-4 py-3 text-sm shadow-lg transition",
              toast.intent === "success" && "border-green-500/40 bg-green-500/10 text-green-50",
              toast.intent === "error" && "border-red-500/40 bg-red-500/10 text-red-50",
              toast.intent === "info" && "border-brand-500/40 bg-brand-500/10 text-brand-50"
            )}
          >
            <div className="font-semibold">{toast.title}</div>
            {toast.description ? (
              <p className="mt-1 text-xs text-slate-200">{toast.description}</p>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used inside <ToastProvider />");
  }
  return ctx;
}
