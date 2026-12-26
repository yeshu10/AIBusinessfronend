import type {
  AssistantChatRequest,
  AssistantChatResponse,
  ConversationDetail,
  ConversationSummary,
  PaginatedResult,
  SuggestedQuestionItem,
} from "../types";
import { apiClient } from "./apiClient";

export const assistantService = {
  chat(payload: AssistantChatRequest): Promise<AssistantChatResponse> {
    return apiClient.post<AssistantChatResponse>("/assistant/chat", payload);
  },

  chatStream(
    payload: AssistantChatRequest,
    callbacks: {
      onStatus?: (stage: string, label: string) => void;
      onToken?: (token: string) => void;
      onComplete: (response: AssistantChatResponse) => void;
      signal?: AbortSignal;
    },
  ): Promise<void> {
    return apiClient.streamSse("/assistant/chat/stream", payload, {
      signal: callbacks.signal,
      onEvent: (event, data) => {
        if (event === "status" && data && typeof data === "object") {
          const obj = data as { stage?: string; label?: string };
          callbacks.onStatus?.(obj.stage ?? "working", obj.label ?? "Processing...");
        } else if (event === "token" && data && typeof data === "object") {
          const obj = data as { token?: string };
          if (obj.token) callbacks.onToken?.(obj.token);
        } else if (event === "complete" && data) {
          callbacks.onComplete(data as AssistantChatResponse);
        }
      },
    });
  },

  getSuggestions(orgId: string): Promise<SuggestedQuestionItem[]> {
    return apiClient.get<SuggestedQuestionItem[]>(
      `/assistant/suggestions?organization_id=${encodeURIComponent(orgId)}`,
    );
  },

  listConversations(orgId: string): Promise<ConversationSummary[]> {
    return apiClient.get<ConversationSummary[]>(
      `/assistant/conversations?organization_id=${encodeURIComponent(orgId)}`,
    );
  },

  listConversationsPaginated(
    orgId: string,
    params?: { search?: string; starredOnly?: boolean; limit?: number; offset?: number },
  ): Promise<PaginatedResult<ConversationSummary[]>> {
    const sp = new URLSearchParams({ organization_id: orgId });
    if (params?.search) sp.set("search", params.search);
    if (params?.starredOnly) sp.set("starred_only", "true");
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    return apiClient.getPaginated<ConversationSummary[]>(
      `/assistant/conversations?${sp.toString()}`,
    );
  },

  getConversation(orgId: string, conversationId: string): Promise<ConversationDetail> {
    return apiClient.get<ConversationDetail>(
      `/assistant/conversations/${conversationId}?organization_id=${encodeURIComponent(orgId)}`,
    );
  },

  updateConversation(
    orgId: string,
    conversationId: string,
    payload: { title?: string; starred?: boolean },
  ): Promise<ConversationSummary> {
    return apiClient.patch<ConversationSummary>(
      `/assistant/conversations/${conversationId}?organization_id=${encodeURIComponent(orgId)}`,
      payload,
    );
  },

  exportConversation(
    orgId: string,
    conversationId: string,
    format: "markdown" | "json" = "markdown",
  ): Promise<void> {
    const ext = format === "json" ? "json" : "md";
    return apiClient.downloadFile(
      `/assistant/conversations/${conversationId}/export?organization_id=${encodeURIComponent(
        orgId,
      )}&format=${format}`,
      `conversation-report.${ext}`,
    );
  },

  deleteConversation(orgId: string, conversationId: string): Promise<{ deleted: boolean }> {
    return apiClient.delete<{ deleted: boolean }>(
      `/assistant/conversations/${conversationId}?organization_id=${encodeURIComponent(orgId)}`,
    );
  },
};
