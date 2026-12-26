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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-12 text-[#0F172A]">
      <div className="w-full max-w-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#172554] shadow-sm">
            <img src={logo} alt="Ask Your Business logo" className="h-8 w-8 rounded-lg" />
          </div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {env.appName}
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A]">{title}</h1>
          <p className="mt-1 text-sm text-[#64748B]">{subtitle}</p>
        </div>

        <ErrorBanner />

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-7 shadow-[0_1px_3px_0_rgba(15,23,42,0.06)]">
          {children}
        </div>
      </div>
    </div>
  );
}
