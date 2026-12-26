import { useAppError } from "../context";

export function ErrorBanner() {
  const { error, clearError } = useAppError();

  if (!error) {
    return null;
  }

  return (
    <div
      role="alert"
      className="mb-6 flex items-start justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 shadow-xs"
    >
      <div>
        <div className="font-semibold text-rose-950">
          [{error.code}] {error.message}
        </div>
        {error.request_id && (
          <div className="mt-1 text-xs text-rose-700">Request ID: {error.request_id}</div>
        )}
      </div>
      <button
        type="button"
        onClick={clearError}
        className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-800 transition hover:bg-rose-100"
      >
        Dismiss
      </button>
    </div>
  );
}
