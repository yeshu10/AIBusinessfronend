import type { ReactNode } from "react";
import type { DataSourceMode } from "../types";
import { DataSourceBadge } from "./DataSourceBadge";

interface PageHeaderProps {
  title: string;
  description: string;
  mode?: DataSourceMode;
  modeLabel?: string;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  mode,
  modeLabel,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A] sm:text-2xl">
            {title}
          </h1>
          {mode && <DataSourceBadge mode={mode} label={modeLabel} />}
        </div>
        <p className="mt-1 text-sm text-[#64748B]">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
