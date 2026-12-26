import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button, Input } from "../components";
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
        <div className="py-4 text-center text-sm text-[#64748B]">
          Checking email infrastructure status...
        </div>
      ) : !emailEnabled ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-sm text-[#0F172A]">
            Email delivery is not configured on this server (<code>EMAIL_ENABLED=false</code>).
            Password reset links cannot be sent until SMTP credentials are configured.
          </div>
          <p className="text-xs text-[#64748B]">
            If you already know your current password, you can sign in and update your password from
            the User Profile page.
          </p>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {submittedMessage && (
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-sm text-[#16A34A]">
              {submittedMessage}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-xs font-medium text-[#0F172A]">
              Email Address
            </label>
            <Input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1.5"
            />
          </div>
          <Button type="submit" size="md" disabled={submitting} className="w-full">
            {submitting ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      )}

      <p className="mt-5 text-center text-xs text-[#64748B]">
        Remembered your password?{" "}
        <Link to="/login" className="font-medium text-[#2563EB] hover:text-[#1D4ED8]">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
