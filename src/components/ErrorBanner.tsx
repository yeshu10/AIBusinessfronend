import { useAppError } from "../context";

export function ErrorBanner() {
  const { error, clearError } = useAppError();

  if (!error) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/50 p-4 text-sm text-rose-200"
    >
      <div>
        <div className="font-semibold text-rose-100">
          [{error.code}] {error.message}
        </div>
        {error.request_id && (
          <div className="mt-1 text-xs text-rose-300/80">Request ID: {error.request_id}</div>
        )}
      </div>
      <button
        type="button"
        onClick={clearError}
        className="rounded-lg border border-rose-400/30 px-2.5 py-1 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
      >
        Dismiss
      </button>
    </div>
  );
}
