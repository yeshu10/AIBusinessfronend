import { Link } from "react-router-dom";
import { HealthCard, RoleBadge } from "../components";
import { useAuth } from "../context";
import { useHealthStatus } from "../hooks";
import { DashboardLayout } from "../layouts";

export function DashboardPage() {
  const { user, activeMembership } = useAuth();
  const { health, loading, refresh } = useHealthStatus();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold text-white">
                Welcome back, {user?.full_name}
              </h1>
              <p className="mt-1 text-sm text-slate-400">
                Authenticated workspace overview with organization-level access control.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/organizations"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                Manage Organizations
              </Link>
              <Link
                to="/profile"
                className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                Edit Profile
              </Link>
            </div>
          </div>

          {activeMembership ? (
            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Active Organization
                  </div>
                  <div className="mt-1 text-base font-semibold text-white">
                    {activeMembership.organization_name}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({activeMembership.organization_slug})
                    </span>
                  </div>
                </div>
                <RoleBadge role={activeMembership.role} />
              </div>

              <div className="mt-4">
                <div className="text-xs font-medium text-slate-400">Granted Permissions</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeMembership.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs text-slate-300"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-5 text-sm text-slate-300">
              You do not belong to an organization yet.{" "}
              <Link to="/organizations" className="font-medium text-blue-400 hover:text-blue-300">
                Create your first organization
              </Link>{" "}
              to start managing members and data.
            </div>
          )}
        </section>

        <HealthCard health={health} loading={loading} onRefresh={() => void refresh()} />
      </div>
    </DashboardLayout>
  );
}
