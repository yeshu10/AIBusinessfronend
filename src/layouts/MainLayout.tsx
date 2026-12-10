import type { ReactNode } from "react";
import logo from "../assets/logo.svg";
import { env } from "../utils";

export function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Ask Your Business logo" className="h-9 w-9" />
            <div>
              <h1 className="text-base font-semibold tracking-tight text-white">
                {env.appName}
              </h1>
              <p className="text-xs text-slate-400">Phase 1 &middot; Core Platform Foundation</p>
            </div>
          </div>
          <span className="rounded-md border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs text-slate-300">
            API: {env.apiBaseUrl}
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
