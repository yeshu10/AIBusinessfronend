import type {
  AuthConfig,
  AuthSession,
  ForgotPasswordResponse,
  LoginPayload,
  RegisterPayload,
  UserProfile,
} from "../types";
import { apiClient } from "./apiClient";

export const authService = {
  getConfig(): Promise<AuthConfig> {
    return apiClient.get<AuthConfig>("/auth/config", { skipAuth: true });
  },

  register(payload: RegisterPayload): Promise<AuthSession> {
    return apiClient.post<AuthSession>("/auth/register", payload, {
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  login(payload: LoginPayload): Promise<AuthSession> {
    return apiClient.post<AuthSession>("/auth/login", payload, {
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  refresh(refreshToken: string): Promise<AuthSession> {
    return apiClient.post<AuthSession>(
      "/auth/refresh",
      { refresh_token: refreshToken },
      { skipAuth: true, skipAuthRefresh: true },
    );
  },

  logout(refreshToken: string): Promise<{ revoked: boolean }> {
    return apiClient.post<{ revoked: boolean }>(
      "/auth/logout",
      { refresh_token: refreshToken },
      { skipAuth: true, skipAuthRefresh: true },
    );
  },

  logoutAll(): Promise<{ revoked_sessions: number }> {
    return apiClient.post<{ revoked_sessions: number }>("/auth/logout-all");
  },

  getMe(): Promise<UserProfile> {
    return apiClient.get<UserProfile>("/auth/me");
  },

  forgotPassword(email: string): Promise<ForgotPasswordResponse> {
    return apiClient.post<ForgotPasswordResponse>(
      "/auth/forgot-password",
      { email },
      { skipAuth: true, skipAuthRefresh: true },
    );
  },
};
