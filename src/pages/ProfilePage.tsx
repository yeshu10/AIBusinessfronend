import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader, RoleBadge } from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { userService } from "../services";
import { formatTimestamp } from "../utils";

export function ProfilePage() {
  const { user, refreshProfile, logout, logoutAll } = useAuth();
  const { reportError, clearError } = useAppError();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user?.full_name) {
      setFullName(user.full_name);
    }
  }, [user?.full_name]);

  const handleUpdateProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);
    clearError();

    try {
      await userService.updateProfile({ full_name: fullName });
      await refreshProfile();
      setProfileMessage("Profile updated successfully.");
    } catch (err) {
      reportError(err);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordMessage(null);
    clearError();

    try {
      await userService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage("Password updated. Other active sessions were revoked.");
    } catch (err) {
      reportError(err);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    clearError();
    await logoutAll();
    navigate("/login", { replace: true });
  };

  const handleLogout = async () => {
    clearError();
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="User Profile"
          description="Manage your account details, password, and active sessions."
          mode="live_api"
          actions={
            <Link
              to="/organizations"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Organization Settings
            </Link>
          }
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">Account Information</h2>
            <form onSubmit={(e) => void handleUpdateProfile(e)} className="mt-4 space-y-4">
              {profileMessage && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  {profileMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-500">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email ?? ""}
                  className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {user?.created_at && (
                <div className="text-xs text-slate-400">
                  Member since {formatTimestamp(user.created_at)}
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900">Change Password</h2>
            <form onSubmit={(e) => void handleChangePassword(e)} className="mt-4 space-y-4">
              {passwordMessage && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  {passwordMessage}
                </div>
              )}

              <div>
                <label htmlFor="current-pw" className="block text-xs font-medium text-slate-700">
                  Current Password
                </label>
                <input
                  id="current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-pw" className="block text-xs font-medium text-slate-700">
                  New Password (min 8 chars)
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Organization Memberships &amp; Sessions
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Organizations you belong to and session revocation controls.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Logout Current Session
              </button>
              <button
                type="button"
                onClick={() => void handleLogoutAll()}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                Revoke All Sessions
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {user?.memberships.length ? (
              user.memberships.map((m) => (
                <div
                  key={m.organization_id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/40 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-900">{m.organization_name}</div>
                    <div className="text-xs text-slate-500">{m.organization_slug}</div>
                  </div>
                  <RoleBadge role={m.role} />
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-500">No organization memberships yet.</div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
