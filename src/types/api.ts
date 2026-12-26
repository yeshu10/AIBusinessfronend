export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: unknown;
  request_id?: string | null;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string | null;
  meta?: PaginationMeta | null;
}

export interface PaginatedResult<T> {
  items: T;
  meta: PaginationMeta | null;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
  skipAuth?: boolean;
  skipAuthRefresh?: boolean;
}
