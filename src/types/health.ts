export interface DatabaseStatus {
  connected: boolean;
  latency_ms: number | null;
  dialect: string;
  alembic_revision: string | null;
  error: string | null;
}

export interface HealthData {
  status: "ok" | "degraded" | string;
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  database: DatabaseStatus | null;
}
