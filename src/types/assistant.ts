import type { ChartConfig } from "./chart";
import type { SourceCitation } from "./rag";

export type AssistantRoute = "SQL_ONLY" | "RAG_ONLY" | "HYBRID" | "CLARIFICATION";

export interface SqlDetails {
  sql_query: string;
  explanation: string;
  calculation_notes: string;
  datasets_used: string[];
  columns: string[];
  rows: Array<Record<string, unknown>>;
  row_count: number;
  chart?: ChartConfig | null;
}

export interface AssistantMessagePayload {
  route: AssistantRoute;
  standalone_question: string;
  routing_reason: string;
  calculated_metrics: string[];
  document_evidence: string[];
  possible_explanations: string[];
  clarification_question?: string | null;
  insufficient_evidence: boolean;
  sql_details?: SqlDetails | null;
  citations: SourceCitation[];
  latency_ms?: number | null;
  cache_hit?: boolean;
  followup_suggestions?: string[];
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | string;
  content: string;
  route?: AssistantRoute | null;
  structured_payload?: AssistantMessagePayload | null;
  created_at: string;
}

export interface ConversationSummary {
  id: string;
  organization_id: string;
  user_id: string;
  title: string;
  starred: boolean;
  last_route?: AssistantRoute | null;
  message_count: number;
  last_message_preview?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConversationDetail extends ConversationSummary {
  messages: ConversationMessage[];
}

export interface AssistantChatRequest {
  organization_id: string;
  message: string;
  conversation_id?: string | null;
  top_k?: number;
  min_score?: number;
}

export interface AssistantChatResponse {
  conversation_id: string;
  conversation_title: string;
  user_message: ConversationMessage;
  assistant_message: ConversationMessage;
  payload: AssistantMessagePayload;
}
