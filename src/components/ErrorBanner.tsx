import { useAppError } from "../context";

export function ErrorBanner() {
  const { error, clearError } = useAppError();

  if (!error) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#0F172A] shadow-xs"
    >
      <div>
        <div className="font-semibold text-[#DC2626]">
          [{error.code}] {error.message}
        </div>
        {error.request_id && (
          <div className="mt-1 text-xs text-[#64748B]">Request ID: {error.request_id}</div>
        )}
      </div>
      <button
        type="button"
        onClick={clearError}
        className="rounded-lg border border-[#FECACA] bg-white px-2.5 py-1 text-xs font-medium text-[#DC2626] transition hover:bg-[#FEF2F2]"
      >
        Dismiss
      </button>
    </div>
  );
}
