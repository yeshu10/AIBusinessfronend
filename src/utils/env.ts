export const env = {
  appName: import.meta.env.VITE_APP_NAME || "Ask Your Business",
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(
    /\/+$/,
    "",
  ),
  apiTimeoutMs: Number(import.meta.env.VITE_API_TIMEOUT_MS || 10000),
} as const;
