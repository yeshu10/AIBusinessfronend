import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  PaginatedResult,
  RequestOptions,
} from "../types";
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

  async getPaginated<T>(path: string, options?: RequestOptions): Promise<PaginatedResult<T>> {
    return this.requestEnvelope<T>("GET", path, undefined, options);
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

  async downloadFile(path: string, fallbackFilename: string): Promise<void> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    const runFetch = async (hasRetried: boolean): Promise<Response> => {
      const accessToken = this.authHooks?.getAccessToken();
      const response = await fetch(url, {
        method: "GET",
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });
      if (response.status === 401 && !hasRetried && this.authHooks) {
        const refreshed = await this.getRefreshedToken();
        if (refreshed) return runFetch(true);
      }
      return response;
    };

    const response = await runFetch(false);
    if (!response.ok) {
      throw new ApiClientError(`Download failed with status ${response.status}.`, {
        statusCode: response.status,
        code: `HTTP_${response.status}`,
      });
    }
    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") ?? "";
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match?.[1] || fallbackFilename;
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  }

  async streamSse(
    path: string,
    body: unknown,
    handlers: {
      onEvent: (event: string, data: unknown) => void;
      signal?: AbortSignal;
    },
  ): Promise<void> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;

    const openStream = async (hasRetried: boolean): Promise<Response> => {
      const accessToken = this.authHooks?.getAccessToken();
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Accept: "text/event-stream",
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(body),
        signal: handlers.signal,
      });
      if (response.status === 401 && !hasRetried && this.authHooks) {
        const refreshed = await this.getRefreshedToken();
        if (refreshed) return openStream(true);
      }
      return response;
    };

    const response = await openStream(false);
    if (!response.ok) {
      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        // Fallback to status message
      }
      if (isApiErrorResponse(payload)) {
        throw new ApiClientError(payload.error.message, {
          statusCode: response.status,
          code: payload.error.code,
          details: payload.error.details,
          requestId: payload.error.request_id,
        });
      }
      throw new ApiClientError(`Streaming failed with status ${response.status}.`, {
        statusCode: response.status,
        code: `HTTP_${response.status}`,
      });
    }

    if (!response.body) {
      throw new ApiClientError("Streaming response body is unavailable.", {
        statusCode: 500,
        code: "STREAM_UNAVAILABLE",
      });
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const dispatchBlock = (block: string) => {
      const lines = block.split(/\r?\n/);
      let eventName = "message";
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;
      const rawData = dataLines.join("\n");
      try {
        handlers.onEvent(eventName, JSON.parse(rawData));
      } catch {
        handlers.onEvent(eventName, rawData);
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        if (part.trim()) dispatchBlock(part);
      }
    }
    if (buffer.trim()) {
      dispatchBlock(buffer);
    }
  }

  upload<T>(
    path: string,
    formData: FormData,
    options?: {
      onProgress?: (percent: number) => void;
    },
  ): Promise<T> {
    return this.performUpload<T>(path, formData, options, false);
  }

  private performUpload<T>(
    path: string,
    formData: FormData,
    options?: { onProgress?: (percent: number) => void },
    hasRetried: boolean = false,
  ): Promise<T> {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;

    return new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", url);
      xhr.setRequestHeader("Accept", "application/json");

      const accessToken = this.authHooks?.getAccessToken();
      if (accessToken) {
        xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && options?.onProgress) {
          options.onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        }
      };

      xhr.onload = async () => {
        if (xhr.status === 401 && !hasRetried && this.authHooks) {
          const refreshed = await this.getRefreshedToken();
          if (refreshed) {
            try {
              const retriedResult = await this.performUpload<T>(path, formData, options, true);
              resolve(retriedResult);
              return;
            } catch (err) {
              reject(err);
              return;
            }
          }
        }

        let payload: unknown = xhr.responseText;
        try {
          payload = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        } catch {
          // Keep text fallback
        }

        if (xhr.status < 200 || xhr.status >= 300) {
          if (isApiErrorResponse(payload)) {
            reject(
              new ApiClientError(payload.error.message, {
                statusCode: xhr.status,
                code: payload.error.code,
                details: payload.error.details,
                requestId: payload.error.request_id,
              }),
            );
            return;
          }
          reject(
            new ApiClientError(`Upload failed with status ${xhr.status}.`, {
              statusCode: xhr.status,
              code: `HTTP_${xhr.status}`,
              details: payload,
            }),
          );
          return;
        }

        options?.onProgress?.(100);
        if (isApiSuccessResponse<T>(payload)) {
          resolve(payload.data);
          return;
        }
        resolve(payload as T);
      };

      xhr.onerror = () => {
        reject(
          new ApiClientError("Network error occurred during file upload.", {
            statusCode: 0,
            code: "NETWORK_ERROR",
          }),
        );
      };

      xhr.send(formData);
    });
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

  private async requestEnvelope<T>(
    method: string,
    path: string,
    body?: unknown,
    options?: RequestOptions,
    hasRetried: boolean = false,
  ): Promise<PaginatedResult<T>> {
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
          return this.requestEnvelope<T>(method, path, body, options, true);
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
        return { items: payload.data, meta: payload.meta ?? null };
      }
      return { items: payload as T, meta: null };
    } catch (error) {
      if (error instanceof ApiClientError) throw error;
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
