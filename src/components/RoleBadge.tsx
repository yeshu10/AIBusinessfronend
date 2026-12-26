import type { OrganizationRole } from "../types";

const ROLE_STYLES: Record<OrganizationRole, string> = {
  Owner: "bg-amber-50 text-amber-800 ring-amber-200",
  Admin: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  Analyst: "bg-sky-50 text-sky-700 ring-sky-200",
  Viewer: "bg-slate-100 text-slate-700 ring-slate-200",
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
