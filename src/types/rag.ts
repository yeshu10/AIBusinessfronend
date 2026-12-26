export interface RagIndexRequest {
  organization_id: string;
  dataset_ids?: string[];
  uploaded_file_id?: string;
  force_reindex?: boolean;
}

export interface IndexedDatasetSummary {
  dataset_id: string;
  document_name: string;
  total_chunks: number;
  embedded_chunks: number;
  reused_chunks: number;
  skipped: boolean;
  reason?: string | null;
}

export interface RagIndexResponse {
  organization_id: string;
  embedding_model: string;
  datasets_processed: number;
  total_chunks: number;
  embedded_chunks: number;
  reused_chunks: number;
  details: IndexedDatasetSummary[];
}

export interface RagSearchFilters {
  dataset_ids?: string[];
  document_name?: string;
  page_number?: number;
  section_heading?: string;
}

export interface RagAskRequest {
  organization_id: string;
  question: string;
  top_k?: number;
  min_score?: number;
  filters?: RagSearchFilters;
}

export interface SourceCitation {
  source_number: number;
  chunk_id: string;
  dataset_id: string;
  document_name: string;
  page_number?: number | null;
  section_heading?: string | null;
  chunk_index: number;
  score: number;
  excerpt: string;
}

export interface RagAskResponse {
  organization_id: string;
  question: string;
  answer: string;
  grounded: boolean;
  insufficient_evidence: boolean;
  model?: string | null;
  retrieved_chunks_count: number;
  citations: SourceCitation[];
}
