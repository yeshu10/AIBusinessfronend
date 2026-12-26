import type {
  AddMemberPayload,
  CreateOrganizationPayload,
  OrganizationMember,
  OrganizationWithRole,
  UpdateMemberRolePayload,
  UpdateOrganizationPayload,
} from "../types";
import { apiClient } from "./apiClient";

export const organizationService = {
  list(): Promise<OrganizationWithRole[]> {
    return apiClient.get<OrganizationWithRole[]>("/organizations");
  },

  create(payload: CreateOrganizationPayload): Promise<OrganizationWithRole> {
    return apiClient.post<OrganizationWithRole>("/organizations", payload);
  },

  get(orgId: string): Promise<OrganizationWithRole> {
    return apiClient.get<OrganizationWithRole>(`/organizations/${orgId}`);
  },

  update(orgId: string, payload: UpdateOrganizationPayload): Promise<OrganizationWithRole> {
    return apiClient.patch<OrganizationWithRole>(`/organizations/${orgId}`, payload);
  },

  remove(orgId: string): Promise<{ deleted: boolean }> {
    return apiClient.delete<{ deleted: boolean }>(`/organizations/${orgId}`);
  },

  listMembers(orgId: string): Promise<OrganizationMember[]> {
    return apiClient.get<OrganizationMember[]>(`/organizations/${orgId}/members`);
  },

  addMember(orgId: string, payload: AddMemberPayload): Promise<OrganizationMember> {
    return apiClient.post<OrganizationMember>(`/organizations/${orgId}/members`, payload);
  },

  updateMemberRole(
    orgId: string,
    memberUserId: string,
    payload: UpdateMemberRolePayload,
  ): Promise<OrganizationMember> {
    return apiClient.patch<OrganizationMember>(
      `/organizations/${orgId}/members/${memberUserId}`,
      payload,
    );
  },

  removeMember(orgId: string, memberUserId: string): Promise<{ removed: boolean }> {
    return apiClient.delete<{ removed: boolean }>(
      `/organizations/${orgId}/members/${memberUserId}`,
    );
  },

  checkAnalyticsAccess(orgId: string): Promise<{ organization_id: string; role: string }> {
    return apiClient.get<{ organization_id: string; role: string }>(
      `/organizations/${orgId}/analytics-access`,
    );
  },

  checkDataUploadAccess(orgId: string): Promise<{ organization_id: string; role: string }> {
    return apiClient.post<{ organization_id: string; role: string }>(
      `/organizations/${orgId}/data-upload-check`,
    );
  },
};
