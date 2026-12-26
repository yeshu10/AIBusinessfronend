import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  EmptyState,
  InlineErrorState,
  LoadingState,
  PageHeader,
  SearchIcon,
  UploadIcon,
} from "../components";
import { DashboardLayout } from "../layouts";
import { biPreviewService } from "../services";
import type { DataSourceItem, DataSourceStatus } from "../types";

const STATUS_BADGE: Record<DataSourceStatus, string> = {
  Connected: "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]",
  Syncing: "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]",
  Available: "bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]",
  Error: "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]",
};

export function DataSourcesPage() {
  const [sources, setSources] = useState<DataSourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [notice, setNotice] = useState<string | null>(null);

  const loadSources = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await biPreviewService.getDataSources();
      setSources(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data sources.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSources();
  }, []);

  const filtered = useMemo(() => {
    return sources.filter((src) => {
      const matchesCategory = category === "All" || src.category === category;
      const matchesQuery =
        !search.trim() ||
        src.name.toLowerCase().includes(search.toLowerCase()) ||
        src.provider.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesQuery;
    });
  }, [category, search, sources]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Data Sources"
          description="Manage database connectors, SaaS integrations, and file ingestion channels."
          mode="ui_preview"
          actions={
            <Link
              to="/upload"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white shadow-2xs hover:bg-[#1D4ED8]"
            >
              <UploadIcon className="h-3.5 w-3.5" />
              Upload Files
            </Link>
          }
        />

        {notice && (
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs text-[#172554]">
            {notice}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search connectors..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["All", "Database", "Files", "Payments", "Spreadsheet", "CRM"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  category === cat
                    ? "bg-[#172554] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading data sources..." />
        ) : error ? (
          <InlineErrorState message={error} onRetry={() => void loadSources()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching data sources"
            description="Adjust your search filter or upload local business files directly."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((source) => (
              <div
                key={source.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-medium text-[#64748B]">{source.provider}</div>
                      <h3 className="mt-0.5 text-sm font-semibold text-[#0F172A]">{source.name}</h3>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${STATUS_BADGE[source.status]}`}
                    >
                      {source.status}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#64748B]">
                    {source.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-3.5 text-xs">
                  <div className="text-[#64748B]">
                    {source.recordsCount}
                    {source.lastSyncedAt ? ` · ${source.lastSyncedAt}` : ""}
                  </div>
                  {source.status === "Available" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setNotice(
                          `Connector setup for ${source.name} will be enabled when backend connector APIs are added.`,
                        )
                      }
                      className="font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                    >
                      Configure &rarr;
                    </button>
                  ) : source.category === "Files" ? (
                    <Link to="/upload" className="font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                      Upload &rarr;
                    </Link>
                  ) : (
                    <span className="text-[#64748B]">Active</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
