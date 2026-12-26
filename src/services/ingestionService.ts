import type {
  DatasetDetail,
  DatasetSummary,
  PaginatedResult,
  UploadedFileDetail,
  UploadedFileRecord,
  UploadResult,
  UploadStatusSnapshot,
} from "../types";
import { apiClient } from "./apiClient";

export const ingestionService = {
  uploadFile(
    orgId: string,
    file: File,
    onProgress?: (percent: number) => void,
    options?: { background?: boolean },
  ): Promise<UploadResult> {
    const formData = new FormData();
    formData.append("file", file);
    const qs = options?.background ? "?background=true" : "";
    return apiClient.upload<UploadResult>(`/organizations/${orgId}/uploads${qs}`, formData, {
      onProgress,
    });
  },

  listUploads(orgId: string): Promise<UploadedFileRecord[]> {
    return apiClient.get<UploadedFileRecord[]>(`/organizations/${orgId}/uploads`);
  },

  listUploadsPaginated(
    orgId: string,
    params?: { limit?: number; offset?: number },
  ): Promise<PaginatedResult<UploadedFileRecord[]>> {
    const sp = new URLSearchParams();
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    const qs = sp.toString();
    return apiClient.getPaginated<UploadedFileRecord[]>(
      `/organizations/${orgId}/uploads${qs ? `?${qs}` : ""}`,
    );
  },

  getUploadDetail(orgId: string, fileId: string): Promise<UploadedFileDetail> {
    return apiClient.get<UploadedFileDetail>(`/organizations/${orgId}/uploads/${fileId}`);
  },

  getUploadStatus(orgId: string, fileId: string): Promise<UploadStatusSnapshot> {
    return apiClient.get<UploadStatusSnapshot>(`/organizations/${orgId}/uploads/${fileId}/status`);
  },

  reprocessUpload(
    orgId: string,
    fileId: string,
    options?: { background?: boolean },
  ): Promise<UploadResult> {
    const qs = options?.background ? "?background=true" : "";
    return apiClient.post<UploadResult>(`/organizations/${orgId}/uploads/${fileId}/reprocess${qs}`);
  },

  downloadUpload(orgId: string, fileId: string, filename: string): Promise<void> {
    return apiClient.downloadFile(`/organizations/${orgId}/uploads/${fileId}/download`, filename);
  },

  deleteUpload(orgId: string, fileId: string): Promise<{ deleted: boolean }> {
    return apiClient.delete<{ deleted: boolean }>(`/organizations/${orgId}/uploads/${fileId}`);
  },

  listDatasets(orgId: string): Promise<DatasetSummary[]> {
    return apiClient.get<DatasetSummary[]>(`/organizations/${orgId}/datasets`);
  },

  listDatasetsPaginated(
    orgId: string,
    params?: { datasetKind?: string; search?: string; limit?: number; offset?: number },
  ): Promise<PaginatedResult<DatasetSummary[]>> {
    const sp = new URLSearchParams();
    if (params?.datasetKind && params.datasetKind !== "All") {
      sp.set("dataset_kind", params.datasetKind);
    }
    if (params?.search) sp.set("search", params.search);
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    const qs = sp.toString();
    return apiClient.getPaginated<DatasetSummary[]>(
      `/organizations/${orgId}/datasets${qs ? `?${qs}` : ""}`,
    );
  },

  getDatasetDetail(orgId: string, datasetId: string): Promise<DatasetDetail> {
    return apiClient.get<DatasetDetail>(`/organizations/${orgId}/datasets/${datasetId}`);
  },

  deleteDataset(orgId: string, datasetId: string): Promise<{ deleted: boolean }> {
    return apiClient.delete<{ deleted: boolean }>(`/organizations/${orgId}/datasets/${datasetId}`);
  },
};
