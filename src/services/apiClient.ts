import type { ApiErrorResponse, ApiSuccessResponse, RequestOptions } from "../types";
import { ApiClientError, env } from "../utils";

function isApiErrorResponse(payload: unknown): payload is ApiErrorResponse {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    (payload as { success?: unknown }).success === false &&
    "error" in payload
  );
}

function isApiSuccessResponse<T>(payload: unknown): payload is ApiSuccessResponse<T> {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "success" in payload &&
    (payload as { success?: unknown }).success === true &&
    "data" in payload
  );
}

export interface ApiAuthHooks {
  getAccessToken: () => string | null;
  refreshAccessToken: () => Promise<string | null>;
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly defaultTimeoutMs: number;
  private authHooks: ApiAuthHooks | null = null;
  private inflightRefresh: Promise<string | null> | null = null;

  constructor(baseUrl: string = env.apiBaseUrl, defaultTimeoutMs: number = env.apiTimeoutMs) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.defaultTimeoutMs = defaultTimeoutMs;
  }

  configureAuth(hooks: ApiAuthHooks | null): void {
    this.authHooks = hooks;
  }

  async get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("GET", path, undefined, options);
  }

  async post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("POST", path, body, options);
  }

  async put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PUT", path, body, options);
  }

  async patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>("PATCH", path, body, options);
  }

  async delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>("DELETE", path, undefined, options);
  }

  private async getRefreshedToken(): Promise<string | null> {
    if (!this.authHooks) {
      return null;
    }
    if (!this.inflightRefresh) {
      this.inflightRefresh = this.authHooks.refreshAccessToken().finally(() => {
        this.inflightRefresh = null;
      });
    }
    return this.inflightRefresh;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: RequestOptions,
    hasRetried: boolean = false,
  ): Promise<T> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    const timeoutMs = options?.timeoutMs ?? this.defaultTimeoutMs;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    const onExternalAbort = () => controller.abort();
    options?.signal?.addEventListener("abort", onExternalAbort, { once: true });

    const accessToken = !options?.skipAuth ? this.authHooks?.getAccessToken() : null;

    try {
      const response = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          ...options?.headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (
        response.status === 401 &&
        !hasRetried &&
        !options?.skipAuth &&
        !options?.skipAuthRefresh &&
        this.authHooks
      ) {
        const refreshedToken = await this.getRefreshedToken();
        if (refreshedToken) {
          return this.request<T>(method, path, body, options, true);
        }
      }

      const contentType = response.headers.get("content-type") ?? "";
      const payload: unknown = contentType.includes("application/json")
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        if (isApiErrorResponse(payload)) {
          throw new ApiClientError(payload.error.message, {
            statusCode: response.status,
            code: payload.error.code,
            details: payload.error.details,
            requestId: payload.error.request_id,
          });
        }

        throw new ApiClientError(`Request failed with status ${response.status}.`, {
          statusCode: response.status,
          code: `HTTP_${response.status}`,
          details: payload,
        });
      }

      if (isApiSuccessResponse<T>(payload)) {
        return payload.data;
      }

      return payload as T;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiClientError("Request timed out or was cancelled.", {
          statusCode: 408,
          code: "REQUEST_TIMEOUT",
        });
      }

      throw new ApiClientError(
        error instanceof Error ? error.message : "Network request failed.",
        {
          statusCode: 0,
          code: "NETWORK_ERROR",
        },
      );
    } finally {
      window.clearTimeout(timeoutId);
      options?.signal?.removeEventListener("abort", onExternalAbort);
    }
  }
}

export const apiClient = new ApiClient();
