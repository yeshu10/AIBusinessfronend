import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input } from "../components";
import { useAppError, useAuth } from "../context";
import { AuthLayout } from "../layouts";

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const { reportError, clearError } = useAppError();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    clearError();

    try {
      await register({
        full_name: fullName,
        email,
        password,
        organization_name: organizationName.trim() || undefined,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      reportError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start with an optional organization workspace."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-[#0F172A]">
            Full Name
          </label>
          <Input
            id="reg-name"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            className="mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-[#0F172A]">
            Email Address
          </label>
          <Input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex@company.com"
            className="mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-xs font-medium text-[#0F172A]">
            Password (minimum 8 characters)
          </label>
          <Input
            id="reg-password"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1.5"
          />
        </div>

        <div>
          <label htmlFor="reg-org" className="block text-xs font-medium text-[#0F172A]">
            Organization Name <span className="text-[#64748B]">(optional)</span>
          </label>
          <Input
            id="reg-org"
            type="text"
            minLength={2}
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Acme Analytics"
            className="mt-1.5"
          />
        </div>

        <Button type="submit" size="md" disabled={submitting} className="w-full">
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-[#64748B]">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-[#2563EB] hover:text-[#1D4ED8]">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
