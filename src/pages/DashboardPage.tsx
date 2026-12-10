import { ErrorBanner, HealthCard } from "../components";
import { useHealthStatus } from "../hooks";
import { MainLayout } from "../layouts";

export function DashboardPage() {
  const { health, loading, refresh } = useHealthStatus();

  return (
    <MainLayout>
      <ErrorBanner />
      <div className="space-y-6">
        <HealthCard health={health} loading={loading} onRefresh={() => void refresh()} />
      </div>
    </MainLayout>
  );
}
