import type { RagAskRequest, RagAskResponse, RagIndexRequest, RagIndexResponse } from "../types";
import { apiClient } from "./apiClient";

export const ragService = {
  indexDocuments(payload: RagIndexRequest): Promise<RagIndexResponse> {
    return apiClient.post<RagIndexResponse>("/rag/index", payload);
  },

  ask(payload: RagAskRequest): Promise<RagAskResponse> {
    return apiClient.post<RagAskResponse>("/rag/ask", payload);
  },
};
