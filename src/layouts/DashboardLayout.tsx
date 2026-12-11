import type { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import logo from "../assets/logo.svg";
import { ErrorBanner, RoleBadge } from "../components";
import { useAuth } from "../context";
import { env } from "../utils";

const navItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/organizations", label: "Organization Settings" },
  { to: "/profile", label: "Profile" },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, activeMembership, activeOrgId, setActiveOrgId, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-6">
            <NavLink to="/dashboard" className="flex items-center gap-3">
              <img src={logo} alt="Ask Your Business logo" className="h-9 w-9" />
              <div>
                <div className="text-base font-semibold tracking-tight text-white">
                  {env.appName}
                </div>
                <div className="text-xs text-slate-400">Workspace Platform</div>
              </div>
            </NavLink>

            <nav className="flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                      isActive
                        ? "bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/30"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user && user.memberships.length > 0 ? (
              <div className="flex items-center gap-2">
                <select
                  aria-label="Active Organization"
                  value={activeOrgId ?? ""}
                  onChange={(e) => setActiveOrgId(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  {user.memberships.map((membership) => (
                    <option key={membership.organization_id} value={membership.organization_id}>
                      {membership.organization_name}
                    </option>
                  ))}
                </select>
                {activeMembership && <RoleBadge role={activeMembership.role} />}
              </div>
            ) : (
              <NavLink
                to="/organizations"
                className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20"
              >
                Create Organization
              </NavLink>
            )}

            <div className="hidden text-right sm:block">
              <div className="text-xs font-medium text-slate-200">{user?.full_name}</div>
              <div className="text-[11px] text-slate-400">{user?.email}</div>
            </div>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <ErrorBanner />
        {children}
      </main>
    </div>
  );
}
