import type { ReactNode } from "react";
import logo from "../assets/logo.svg";
import { ErrorBanner } from "../components";
import { env } from "../utils";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 text-slate-900">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src={logo} alt="Ask Your Business logo" className="mb-3 h-11 w-11 shadow-xs" />
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            {env.appName}
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>

        <ErrorBanner />

        <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
