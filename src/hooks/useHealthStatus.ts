import { useCallback, useEffect, useState } from "react";
import { useAppError } from "../context";
import { healthService } from "../services";
import type { HealthData } from "../types";

interface UseHealthStatusResult {
  health: HealthData | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export function useHealthStatus(): UseHealthStatusResult {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const { reportError, clearError } = useAppError();

  const refresh = useCallback(async () => {
    setLoading(true);
    clearError();
    try {
      const data = await healthService.getReadiness();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      reportError(err);
    } finally {
      setLoading(false);
    }
  }, [clearError, reportError]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { health, loading, refresh };
}
