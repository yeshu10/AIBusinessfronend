import type { OrganizationRole, Permission } from "./auth";

export interface OrganizationWithRole {
  id: string;
  name: string;
  slug: string;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
  role: OrganizationRole;
  permissions: Permission[];
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: OrganizationRole;
  joined_at: string;
}

export interface CreateOrganizationPayload {
  name: string;
}

export interface UpdateOrganizationPayload {
  name: string;
}

export interface AddMemberPayload {
  email: string;
  role: OrganizationRole;
}

export interface UpdateMemberRolePayload {
  role: OrganizationRole;
}
