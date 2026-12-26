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
        <div className="py-4 text-center text-sm text-slate-500">
          Checking email infrastructure status...
        </div>
      ) : !emailEnabled ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Email delivery is not configured on this server (<code>EMAIL_ENABLED=false</code>).
            Password reset links cannot be sent until SMTP credentials are configured.
          </div>
          <p className="text-xs text-slate-500">
            If you already know your current password, you can sign in and update your password from
            the User Profile page.
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {submittedMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              {submittedMessage}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-slate-500">
        Remembered your password?{" "}
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
