import type { OrganizationRole } from "../types";

const ROLE_STYLES: Record<OrganizationRole, string> = {
  Owner: "bg-[#EFF6FF] text-[#172554] ring-[#BFDBFE]",
  Admin: "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]",
  Analyst: "bg-[#EFF6FF] text-[#2563EB] ring-[#93C5FD]",
  Viewer: "bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]",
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
