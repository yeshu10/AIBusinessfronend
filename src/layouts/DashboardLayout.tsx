import { useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/logo.svg";
import {
  BellIcon,
  ChartIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  DatabaseIcon,
  ErrorBanner,
  HistoryIcon,
  MenuIcon,
  OverviewIcon,
  RoleBadge,
  SearchIcon,
  SettingsIcon,
  SparklesIcon,
  TableIcon,
  UploadIcon,
} from "../components";
import { useAuth } from "../context";
import { env } from "../utils";

const SIDEBAR_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: OverviewIcon },
  { to: "/ask-ai", label: "AI Assistant", icon: SparklesIcon },
  { to: "/data-sources", label: "Data Sources", icon: DatabaseIcon },
  { to: "/datasets", label: "Datasets", icon: TableIcon },
  { to: "/insights", label: "Analytics & Insights", icon: ChartIcon },
  { to: "/history", label: "Conversation History", icon: HistoryIcon },
  { to: "/organizations", label: "Settings", icon: SettingsIcon },
];

const ROUTE_META: Array<{ prefix: string; title: string; parent?: string }> = [
  { prefix: "/dashboard", title: "Dashboard Overview" },
  { prefix: "/ask-ai", title: "AI Business Assistant", parent: "Intelligence" },
  { prefix: "/data-sources", title: "Data Sources", parent: "Data Platform" },
  { prefix: "/upload", title: "Upload Business Data", parent: "Data Sources" },
  { prefix: "/datasets", title: "Datasets", parent: "Data Platform" },
  { prefix: "/insights", title: "Analytics & Insights", parent: "Intelligence" },
  { prefix: "/history", title: "Conversation History", parent: "Intelligence" },
  { prefix: "/organizations", title: "Organization Settings", parent: "Settings" },
  { prefix: "/profile", title: "User Profile", parent: "Settings" },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, activeMembership, activeOrgId, setActiveOrgId, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [topSearch, setTopSearch] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  const handleTopSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = topSearch.trim();
    if (!q) return;
    setTopSearch("");
    navigate(`/ask-ai?q=${encodeURIComponent(q)}`);
  };

  const currentRoute = ROUTE_META.find((r) => location.pathname.startsWith(r.prefix)) ?? {
    prefix: "/dashboard",
    title: "Dashboard Overview",
  };

  const initials = (user?.full_name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#172554] text-white">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5"
          >
            <img src={logo} alt="Ask Your Business logo" className="h-8 w-8 rounded-lg" />
            <div>
              <div className="text-sm font-semibold tracking-tight text-white">
                {env.appName}
              </div>
              <div className="text-[11px] font-medium text-[#38BDF8]">Enterprise BI</div>
            </div>
          </Link>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary Sidebar" className="space-y-1 px-3 py-4">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const isSettingsActive =
              item.to === "/organizations" &&
              (location.pathname === "/organizations" || location.pathname === "/profile");
            const isDataActive =
              item.to === "/data-sources" && location.pathname === "/upload";

            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) => {
                  const active = isActive || isSettingsActive || isDataActive;
                  return `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#2563EB] text-white shadow-2xs"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`;
                }}
              >
                {({ isActive }) => {
                  const active = isActive || isSettingsActive || isDataActive;
                  return (
                    <>
                      <Icon
                        className={`h-4 w-4 shrink-0 transition ${
                          active ? "text-white" : "text-[#94A3B8] group-hover:text-[#38BDF8]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </>
                  );
                }}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Organization & User Profile Section */}
      <div className="space-y-3 border-t border-white/10 p-3.5">
        <div className="rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
            Organization
          </div>
          {user && user.memberships.length > 0 ? (
            <div className="mt-1.5 space-y-2">
              <select
                aria-label="Active Organization"
                value={activeOrgId ?? ""}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#0F172A]/40 px-2.5 py-1.5 text-xs font-medium text-white focus:border-[#38BDF8] focus:outline-none"
              >
                {user.memberships.map((membership) => (
                  <option
                    key={membership.organization_id}
                    value={membership.organization_id}
                    className="bg-[#172554] text-white"
                  >
                    {membership.organization_name}
                  </option>
                ))}
              </select>
              {activeMembership && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#94A3B8]">Your role</span>
                  <RoleBadge role={activeMembership.role} />
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/organizations"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 block rounded-lg border border-[#38BDF8]/40 bg-[#2563EB]/20 px-3 py-2 text-xs font-medium text-white hover:bg-[#2563EB]/40"
            >
              + Create Organization
            </Link>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-lg p-1.5">
          <Link
            to="/profile"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 transition hover:bg-white/10"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white ring-2 ring-[#38BDF8]/40">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-white">
                {user?.full_name || "Account"}
              </div>
              <div className="truncate text-[11px] text-[#94A3B8]">{user?.email}</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-white/85 transition hover:bg-white/15 hover:text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Fixed Desktop Navy Sidebar */}
      <aside className="hidden w-64 shrink-0 bg-[#172554] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Responsive Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 bg-[#172554] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Application Frame */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean White Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] lg:hidden"
              >
                <MenuIcon />
              </button>

              <div className="min-w-0">
                <nav
                  aria-label="Breadcrumb"
                  className="hidden items-center gap-1.5 text-[11px] font-medium text-[#64748B] sm:flex"
                >
                  <span>{activeMembership?.organization_name ?? "Workspace"}</span>
                  {currentRoute.parent && (
                    <>
                      <ChevronRightIcon className="h-3 w-3 text-[#94A3B8]" />
                      <span>{currentRoute.parent}</span>
                    </>
                  )}
                  <ChevronRightIcon className="h-3 w-3 text-[#94A3B8]" />
                  <span className="text-[#2563EB]">{currentRoute.title}</span>
                </nav>
                <div className="truncate text-sm font-semibold text-[#0F172A] sm:hidden">
                  {currentRoute.title}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Quick Ask / Search Bar */}
              <form onSubmit={handleTopSearch} className="relative hidden md:block">
                <SearchIcon className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  type="search"
                  value={topSearch}
                  onChange={(e) => setTopSearch(e.target.value)}
                  placeholder="Ask AI or search..."
                  aria-label="Quick query search"
                  className="w-52 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] placeholder-[#64748B] transition focus:w-64 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </form>

              <Link
                to="/upload"
                className="hidden items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC] sm:inline-flex"
              >
                <UploadIcon className="h-3.5 w-3.5 text-[#64748B]" />
                <span>Upload Data</span>
              </Link>

              <Link
                to="/ask-ai"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:bg-[#1D4ED8]"
              >
                <SparklesIcon className="h-3.5 w-3.5" />
                <span>Ask AI</span>
              </Link>

              {/* Notifications Popover */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="Notifications"
                  onClick={() => {
                    setNotificationsOpen((v) => !v);
                    setProfileMenuOpen(false);
                  }}
                  className="relative rounded-lg border border-[#E2E8F0] bg-white p-1.5 text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  <BellIcon className="h-4 w-4" />
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-lg">
                    <div className="text-xs font-semibold text-[#0F172A]">Workspace Status</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      {activeMembership
                        ? `Connected to ${activeMembership.organization_name} with ${activeMembership.role} permissions.`
                        : "Select or create an organization in Settings to upload datasets."}
                    </p>
                    <div className="mt-3 flex justify-end border-t border-[#E2E8F0] pt-2">
                      <Link
                        to="/insights"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-xs font-medium text-[#2563EB] hover:underline"
                      >
                        View Analytics &rarr;
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  aria-label="User profile menu"
                  onClick={() => {
                    setProfileMenuOpen((v) => !v);
                    setNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white py-1 pl-1.5 pr-2 text-xs font-medium text-[#0F172A] transition hover:bg-[#F8FAFC]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#172554] text-[10px] font-semibold text-white">
                    {initials}
                  </span>
                  <span className="hidden max-w-[110px] truncate lg:inline">
                    {user?.full_name || "Account"}
                  </span>
                  <ChevronDownIcon className="h-3.5 w-3.5 text-[#64748B]" />
                </button>
                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                    <div className="border-b border-[#E2E8F0] px-3 py-2">
                      <div className="truncate text-xs font-semibold text-[#0F172A]">
                        {user?.full_name}
                      </div>
                      <div className="truncate text-[11px] text-[#64748B]">{user?.email}</div>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="mt-1 block rounded-lg px-3 py-1.5 text-xs text-[#0F172A] hover:bg-[#F8FAFC]"
                    >
                      User Profile
                    </Link>
                    <Link
                      to="/organizations"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block rounded-lg px-3 py-1.5 text-xs text-[#0F172A] hover:bg-[#F8FAFC]"
                    >
                      Organization Settings
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="mt-1 block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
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
