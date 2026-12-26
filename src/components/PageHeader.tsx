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
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {mode && <DataSourceBadge mode={mode} label={modeLabel} />}
        </div>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
