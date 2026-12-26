import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CHART_PALETTE,
  ChartIcon,
  DataSourceBadge,
  DatabaseIcon,
  DocumentIcon,
  DynamicChart,
  HealthCard,
  InlineErrorState,
  LoadingState,
  PageHeader,
  RoleBadge,
  SparklesIcon,
  StatCard,
  TableIcon,
  UploadIcon,
} from "../components";
import { useAuth } from "../context";
import { useHealthStatus } from "../hooks";
import { DashboardLayout } from "../layouts";
import { analyticsService, biPreviewService, ingestionService } from "../services";
import type { AnalyticsOverview, OverviewSnapshot } from "../types";

export function DashboardPage() {
  const { user, activeMembership, activeOrgId } = useAuth();
  const { health, loading: healthLoading, refresh: refreshHealth } = useHealthStatus();

  const [snapshot, setSnapshot] = useState<OverviewSnapshot | null>(null);
  const [liveDatasetCount, setLiveDatasetCount] = useState<number | null>(null);
  const [liveUploadCount, setLiveUploadCount] = useState<number | null>(null);
  const [liveOverview, setLiveOverview] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [data, datasets, uploads, analytics] = await Promise.all([
        biPreviewService.getOverviewSnapshot(),
        activeOrgId ? ingestionService.listDatasets(activeOrgId).catch(() => []) : Promise.resolve([]),
        activeOrgId ? ingestionService.listUploads(activeOrgId).catch(() => []) : Promise.resolve([]),
        activeOrgId && typeof analyticsService.getOverview === "function"
          ? analyticsService.getOverview(activeOrgId).catch(() => null)
          : Promise.resolve(null),
      ]);
      setSnapshot(data);
      setLiveDatasetCount(activeOrgId ? datasets.length : null);
      setLiveUploadCount(activeOrgId ? uploads.length : null);
      setLiveOverview(analytics);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load overview metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, [activeOrgId]);

  const metricIcon = (id: string) => {
    if (id === "datasets") return <TableIcon className="h-4 w-4" />;
    if (id === "documents") return <DocumentIcon className="h-4 w-4" />;
    if (id === "queries") return <SparklesIcon className="h-4 w-4" />;
    return <ChartIcon className="h-4 w-4" />;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user?.full_name ?? "Workspace Member"}`}
          description="Executive overview combining live workspace telemetry, datasets, and revenue analytics."
          actions={
            <>
              <Link
                to="/upload"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
              >
                <UploadIcon className="h-3.5 w-3.5 text-[#64748B]" />
                Upload Data
              </Link>
              <Link
                to="/data-sources"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
              >
                <DatabaseIcon className="h-3.5 w-3.5 text-[#64748B]" />
                Data Sources
              </Link>
              <Link
                to="/datasets"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
              >
                <TableIcon className="h-3.5 w-3.5 text-[#64748B]" />
                Browse Datasets
              </Link>
              <Link
                to="/ask-ai"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white shadow-2xs transition hover:bg-[#1D4ED8]"
              >
                <SparklesIcon className="h-3.5 w-3.5" />
                Ask AI Assistant
              </Link>
            </>
          }
        />

        {/* Active Organization Strip */}
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[#0F172A]">Active Workspace</h2>
                <DataSourceBadge mode="live_api" />
              </div>
              {activeMembership ? (
                <p className="mt-1 text-xs text-[#64748B]">
                  Signed into{" "}
                  <span className="font-semibold text-[#0F172A]">
                    {activeMembership.organization_name}
                  </span>{" "}
                  ({activeMembership.organization_slug})
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#64748B]">
                  No organization selected yet.{" "}
                  <Link to="/organizations" className="font-medium text-[#2563EB] hover:underline">
                    Create an organization
                  </Link>
                  .
                </p>
              )}
            </div>
            {activeMembership && (
              <div className="flex flex-wrap items-center gap-2.5">
                <RoleBadge role={activeMembership.role} />
                <Link
                  to="/organizations"
                  className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  Manage Access
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* KPI Cards + Analytics */}
        {loading ? (
          <LoadingState label="Loading BI overview..." />
        ) : loadError ? (
          <InlineErrorState message={loadError} onRetry={() => void loadOverview()} />
        ) : (
          snapshot && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0F172A]">Key Metrics</h2>
                  <DataSourceBadge
                    mode={liveDatasetCount !== null ? "live_api" : "ui_preview"}
                    label={
                      liveDatasetCount !== null
                        ? "Datasets & Files Live · Analytics Preview"
                        : "UI Preview"
                    }
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {snapshot.kpis.map((metric) => {
                    const resolvedMetric =
                      metric.id === "datasets" && liveDatasetCount !== null
                        ? {
                            ...metric,
                            value: String(liveDatasetCount),
                            change: "Live API",
                            subtitle: "Extracted datasets in org",
                          }
                        : metric.id === "documents" && liveUploadCount !== null
                          ? {
                              ...metric,
                              value: String(liveUploadCount),
                              change: "Live API",
                              subtitle: "Files uploaded in org",
                            }
                          : metric.id === "queries" && liveOverview !== null
                            ? {
                                ...metric,
                                value: String(liveOverview.total_queries),
                                change: `${liveOverview.cache_hit_rate_pct}% cached`,
                                subtitle: `Avg ${liveOverview.avg_latency_ms} ms`,
                              }
                            : metric;
                    return (
                      <StatCard
                        key={metric.id}
                        metric={resolvedMetric}
                        icon={metricIcon(metric.id)}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">Revenue Overview</h3>
                      <p className="text-xs text-[#64748B]">Monthly net recognized revenue ($k)</p>
                    </div>
                    <DataSourceBadge mode="ui_preview" label="Preview" />
                  </div>
                  <DynamicChart
                    config={{
                      chart_type: "line",
                      title: "Monthly Revenue Trend",
                      x_axis_key: "label",
                      x_axis_label: "Month",
                      y_axis_label: "Revenue ($k)",
                      series: [
                        { data_key: "value", label: "Revenue ($k)", color: CHART_PALETTE[0] },
                      ],
                      data: snapshot.revenueMonthly.map((pt) => ({
                        label: pt.label,
                        value: pt.value,
                      })),
                    }}
                  />
                </section>

                <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">Sales Trends</h3>
                      <p className="text-xs text-[#64748B]">Weekly closed order volume ($k)</p>
                    </div>
                    <DataSourceBadge mode="ui_preview" label="Preview" />
                  </div>
                  <DynamicChart
                    config={{
                      chart_type: "bar",
                      title: "Weekly Sales Volume",
                      x_axis_key: "label",
                      x_axis_label: "Week",
                      y_axis_label: "Sales ($k)",
                      series: [
                        { data_key: "value", label: "This Month ($k)", color: CHART_PALETTE[0] },
                        {
                          data_key: "secondaryValue",
                          label: "Prior Month ($k)",
                          color: CHART_PALETTE[1],
                        },
                      ],
                      data: snapshot.salesTrends.map((pt) => ({
                        label: pt.label,
                        value: pt.value,
                        secondaryValue: pt.secondaryValue ?? 0,
                      })),
                    }}
                  />
                </section>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-2">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#0F172A]">
                        Latest AI-Generated Insights
                      </h3>
                      <p className="text-xs text-[#64748B]">
                        Automated anomalies and growth opportunities across datasets.
                      </p>
                    </div>
                    <Link
                      to="/insights"
                      className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                    >
                      View all insights &rarr;
                    </Link>
                  </div>
                  <div className="space-y-3">
                    {snapshot.latestInsights.map((insight) => (
                      <div
                        key={insight.id}
                        className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#0F172A]">
                            {insight.title}
                          </span>
                          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-medium text-[#2563EB] ring-1 ring-[#BFDBFE]">
                            {insight.impact} &middot; {insight.metricDelta}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#64748B]">{insight.summary}</p>
                        <div className="mt-2 text-[11px] text-[#64748B]">
                          Source: {insight.dataset} &middot; {insight.generatedAt}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">Recent Activity</h3>
                    <DataSourceBadge mode="ui_preview" label="Preview" />
                  </div>
                  <ul className="space-y-3">
                    {snapshot.recentActivity.map((item) => (
                      <li
                        key={item.id}
                        className="border-b border-[#E2E8F0] pb-3 last:border-none last:pb-0"
                      >
                        <div className="text-xs font-medium text-[#0F172A]">
                          {item.actor}{" "}
                          <span className="font-normal text-[#64748B]">{item.action}</span>
                        </div>
                        <div className="mt-0.5 truncate text-xs text-[#2563EB]">{item.target}</div>
                        <div className="mt-0.5 text-[11px] text-[#64748B]">{item.timestamp}</div>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </>
          )
        )}

        <HealthCard health={health} loading={healthLoading} onRefresh={() => void refreshHealth()} />
      </div>
    </DashboardLayout>
  );
}
