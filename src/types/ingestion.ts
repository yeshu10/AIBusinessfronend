export interface ExtractionIssueRecord {
  id: string;
  dataset_id: string | null;
  severity: "warning" | "error" | string;
  error_code: string;
  message: string;
  row_number: number | null;
  column_name: string | null;
  raw_snippet: string | null;
  created_at: string;
}

export interface DatasetColumnSchema {
  id: string;
  column_index: number;
  column_name: string;
  detected_type: string;
  nullable: boolean;
  missing_count: number;
  unique_count: number;
  sample_values: Array<string | number | boolean | null>;
}

export interface DocumentSectionRecord {
  id: string;
  section_index: number;
  heading: string | null;
  page_number: number | null;
  content: string;
  word_count: number;
  char_count: number;
  chunk_metadata: Record<string, unknown> | null;
}

export interface DatasetSummary {
  id: string;
  organization_id: string;
  uploaded_file_id: string;
  name: string;
  dataset_kind: "tabular" | "document" | string;
  source_format: "CSV" | "XLSX" | "XLS" | "PDF" | "DOCX" | string;
  sheet_name: string | null;
  row_count: number;
  column_count: number;
  document_page_count: number | null;
  document_word_count: number | null;
  document_metadata: Record<string, unknown> | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface DatasetDetail extends DatasetSummary {
  columns: DatasetColumnSchema[];
  preview_rows: Array<Record<string, unknown>>;
  document_sections: DocumentSectionRecord[];
  extraction_errors: ExtractionIssueRecord[];
}

export interface ProcessingReport {
  dataset_kind: string;
  datasets_created: number;
  total_rows: number;
  total_columns: number;
  document_pages: number;
  document_words: number;
  warnings_count: number;
  errors_count: number;
  duration_ms: number;
}

export interface UploadedFileRecord {
  id: string;
  organization_id: string;
  uploaded_by_user_id: string | null;
  original_filename: string;
  sanitized_filename: string;
  file_extension: string;
  declared_content_type: string;
  detected_mime_type: string;
  file_size_bytes: number;
  sha256_checksum: string;
  upload_status: string;
  processing_status: string;
  processing_report: ProcessingReport | null;
  created_at: string;
  updated_at: string;
}

export interface UploadedFileDetail extends UploadedFileRecord {
  datasets: DatasetSummary[];
  extraction_errors: ExtractionIssueRecord[];
}

export interface UploadResult {
  file: UploadedFileRecord;
  datasets: DatasetSummary[];
  extraction_errors: ExtractionIssueRecord[];
  queued?: boolean;
  task_id?: string | null;
}

export interface UploadStatusSnapshot {
  file_id: string;
  organization_id: string;
  upload_status: string;
  processing_status: string;
  processing_report: ProcessingReport | null;
  updated_at: string;
}
