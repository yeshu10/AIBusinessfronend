import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { RoleBadge } from "../components";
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
        <div>
          <h1 className="text-xl font-semibold text-white">User Profile</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your account details, password, and active sessions.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-white">Account Information</h2>
            <form onSubmit={(e) => void handleUpdateProfile(e)} className="mt-4 space-y-4">
              {profileMessage && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  {profileMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email ?? ""}
                  className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-slate-800 bg-slate-950/50 px-3.5 py-2 text-sm text-slate-400"
                />
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
            <h2 className="text-base font-semibold text-white">Change Password</h2>
            <form onSubmit={(e) => void handleChangePassword(e)} className="mt-4 space-y-4">
              {passwordMessage && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  {passwordMessage}
                </div>
              )}

              <div>
                <label htmlFor="current-pw" className="block text-xs font-medium text-slate-300">
                  Current Password
                </label>
                <input
                  id="current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-pw" className="block text-xs font-medium text-slate-300">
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
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">Organization Memberships &amp; Sessions</h2>
              <p className="mt-1 text-xs text-slate-400">
                Organizations you belong to and session revocation controls.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Logout Current Session
              </button>
              <button
                type="button"
                onClick={() => void handleLogoutAll()}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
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
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-white">{m.organization_name}</div>
                    <div className="text-xs text-slate-400">{m.organization_slug}</div>
                  </div>
                  <RoleBadge role={m.role} />
                </div>
              ))
            ) : (
              <div className="text-sm text-slate-400">No organization memberships yet.</div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
