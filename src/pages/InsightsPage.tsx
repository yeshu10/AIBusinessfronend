import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  DataSourceBadge,
  DynamicChart,
  EmptyState,
  InlineErrorState,
  LoadingState,
  PageHeader,
  SearchIcon,
  SparklesIcon,
  StatCard,
} from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { analyticsService, biPreviewService, organizationService } from "../services";
import type {
  AnalyticsBundle,
  AnalyticsLogItem,
  AnalyticsOverview,
  AnalyticsTimeframe,
  PaginationMeta,
} from "../types";
import { formatTimestamp, normalizeError } from "../utils";

const TIMEFRAMES: AnalyticsTimeframe[] = ["7D", "30D", "90D", "12M"];
const HISTORY_PAGE_SIZE = 10;

export function InsightsPage() {
  const { activeOrgId } = useAuth();
  const { reportError } = useAppError();
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>("30D");
  const [bundle, setBundle] = useState<AnalyticsBundle | null>(null);
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [history, setHistory] = useState<AnalyticsLogItem[]>([]);
  const [historyMeta, setHistoryMeta] = useState<PaginationMeta | null>(null);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [routeFilter, setRouteFilter] = useState<string>("");
  const [historySearch, setHistorySearch] = useState<string>("");

  const [loading, setLoading] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [rbacAllowed, setRbacAllowed] = useState(true);
  const [rbacError, setRbacError] = useState<string | null>(null);

  const loadHistoryPage = useCallback(
    async (orgId: string, offsetValue: number, routeVal: string, searchVal: string) => {
      if (typeof analyticsService.getHistory !== "function") return;
      setLoadingHistory(true);
      try {
        const res = await analyticsService.getHistory(orgId, {
          route: routeVal || undefined,
          search: searchVal.trim() || undefined,
          limit: HISTORY_PAGE_SIZE,
          offset: offsetValue,
        });
        setHistory(res.items);
        setHistoryMeta(res.meta);
      } catch {
        // Non-fatal fallback
      } finally {
        setLoadingHistory(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    async function verifyAndLoad() {
      setLoading(true);
      setRbacError(null);
      try {
        if (activeOrgId) {
          await organizationService.checkAnalyticsAccess(activeOrgId);
        }
        const [data, liveOverview] = await Promise.all([
          biPreviewService.getAnalyticsBundle(timeframe),
          activeOrgId && typeof analyticsService.getOverview === "function"
            ? analyticsService.getOverview(activeOrgId).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (active) {
          setRbacAllowed(true);
          setBundle(data);
          setOverview(liveOverview);
        }
        if (active && activeOrgId) {
          await loadHistoryPage(activeOrgId, historyOffset, routeFilter, historySearch);
        }
      } catch (err) {
        if (active) {
          setRbacAllowed(false);
          setRbacError(normalizeError(err).message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void verifyAndLoad();
    return () => {
      active = false;
    };
  }, [activeOrgId, historyOffset, historySearch, loadHistoryPage, routeFilter, timeframe]);

  const handleDownloadReport = async (format: "markdown" | "json") => {
    if (!activeOrgId) return;
    try {
      await analyticsService.downloadReport(activeOrgId, format);
    } catch (err) {
      reportError(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Analytics & Insights"
          description="Track executed business queries, latency/cache telemetry, verified chart insights, and downloadable reports."
          mode={overview ? "live_api" : "ui_preview"}
          modeLabel={overview ? "Live Telemetry · Analytics Preview" : "RBAC Live · Analytics Preview"}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {activeOrgId && typeof analyticsService.downloadReport === "function" && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleDownloadReport("markdown")}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                  >
                    Download Report (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadReport("json")}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50"
                  >
                    Export JSON
                  </button>
                </>
              )}
              <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      timeframe === tf
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          }
        />

        {loading ? (
          <LoadingState label="Loading analytics & verifying permissions..." />
        ) : !rbacAllowed ? (
          <InlineErrorState
            title="Analytics Access Restricted"
            message={
              rbacError ||
              "Your role in this organization does not grant analytics access (requires Analyst, Admin, or Owner)."
            }
          />
        ) : (
          bundle && (
            <>
              {overview && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Live Organization Telemetry
                    </h2>
                    <DataSourceBadge mode="live_api" label="Live PostgreSQL + Cache Metrics" />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                      metric={{
                        id: "live-queries",
                        label: "Executed AI Queries",
                        value: String(overview.total_queries),
                        change: `${overview.cache_hit_rate_pct}% cached`,
                        trend: "up",
                        subtitle: `Avg latency ${overview.avg_latency_ms} ms`,
                      }}
                    />
                    <StatCard
                      metric={{
                        id: "live-datasets",
                        label: "Cataloged Datasets",
                        value: String(overview.total_datasets),
                        change: `${overview.tabular_datasets} SQL · ${overview.document_datasets} Docs`,
                        trend: "up",
                        subtitle: `${overview.total_uploaded_files} uploaded source files`,
                      }}
                    />
                    <StatCard
                      metric={{
                        id: "live-chunks",
                        label: "RAG Vector Chunks",
                        value: String(overview.total_chunks),
                        change: "pgvector indexed",
                        trend: "up",
                        subtitle: "Semantic embeddings ready",
                      }}
                    />
                    <StatCard
                      metric={{
                        id: "live-routes",
                        label: "Most Used Route",
                        value: overview.route_breakdown[0]?.route ?? "None yet",
                        change: overview.route_breakdown[0]
                          ? `${overview.route_breakdown[0].count} runs`
                          : "—",
                        trend: "neutral",
                        subtitle: "Assistant intelligence routing",
                      }}
                    />
                  </div>
                </section>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  metric={{
                    id: "rev",
                    label: `Revenue (${bundle.timeframe})`,
                    value: bundle.revenueTotal,
                    change: bundle.revenueChange,
                    trend: "up",
                    subtitle: "Net recognized revenue",
                  }}
                />
                <StatCard
                  metric={{
                    id: "orders",
                    label: "Total Orders",
                    value: bundle.ordersTotal,
                    change: bundle.ordersChange,
                    trend: "up",
                    subtitle: "Completed checkouts",
                  }}
                />
                <StatCard
                  metric={{
                    id: "aov",
                    label: "Average Order Value",
                    value: bundle.avgOrderValue,
                    change: "+2.4%",
                    trend: "up",
                    subtitle: "Across all segments",
                  }}
                />
                <StatCard
                  metric={{
                    id: "conv",
                    label: "Conversion Rate",
                    value: bundle.conversionRate,
                    change: "+0.3 pts",
                    trend: "up",
                    subtitle: "Trial to paid conversion",
                  }}
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Revenue Trend ({bundle.timeframe})
                    </h2>
                    <DataSourceBadge mode="ui_preview" label="Preview" />
                  </div>
                  <DynamicChart
                    config={{
                      chart_type: "area",
                      title: `Revenue (${bundle.timeframe})`,
                      x_axis_key: "label",
                      x_axis_label: "Period",
                      y_axis_label: "Revenue ($k)",
                      series: [{ data_key: "value", label: "Revenue ($k)", color: "#4f46e5" }],
                      data: bundle.revenueSeries.map((pt) => ({ label: pt.label, value: pt.value })),
                    }}
                  />
                </section>

                <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Revenue by Customer Segment
                    </h2>
                    <DataSourceBadge mode="ui_preview" label="Preview" />
                  </div>
                  <DynamicChart
                    config={{
                      chart_type: "bar",
                      title: "Segment Distribution",
                      x_axis_key: "label",
                      x_axis_label: "Segment",
                      y_axis_label: "Revenue ($k)",
                      series: [{ data_key: "value", label: "Revenue ($k)", color: "#10b981" }],
                      data: bundle.categoryBreakdown.map((pt) => ({
                        label: pt.label,
                        value: pt.value,
                      })),
                    }}
                  />
                </section>
              </div>

              {/* Live Analytics History & Execution Metadata */}
              {activeOrgId && (
                <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Analytics Execution History &amp; Verified Insights
                      </h2>
                      <p className="text-xs text-slate-500">
                        Audit recent questions, routing decisions, execution latency, and cache hits.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <SearchIcon className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="search"
                          value={historySearch}
                          onChange={(e) => {
                            setHistoryOffset(0);
                            setHistorySearch(e.target.value);
                          }}
                          placeholder="Search queries..."
                          className="rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <select
                        aria-label="Filter route"
                        value={routeFilter}
                        onChange={(e) => {
                          setHistoryOffset(0);
                          setRouteFilter(e.target.value);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
                      >
                        <option value="">All Routes</option>
                        <option value="SQL_ONLY">SQL_ONLY</option>
                        <option value="RAG_ONLY">RAG_ONLY</option>
                        <option value="HYBRID">HYBRID</option>
                        <option value="CLARIFICATION">CLARIFICATION</option>
                      </select>
                    </div>
                  </div>

                  {loadingHistory ? (
                    <LoadingState label="Loading analytics query history..." />
                  ) : history.length === 0 ? (
                    <EmptyState
                      title="No executed queries recorded yet"
                      description="Ask a question in the AI Assistant to record live execution metadata and verified chart insights."
                      action={
                        <Link
                          to="/ask-ai"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                        >
                          <SparklesIcon className="h-3.5 w-3.5" />
                          Open Ask AI
                        </Link>
                      }
                    />
                  ) : (
                    <>
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-3 py-2.5 font-medium">Question &amp; Insight</th>
                              <th className="px-3 py-2.5 font-medium">Route</th>
                              <th className="px-3 py-2.5 font-medium">Datasets / Rows</th>
                              <th className="px-3 py-2.5 font-medium">Latency</th>
                              <th className="px-3 py-2.5 font-medium">Timestamp</th>
                              <th className="px-3 py-2.5 font-medium">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {history.map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50/70">
                                <td className="max-w-md px-3 py-2.5">
                                  <div className="font-medium text-slate-900">{item.question}</div>
                                  {item.insight_summary && (
                                    <div className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                                      {item.insight_summary}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3 py-2.5">
                                  <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                                    {item.route}
                                  </span>
                                  <div className="mt-1 text-[10px] text-slate-400">{item.status}</div>
                                </td>
                                <td className="px-3 py-2.5 text-slate-600 tabular-nums">
                                  <div>
                                    {item.datasets_used.length > 0
                                      ? item.datasets_used.join(", ")
                                      : "Documents"}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    {item.row_count} rows &middot; {item.citation_count} citations
                                  </div>
                                </td>
                                <td className="px-3 py-2.5 tabular-nums">
                                  <span className="font-medium text-slate-800">
                                    {item.latency_ms} ms
                                  </span>
                                  {item.cache_hit && (
                                    <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                                      Cache
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 text-[11px] text-slate-500">
                                  {formatTimestamp(item.created_at)}
                                </td>
                                <td className="px-3 py-2.5">
                                  <Link
                                    to={
                                      item.conversation_id
                                        ? `/ask-ai?thread=${encodeURIComponent(item.conversation_id)}`
                                        : `/ask-ai?q=${encodeURIComponent(item.question)}`
                                    }
                                    className="font-medium text-indigo-600 hover:underline"
                                  >
                                    View
                                  </Link>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {historyMeta && historyMeta.total > HISTORY_PAGE_SIZE && (
                        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                          <span>
                            Showing {historyMeta.offset + 1}–
                            {Math.min(historyMeta.offset + history.length, historyMeta.total)} of{" "}
                            {historyMeta.total} queries
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={historyOffset === 0}
                              onClick={() =>
                                setHistoryOffset(Math.max(0, historyOffset - HISTORY_PAGE_SIZE))
                              }
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 disabled:opacity-40"
                            >
                              Previous
                            </button>
                            <button
                              type="button"
                              disabled={!historyMeta.has_more}
                              onClick={() => setHistoryOffset(historyOffset + HISTORY_PAGE_SIZE)}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 disabled:opacity-40"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}

              <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Automated AI Insights
                    </h2>
                    <p className="text-xs text-slate-500">
                      Key anomalies, cohort patterns, and growth drivers.
                    </p>
                  </div>
                  <Link
                    to="/ask-ai"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    <SparklesIcon className="h-3.5 w-3.5" />
                    Investigate in Ask AI
                  </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {bundle.insights.map((ins) => (
                    <div
                      key={ins.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200">
                          {ins.impact}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 tabular-nums">
                          {ins.metricDelta}
                        </span>
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-slate-900">{ins.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{ins.summary}</p>
                      <div className="mt-3 text-[11px] text-slate-400">
                        Dataset: {ins.dataset}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )
        )}
      </div>
    </DashboardLayout>
  );
}
