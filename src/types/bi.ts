export type DataSourceMode = "live_api" | "ui_preview";

export interface TrendPoint {
  label: string;
  value: number;
  secondaryValue?: number;
}

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
  subtitle: string;
}

export interface ActivityItem {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  category: "query" | "upload" | "dataset" | "organization";
}

export interface AiInsight {
  id: string;
  title: string;
  summary: string;
  impact: "Opportunity" | "Growth" | "Anomaly";
  metricDelta: string;
  dataset: string;
  generatedAt: string;
}

export interface OverviewSnapshot {
  kpis: KpiMetric[];
  revenueMonthly: TrendPoint[];
  salesTrends: TrendPoint[];
  recentActivity: ActivityItem[];
  latestInsights: AiInsight[];
}

export interface ChatSourceReference {
  id: string;
  title: string;
  type: "Dataset" | "Document";
  location: string;
}

export interface ChatChartData {
  title: string;
  unit?: string;
  points: TrendPoint[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  sqlQuery?: string;
  sqlExplanation?: string;
  chart?: ChatChartData;
  sources?: ChatSourceReference[];
}

export interface ConversationThread {
  id: string;
  title: string;
  updatedAt: string;
  messageCount: number;
  summary: string;
  starred?: boolean;
  tags: string[];
  messages: ChatMessage[];
}

export type DataSourceStatus = "Connected" | "Syncing" | "Available" | "Error";

export interface DataSourceItem {
  id: string;
  name: string;
  provider: string;
  category: "Database" | "Files" | "CRM" | "Payments" | "Spreadsheet";
  status: DataSourceStatus;
  recordsCount: string;
  lastSyncedAt: string | null;
  description: string;
}

export type FileUploadStatus = "Uploading" | "Uploaded" | "Failed";
export type FileProcessingStatus =
  | "Queued"
  | "Parsing Schema"
  | "Indexing Vectors"
  | "Ready"
  | "Error";

export interface UploadQueueItem {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: string;
  progress: number;
  uploadStatus: FileUploadStatus;
  processingStatus: FileProcessingStatus;
  errorMessage?: string;
  uploadedAt: string;
}

export type DatasetStatus = "Ready" | "Processing" | "Error";

export interface DatasetColumn {
  name: string;
  type: "string" | "number" | "currency" | "date" | "boolean";
  nullable: boolean;
}

export interface DatasetItem {
  id: string;
  name: string;
  sourceName: string;
  format: "CSV" | "XLSX" | "PostgreSQL" | "JSON" | "PDF";
  rowCount: number;
  columnCount: number;
  sizeLabel: string;
  status: DatasetStatus;
  updatedAt: string;
  columns: DatasetColumn[];
  sampleRows: Record<string, string | number>[];
}

export type AnalyticsTimeframe = "7D" | "30D" | "90D" | "12M";

export interface AnalyticsBundle {
  timeframe: AnalyticsTimeframe;
  revenueTotal: string;
  revenueChange: string;
  ordersTotal: string;
  ordersChange: string;
  avgOrderValue: string;
  conversionRate: string;
  revenueSeries: TrendPoint[];
  categoryBreakdown: TrendPoint[];
  insights: AiInsight[];
}
