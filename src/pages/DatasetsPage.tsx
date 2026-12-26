import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  EmptyState,
  InlineErrorState,
  LoadingState,
  PageHeader,
  SearchIcon,
  UploadIcon,
} from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { ingestionService, ragService } from "../services";
import type { DatasetDetail, DatasetSummary, PaginationMeta } from "../types";
import { formatTimestamp, normalizeError } from "../utils";

const STATUS_STYLE: Record<string, string> = {
  Ready: "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]",
  Processing: "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]",
  Error: "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]",
};

export function DatasetsPage() {
  const { activeOrgId, hasPermission } = useAuth();
  const { reportError, clearError } = useAppError();
  const canManage = hasPermission("data:manage");
  const canUpload = hasPermission("data:upload");
  const DATASETS_PAGE_SIZE = 12;

  const [datasets, setDatasets] = useState<DatasetSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<string>("All");
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<"reprocess" | "reindex" | null>(null);

  const [selectedDetail, setSelectedDetail] = useState<DatasetDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const loadDatasetDetail = useCallback(
    async (datasetId: string) => {
      if (!activeOrgId) return;
      setLoadingDetail(true);
      try {
        const detail = await ingestionService.getDatasetDetail(activeOrgId, datasetId);
        setSelectedDetail(detail);
      } catch (err) {
        reportError(err);
      } finally {
        setLoadingDetail(false);
      }
    },
    [activeOrgId, reportError],
  );

  const loadDatasets = useCallback(async () => {
    if (!activeOrgId) {
      setDatasets([]);
      setMeta(null);
      setSelectedDetail(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let data: DatasetSummary[];
      if (typeof ingestionService.listDatasetsPaginated === "function") {
        const res = await ingestionService.listDatasetsPaginated(activeOrgId, {
          datasetKind: kindFilter,
          search: search.trim() || undefined,
          limit: DATASETS_PAGE_SIZE,
          offset,
        });
        data = res.items;
        setMeta(res.meta);
      } else {
        data = await ingestionService.listDatasets(activeOrgId);
        setMeta(null);
      }
      setDatasets(data);
      if (data.length > 0) {
        void loadDatasetDetail(data[0].id);
      } else {
        setSelectedDetail(null);
      }
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId, kindFilter, loadDatasetDetail, offset, search]);

  useEffect(() => {
    void loadDatasets();
  }, [loadDatasets]);

  const handleReprocessSource = async (detail: DatasetDetail) => {
    if (!activeOrgId || busyAction) return;
    setBusyAction("reprocess");
    setActionNotice(null);
    clearError();
    try {
      await ingestionService.reprocessUpload(activeOrgId, detail.uploaded_file_id);
      setActionNotice(`Reprocessed source file for "${detail.name}" and refreshed dataset catalog.`);
      await loadDatasets();
    } catch (err) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleReindexDocument = async (detail: DatasetDetail) => {
    if (!activeOrgId || busyAction) return;
    setBusyAction("reindex");
    setActionNotice(null);
    clearError();
    try {
      const res = await ragService.indexDocuments({
        organization_id: activeOrgId,
        dataset_ids: [detail.id],
        force_reindex: true,
      });
      setActionNotice(
        `Re-indexed "${detail.name}" for RAG (${res.total_chunks} chunks, ${res.embedded_chunks} newly embedded).`,
      );
    } catch (err) {
      reportError(err);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteDataset = async (datasetId: string) => {
    if (!activeOrgId) return;
    clearError();
    try {
      await ingestionService.deleteDataset(activeOrgId, datasetId);
      setDatasets((prev) => prev.filter((d) => d.id !== datasetId));
      if (selectedDetail?.id === datasetId) {
        setSelectedDetail(null);
      }
    } catch (err) {
      reportError(err);
    }
  };

  const filtered = useMemo(() => {
    return datasets.filter((item) => {
      const matchesKind = kindFilter === "All" || item.dataset_kind === kindFilter;
      const matchesQuery =
        !search.trim() ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.source_format.toLowerCase().includes(search.toLowerCase());
      return matchesKind && matchesQuery;
    });
  }, [datasets, kindFilter, search]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Datasets"
          description="Explore extracted tabular schemas, sample records, and parsed document sections isolated to your organization."
          mode="live_api"
          actions={
            <Link
              to="/upload"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white shadow-2xs hover:bg-[#1D4ED8]"
            >
              <UploadIcon className="h-3.5 w-3.5" />
              Upload Dataset
            </Link>
          }
        />

        {actionNotice && (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs text-[#16A34A]">
            {actionNotice}
          </div>
        )}

        {!activeOrgId ? (
          <EmptyState
            title="No active organization"
            description="Select or create an organization to browse its isolated datasets."
          />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative min-w-[240px] flex-1 max-w-sm">
                <SearchIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setOffset(0);
                    setSearch(e.target.value);
                  }}
                  placeholder="Search datasets or formats..."
                  className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="flex gap-1.5">
                {[
                  { value: "All", label: "All" },
                  { value: "tabular", label: "Tabular" },
                  { value: "document", label: "Documents" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setOffset(0);
                      setKindFilter(opt.value);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      kindFilter === opt.value
                        ? "bg-[#172554] text-white"
                        : "border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <LoadingState label="Loading organization datasets..." />
            ) : error ? (
              <InlineErrorState message={error} onRetry={() => void loadDatasets()} />
            ) : filtered.length === 0 ? (
              <EmptyState
                title="No datasets found"
                description="Upload a CSV, Excel workbook, PDF, or DOCX file to inspect its schema and extracted records."
                action={
                  <Link
                    to="/upload"
                    className="inline-flex rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                  >
                    Upload Data
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Dataset</th>
                          <th className="px-4 py-3 font-medium">Format</th>
                          <th className="px-4 py-3 font-medium">Size</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {filtered.map((ds) => (
                          <tr
                            key={ds.id}
                            onClick={() => void loadDatasetDetail(ds.id)}
                            className={`cursor-pointer transition ${
                              selectedDetail?.id === ds.id
                                ? "bg-[#EFF6FF]"
                                : "hover:bg-[#F8FAFC]"
                            }`}
                          >
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-[#0F172A]">{ds.name}</div>
                              <div className="text-[11px] text-[#64748B]">
                                {formatTimestamp(ds.created_at)}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#64748B]">{ds.source_format}</td>
                            <td className="px-4 py-3.5 text-[#0F172A] tabular-nums">
                              {ds.dataset_kind === "tabular"
                                ? `${ds.row_count} rows · ${ds.column_count} cols`
                                : `${ds.document_page_count ?? 1} pgs · ${ds.row_count} sec`}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${
                                  STATUS_STYLE[ds.status] ?? STATUS_STYLE.Ready
                                }`}
                              >
                                {ds.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {meta && meta.total > DATASETS_PAGE_SIZE && (
                    <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-2.5 text-xs text-[#64748B]">
                      <span>
                        {meta.offset + 1}–{Math.min(meta.offset + datasets.length, meta.total)} of{" "}
                        {meta.total}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={offset === 0}
                          onClick={() => setOffset(Math.max(0, offset - DATASETS_PAGE_SIZE))}
                          className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1 font-medium text-[#0F172A] disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={!meta.has_more}
                          onClick={() => setOffset(offset + DATASETS_PAGE_SIZE)}
                          className="rounded border border-[#E2E8F0] bg-white px-2.5 py-1 font-medium text-[#0F172A] disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <aside className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-7">
                  {loadingDetail ? (
                    <LoadingState label="Loading dataset preview..." />
                  ) : selectedDetail ? (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                        <div>
                          <h2 className="text-sm font-semibold text-[#0F172A]">
                            {selectedDetail.name}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#64748B]">
                            {selectedDetail.source_format} &middot;{" "}
                            {selectedDetail.dataset_kind === "tabular"
                              ? `${selectedDetail.row_count} rows, ${selectedDetail.column_count} columns`
                              : `${selectedDetail.document_page_count ?? 1} pages, ${selectedDetail.document_word_count ?? 0} words`}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/ask-ai?q=${encodeURIComponent(`Summarize key findings in ${selectedDetail.name}`)}`}
                            className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                          >
                            Ask AI
                          </Link>
                          {canUpload && typeof ingestionService.reprocessUpload === "function" && (
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => void handleReprocessSource(selectedDetail)}
                              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                            >
                              {busyAction === "reprocess" ? "Reprocessing..." : "Reprocess"}
                            </button>
                          )}
                          {canUpload &&
                            selectedDetail.dataset_kind === "document" &&
                            typeof ragService.indexDocuments === "function" && (
                              <button
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() => void handleReindexDocument(selectedDetail)}
                                className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-[#DBEAFE] disabled:opacity-50"
                              >
                                {busyAction === "reindex" ? "Re-indexing..." : "Re-index RAG"}
                              </button>
                            )}
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteDataset(selectedDetail.id)}
                              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2]"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>

                      {selectedDetail.dataset_kind === "tabular" ? (
                        <>
                          <div>
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                              Detected Schema
                            </h3>
                            <div className="mt-2 overflow-x-auto rounded-lg border border-[#E2E8F0]">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-[#F8FAFC] text-[11px] text-[#64748B]">
                                  <tr>
                                    <th className="px-3 py-2 font-medium">Column</th>
                                    <th className="px-3 py-2 font-medium">Type</th>
                                    <th className="px-3 py-2 font-medium">Missing</th>
                                    <th className="px-3 py-2 font-medium">Unique</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E2E8F0]">
                                  {selectedDetail.columns.map((col) => (
                                    <tr key={col.id}>
                                      <td className="px-3 py-2 font-mono text-[#0F172A]">
                                        {col.column_name}
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#2563EB]">
                                          {col.detected_type}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2 text-[#64748B] tabular-nums">
                                        {col.missing_count}
                                      </td>
                                      <td className="px-3 py-2 text-[#64748B] tabular-nums">
                                        {col.unique_count}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>

                          {selectedDetail.preview_rows.length > 0 && (
                            <div>
                              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                                Sample Records (Top {selectedDetail.preview_rows.length})
                              </h3>
                              <div className="mt-2 overflow-x-auto rounded-lg border border-[#E2E8F0]">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-[#F8FAFC] text-[11px] text-[#64748B]">
                                    <tr>
                                      {selectedDetail.columns.map((col) => (
                                        <th key={col.id} className="px-3 py-2 font-medium">
                                          {col.column_name}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#E2E8F0]">
                                    {selectedDetail.preview_rows.slice(0, 10).map((row, idx) => (
                                      <tr key={idx}>
                                        {selectedDetail.columns.map((col) => (
                                          <td
                                            key={col.id}
                                            className="whitespace-nowrap px-3 py-2 text-[#0F172A]"
                                          >
                                            {row[col.column_name] === null ||
                                            row[col.column_name] === undefined
                                              ? "—"
                                              : String(row[col.column_name])}
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-4">
                          {selectedDetail.document_metadata && (
                            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                              <div className="font-semibold text-[#0F172A]">Document Metadata</div>
                              <div className="mt-1 grid gap-1 text-[#64748B] sm:grid-cols-2">
                                {Object.entries(selectedDetail.document_metadata).map(
                                  ([key, val]) =>
                                    val !== null && (
                                      <div key={key}>
                                        <span className="font-medium text-[#0F172A]">{key}:</span>{" "}
                                        {String(val)}
                                      </div>
                                    ),
                                )}
                              </div>
                            </div>
                          )}

                          <div>
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                              Extracted Sections (Ready for Chunking)
                            </h3>
                            <div className="mt-2 max-h-80 space-y-2.5 overflow-y-auto">
                              {selectedDetail.document_sections.map((sec) => (
                                <div
                                  key={sec.id}
                                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                                >
                                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A]">
                                    <span>{sec.heading || `Section ${sec.section_index + 1}`}</span>
                                    <span className="text-[11px] font-normal text-[#64748B]">
                                      {sec.page_number ? `Page ${sec.page_number} · ` : ""}
                                      {sec.word_count} words
                                    </span>
                                  </div>
                                  <p className="mt-1.5 whitespace-pre-line text-xs text-[#64748B]">
                                    {sec.content}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-[#64748B]">
                      Select a dataset to inspect its schema, rows, or extracted document sections.
                    </div>
                  )}
                </aside>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
