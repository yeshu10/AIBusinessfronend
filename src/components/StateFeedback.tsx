import type { ReactNode } from "react";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white p-10 text-center shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
      <p className="mt-3 text-sm text-[#64748B]">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-10 text-center">
      <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-xs text-[#64748B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function InlineErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#0F172A]"
    >
      <div>
        <div className="font-semibold text-[#DC2626]">{title}</div>
        <div className="mt-0.5 text-xs text-[#64748B]">{message}</div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-[#FECACA] bg-white px-3 py-1.5 text-xs font-medium text-[#DC2626] transition hover:bg-[#FEF2F2]"
        >
          Retry
        </button>
      )}
    </div>
  );
}
