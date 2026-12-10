import type { HealthData } from "../types";
import { apiClient } from "./apiClient";

export const healthService = {
  getOverallHealth(signal?: AbortSignal): Promise<HealthData> {
    return apiClient.get<HealthData>("/health", { signal });
  },

  getReadiness(signal?: AbortSignal): Promise<HealthData> {
    return apiClient.get<HealthData>("/health/ready", { signal });
  },

  getLiveness(signal?: AbortSignal): Promise<HealthData> {
    return apiClient.get<HealthData>("/health/live", { signal });
  },
};
