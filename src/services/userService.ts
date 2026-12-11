import type { ChangePasswordPayload, UpdateProfilePayload, UserProfile } from "../types";
import { apiClient } from "./apiClient";

export const userService = {
  getProfile(): Promise<UserProfile> {
    return apiClient.get<UserProfile>("/users/me");
  },

  updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    return apiClient.patch<UserProfile>("/users/me", payload);
  },

  changePassword(payload: ChangePasswordPayload): Promise<{ password_updated: boolean }> {
    return apiClient.post<{ password_updated: boolean }>("/users/me/change-password", payload);
  },
};
