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
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src={logo} alt="Ask Your Business logo" className="mb-3 h-11 w-11" />
          <h1 className="text-xl font-semibold tracking-tight text-white">{env.appName}</h1>
          <h2 className="mt-2 text-lg font-medium text-slate-100">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        </div>

        <ErrorBanner />

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl">
          {children}
        </div>
      </div>
    </div>
  );
}
