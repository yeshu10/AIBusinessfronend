import type { ApiErrorDetail } from "../types";

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly requestId?: string | null;

  constructor(
    message: string,
    options: {
      statusCode: number;
      code?: string;
      details?: unknown;
      requestId?: string | null;
    },
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = options.statusCode;
    this.code = options.code ?? "API_ERROR";
    this.details = options.details;
    this.requestId = options.requestId;
  }
}

export function normalizeError(error: unknown): ApiErrorDetail {
  if (error instanceof ApiClientError) {
    return {
      code: error.code,
      message: error.message,
      details: error.details,
      request_id: error.requestId,
    };
  }

  if (error instanceof Error) {
    return {
      code: "CLIENT_ERROR",
      message: error.message,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "An unexpected error occurred.",
  };
}
