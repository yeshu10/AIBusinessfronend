import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAppError } from "../context";
import { AuthLayout } from "../layouts";
import { authService } from "../services";

export function ForgotPasswordPage() {
  const [emailEnabled, setEmailEnabled] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { reportError, clearError } = useAppError();

  useEffect(() => {
    let active = true;
    authService
      .getConfig()
      .then((cfg) => {
        if (active) setEmailEnabled(cfg.email_enabled);
      })
      .catch(() => {
        if (active) setEmailEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    clearError();
    setSubmittedMessage(null);

    try {
      const response = await authService.forgotPassword(email);
      setSubmittedMessage(response.detail);
    } catch (err) {
      reportError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Password recovery requires configured email delivery."
    >
      {emailEnabled === null ? (
        <div className="py-4 text-center text-sm text-slate-400">
          Checking email infrastructure status...
        </div>
      ) : !emailEnabled ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Email delivery is not configured on this server (`EMAIL_ENABLED=false`). Password reset
            links cannot be sent until SMTP credentials are configured.
          </div>
          <p className="text-xs text-slate-400">
            If you already know your current password, you can sign in and update your password from
            the Profile page.
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {submittedMessage && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
              {submittedMessage}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-300">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-slate-400">
        Remembered your password?{" "}
        <Link to="/login" className="font-medium text-blue-400 hover:text-blue-300">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
