import type { AnalyticsLogItem, AnalyticsOverview, PaginatedResult } from "../types";
import { apiClient } from "./apiClient";

export const analyticsService = {
  getOverview(orgId: string): Promise<AnalyticsOverview> {
    return apiClient.get<AnalyticsOverview>(`/organizations/${orgId}/analytics/overview`);
  },

  getHistory(
    orgId: string,
    params?: {
      route?: string;
      status?: string;
      search?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<PaginatedResult<AnalyticsLogItem[]>> {
    const sp = new URLSearchParams();
    if (params?.route) sp.set("route", params.route);
    if (params?.status) sp.set("status", params.status);
    if (params?.search) sp.set("search", params.search);
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    const qs = sp.toString();
    return apiClient.getPaginated<AnalyticsLogItem[]>(
      `/organizations/${orgId}/analytics/history${qs ? `?${qs}` : ""}`,
    );
  },

  downloadReport(orgId: string, format: "markdown" | "json" = "markdown"): Promise<void> {
    const ext = format === "json" ? "json" : "md";
    return apiClient.downloadFile(
      `/organizations/${orgId}/analytics/report?format=${format}`,
      `organization-analytics-report.${ext}`,
    );
  },
};
