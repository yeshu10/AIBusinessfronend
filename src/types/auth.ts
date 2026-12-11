export type OrganizationRole = "Owner" | "Admin" | "Analyst" | "Viewer";

export type Permission =
  | "org:read"
  | "org:update"
  | "org:delete"
  | "members:read"
  | "members:manage"
  | "data:read"
  | "data:upload"
  | "data:manage"
  | "analytics:access";

export interface UserMembershipSummary {
  organization_id: string;
  organization_name: string;
  organization_slug: string;
  role: OrganizationRole;
  permissions: Permission[];
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  memberships: UserMembershipSummary[];
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthSession {
  tokens: TokenPair;
  user: UserProfile;
}

export interface AuthConfig {
  email_enabled: boolean;
}

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
  organization_name?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  full_name: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export interface ForgotPasswordResponse {
  email_configured: boolean;
  accepted: boolean;
  detail: string;
}
