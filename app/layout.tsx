"use client";

import "./globals.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import { ToastProvider } from "../components/ui/toaster";

export const metadata = {
  title: "EatAZ X Engine",
  description: "Generate, schedule, and analyze high-impact X content from POS insights."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-50">
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            <div className="min-h-screen">
              <header className="border-b border-slate-800 bg-slate-900">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                  <div>
                    <h1 className="text-xl font-semibold tracking-tight text-white">
                      EatAZ X Engine
                    </h1>
                    <p className="text-sm text-slate-300">
                      From insight to impact. Generate and schedule X content with confidence.
                    </p>
                  </div>
                  <nav className="flex items-center gap-4 text-sm font-medium text-slate-300">
                    <a className="hover:text-white" href="/insights">
                      Insights
                    </a>
                    <a className="hover:text-white" href="/candidates">
                      Candidates
                    </a>
                    <a className="hover:text-white" href="/posts">
                      Posts &amp; Analysis
                    </a>
                    <a className="hover:text-white" href="/settings">
                      Settings
                    </a>
                  </nav>
                </div>
              </header>
              <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
            </div>
          </ToastProvider>
        </QueryClientProvider>
      </body>
    </html>
  );
}
