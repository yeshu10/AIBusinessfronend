import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/logo.svg";
import {
  ChartIcon,
  CloseIcon,
  DatabaseIcon,
  ErrorBanner,
  HistoryIcon,
  MenuIcon,
  OverviewIcon,
  RoleBadge,
  SettingsIcon,
  SparklesIcon,
  TableIcon,
  UploadIcon,
} from "../components";
import { useAuth } from "../context";
import { env } from "../utils";

const SIDEBAR_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: OverviewIcon },
  { to: "/ask-ai", label: "Ask AI", icon: SparklesIcon },
  { to: "/data-sources", label: "Data Sources", icon: DatabaseIcon },
  { to: "/datasets", label: "Datasets", icon: TableIcon },
  { to: "/insights", label: "Insights", icon: ChartIcon },
  { to: "/history", label: "History", icon: HistoryIcon },
  { to: "/organizations", label: "Settings", icon: SettingsIcon },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, activeMembership, activeOrgId, setActiveOrgId, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const initials = (user?.full_name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5"
          >
            <img src={logo} alt="Ask Your Business logo" className="h-8 w-8" />
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-900">
                {env.appName}
              </div>
              <div className="text-[11px] text-slate-400">Business Intelligence</div>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="border-b border-slate-100 px-4 py-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Workspace
          </div>
          {user && user.memberships.length > 0 ? (
            <div className="mt-1.5 space-y-2">
              <select
                aria-label="Active Organization"
                value={activeOrgId ?? ""}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {user.memberships.map((membership) => (
                  <option key={membership.organization_id} value={membership.organization_id}>
                    {membership.organization_name}
                  </option>
                ))}
              </select>
              {activeMembership && (
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">Your role</span>
                  <RoleBadge role={activeMembership.role} />
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/organizations"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 block rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100"
            >
              + Create Organization
            </Link>
          )}
        </div>

        <nav aria-label="Primary Sidebar" className="space-y-1 px-3 py-4">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isSettingsActive =
              item.to === "/organizations" &&
              (location.pathname === "/organizations" || location.pathname === "/profile");

            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) => {
                  const active = isActive || isSettingsActive;
                  return `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`;
                }}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200/80 p-3">
        <Link
          to="/profile"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-slate-100"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-slate-900">
              {user?.full_name || "Account"}
            </div>
            <div className="truncate text-[11px] text-slate-500">{user?.email}</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
        >
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/90 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-68 border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
              >
                <MenuIcon />
              </button>
              <div className="hidden text-xs text-slate-500 sm:block">
                Organization:{" "}
                <span className="font-medium text-slate-900">
                  {activeMembership?.organization_name ?? "No organization selected"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/upload"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                <UploadIcon className="h-3.5 w-3.5" />
                <span>Upload Data</span>
              </Link>
              <Link
                to="/ask-ai"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-indigo-500"
              >
                <SparklesIcon className="h-3.5 w-3.5" />
                <span>Ask AI</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <ErrorBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
