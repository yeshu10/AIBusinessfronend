import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Input, PageHeader, RoleBadge } from "../components";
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
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              Organization Settings
            </Link>
          }
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
            <h2 className="text-sm font-semibold text-[#0F172A]">Account Information</h2>
            <form onSubmit={(e) => void handleUpdateProfile(e)} className="mt-4 space-y-4">
              {profileMessage && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#16A34A]">
                  {profileMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#64748B]">Email</label>
                <Input type="email" disabled value={user?.email ?? ""} className="mt-1.5" />
              </div>

              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-[#0F172A]">
                  Full Name
                </label>
                <Input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              {user?.created_at && (
                <div className="text-xs text-[#64748B]">
                  Member since {formatTimestamp(user.created_at)}
                </div>
              )}

              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </section>

          <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
            <h2 className="text-sm font-semibold text-[#0F172A]">Change Password</h2>
            <form onSubmit={(e) => void handleChangePassword(e)} className="mt-4 space-y-4">
              {passwordMessage && (
                <div className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#16A34A]">
                  {passwordMessage}
                </div>
              )}

              <div>
                <label htmlFor="current-pw" className="block text-xs font-medium text-[#0F172A]">
                  Current Password
                </label>
                <Input
                  id="current-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="new-pw" className="block text-xs font-medium text-[#0F172A]">
                  New Password (min 8 chars)
                </label>
                <Input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <Button type="submit" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Update Password"}
              </Button>
            </form>
          </section>
        </div>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Organization Memberships &amp; Sessions
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Organizations you belong to and session revocation controls.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => void handleLogout()}>
                Logout Current Session
              </Button>
              <Button variant="danger" onClick={() => void handleLogoutAll()}>
                Revoke All Sessions
              </Button>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {user?.memberships.length ? (
              user.memberships.map((m) => (
                <div
                  key={m.organization_id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-medium text-[#0F172A]">{m.organization_name}</div>
                    <div className="text-xs text-[#64748B]">{m.organization_slug}</div>
                  </div>
                  <RoleBadge role={m.role} />
                </div>
              ))
            ) : (
              <div className="text-sm text-[#64748B]">No organization memberships yet.</div>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
