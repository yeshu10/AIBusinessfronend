import type { OrganizationRole } from "../types";

const ROLE_STYLES: Record<OrganizationRole, string> = {
  Owner: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  Admin: "bg-blue-500/15 text-blue-300 ring-blue-500/30",
  Analyst: "bg-violet-500/15 text-violet-300 ring-violet-500/30",
  Viewer: "bg-slate-500/20 text-slate-300 ring-slate-500/30",
};

export function RoleBadge({ role }: { role: OrganizationRole }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${ROLE_STYLES[role]}`}
    >
      {role}
    </span>
  );
}
