import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { ApiErrorDetail } from "../types";
import { normalizeError } from "../utils";

interface AppErrorContextValue {
  error: ApiErrorDetail | null;
  reportError: (err: unknown) => void;
  clearError: () => void;
}

const AppErrorContext = createContext<AppErrorContextValue | undefined>(undefined);

export function AppErrorProvider({ children }: { children: ReactNode }) {
  const [error, setError] = useState<ApiErrorDetail | null>(null);

  const reportError = useCallback((err: unknown) => {
    setError(normalizeError(err));
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <AppErrorContext.Provider value={{ error, reportError, clearError }}>
      {children}
    </AppErrorContext.Provider>
  );
}

export function useAppError(): AppErrorContextValue {
  const context = useContext(AppErrorContext);
  if (!context) {
    throw new Error("useAppError must be used within an AppErrorProvider.");
  }
  return context;
}
