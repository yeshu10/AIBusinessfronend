export interface AnalyticsLogItem {
  id: string;
  organization_id: string;
  user_id: string | null;
  conversation_id: string | null;
  message_id: string | null;
  question: string;
  standalone_question: string;
  route: string;
  status: string;
  datasets_used: string[];
  sql_query: string | null;
  row_count: number;
  citation_count: number;
  latency_ms: number;
  cache_hit: boolean;
  insight_summary: string | null;
  insights_metadata: Record<string, unknown> | null;
  error_message: string | null;
  created_at: string;
}

export interface AnalyticsRouteBreakdownItem {
  route: string;
  count: number;
}

export interface TopDatasetMetric {
  dataset_id: string;
  name: string;
  dataset_kind: string;
  source_format: string;
  row_count: number;
  status: string;
}

export interface AnalyticsOverview {
  organization_id: string;
  total_datasets: number;
  tabular_datasets: number;
  document_datasets: number;
  total_uploaded_files: number;
  total_chunks: number;
  total_queries: number;
  avg_latency_ms: number;
  cache_hit_rate_pct: number;
  route_breakdown: AnalyticsRouteBreakdownItem[];
  recent_insights: AnalyticsLogItem[];
  top_datasets: TopDatasetMetric[];
}

export interface SuggestedQuestionItem {
  question: string;
  category: string;
  source_hint?: string | null;
}
