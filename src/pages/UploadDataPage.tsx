import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Link } from "react-router-dom";
import {
  EmptyState,
  InlineErrorState,
  LoadingState,
  PageHeader,
  UploadIcon,
} from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { ingestionService } from "../services";
import type {
  PaginationMeta,
  UploadQueueItem,
  UploadedFileDetail,
  UploadedFileRecord,
} from "../types";
import { formatTimestamp, normalizeError } from "../utils";

const SUPPORTED_EXTENSIONS = ["csv", "xlsx", "xls", "pdf", "docx"];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadDataPage() {
  const { activeOrgId, hasPermission } = useAuth();
  const { reportError, clearError } = useAppError();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canUpload = hasPermission("data:upload");
  const canManage = hasPermission("data:manage");

  const [isDragging, setIsDragging] = useState(false);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [files, setFiles] = useState<UploadedFileRecord[]>([]);
  const [filesMeta, setFilesMeta] = useState<PaginationMeta | null>(null);
  const [filesOffset, setFilesOffset] = useState(0);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [reprocessingId, setReprocessingId] = useState<string | null>(null);
  const [backgroundMode, setBackgroundMode] = useState(false);
  const [selectedFileDetail, setSelectedFileDetail] = useState<UploadedFileDetail | null>(null);

  const FILES_PAGE_SIZE = 10;

  const loadFiles = useCallback(async () => {
    if (!activeOrgId) {
      setFiles([]);
      setFilesMeta(null);
      return;
    }
    setLoadingFiles(true);
    try {
      if (typeof ingestionService.listUploadsPaginated === "function") {
        const res = await ingestionService.listUploadsPaginated(activeOrgId, {
          limit: FILES_PAGE_SIZE,
          offset: filesOffset,
        });
        setFiles(res.items);
        setFilesMeta(res.meta);
      } else {
        const data = await ingestionService.listUploads(activeOrgId);
        setFiles(data);
        setFilesMeta(null);
      }
    } catch (err) {
      reportError(err);
    } finally {
      setLoadingFiles(false);
    }
  }, [activeOrgId, filesOffset, reportError]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const handleInspectFile = async (fileId: string) => {
    if (!activeOrgId) return;
    try {
      const detail = await ingestionService.getUploadDetail(activeOrgId, fileId);
      setSelectedFileDetail(detail);
    } catch (err) {
      reportError(err);
    }
  };

  const uploadSingleFile = async (file: File) => {
    if (!activeOrgId) return;

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const id = `upl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (!SUPPORTED_EXTENSIONS.includes(ext)) {
      const message = `Unsupported file type ".${ext || "unknown"}". Allowed: CSV, XLSX, XLS, PDF, DOCX.`;
      setValidationError(message);
      setQueue((prev) => [
        {
          id,
          fileName: file.name,
          fileSizeBytes: file.size,
          fileType: ext.toUpperCase() || "UNKNOWN",
          progress: 0,
          uploadStatus: "Failed",
          processingStatus: "Error",
          errorMessage: message,
          uploadedAt: "Just now",
        },
        ...prev,
      ]);
      return;
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      const message =
        file.size === 0
          ? "Uploaded file is empty (0 bytes)."
          : `File exceeds ${formatBytes(MAX_FILE_SIZE_BYTES)} limit.`;
      setValidationError(message);
      setQueue((prev) => [
        {
          id,
          fileName: file.name,
          fileSizeBytes: file.size,
          fileType: ext.toUpperCase(),
          progress: 0,
          uploadStatus: "Failed",
          processingStatus: "Error",
          errorMessage: message,
          uploadedAt: "Just now",
        },
        ...prev,
      ]);
      return;
    }

    setQueue((prev) => [
      {
        id,
        fileName: file.name,
        fileSizeBytes: file.size,
        fileType: ext.toUpperCase(),
        progress: 10,
        uploadStatus: "Uploading",
        processingStatus: "Queued",
        uploadedAt: "Just now",
      },
      ...prev,
    ]);

    try {
      const result = await ingestionService.uploadFile(
        activeOrgId,
        file,
        (percent) => {
          setQueue((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    progress: percent,
                    processingStatus: percent >= 99 ? "Parsing Schema" : "Queued",
                  }
                : item,
            ),
          );
        },
        backgroundMode ? { background: true } : undefined,
      );

      const isQueued =
        result.queued ||
        result.file.processing_status === "Queued" ||
        result.file.processing_status === "Processing";

      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                progress: 100,
                uploadStatus: "Uploaded",
                processingStatus: isQueued ? "Queued" : "Ready",
              }
            : item,
        ),
      );
      setFiles((prev) => [result.file, ...prev]);
      setSelectedFileDetail({
        ...result.file,
        datasets: result.datasets,
        extraction_errors: result.extraction_errors,
      });

      if (isQueued && typeof ingestionService.getUploadStatus === "function") {
        let attempts = 0;
        const poll = async () => {
          attempts += 1;
          try {
            const snap = await ingestionService.getUploadStatus(activeOrgId, result.file.id);
            setFiles((prev) =>
              prev.map((f) =>
                f.id === result.file.id
                  ? {
                      ...f,
                      processing_status: snap.processing_status,
                      processing_report: snap.processing_report,
                    }
                  : f,
              ),
            );
            if (snap.processing_status === "Queued" || snap.processing_status === "Processing") {
              if (attempts < 15) window.setTimeout(() => void poll(), 1200);
            } else {
              setQueue((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? {
                        ...item,
                        processingStatus: snap.processing_status === "Failed" ? "Error" : "Ready",
                      }
                    : item,
                ),
              );
              void handleInspectFile(result.file.id);
            }
          } catch {
            // Stop polling silently
          }
        };
        window.setTimeout(() => void poll(), 1000);
      }
    } catch (err) {
      const normalized = normalizeError(err);
      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                progress: 0,
                uploadStatus: "Failed",
                processingStatus: "Error",
                errorMessage: `[${normalized.code}] ${normalized.message}`,
              }
            : item,
        ),
      );
    }
  };

  const enqueueFiles = (fileList: FileList | File[]) => {
    setValidationError(null);
    clearError();
    for (const file of Array.from(fileList)) {
      void uploadSingleFile(file);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (!canUpload || !activeOrgId) return;
    enqueueFiles(e.dataTransfer.files);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      enqueueFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleReprocessFile = async (fileId: string) => {
    if (!activeOrgId || reprocessingId) return;
    clearError();
    setReprocessingId(fileId);
    try {
      const res = await ingestionService.reprocessUpload(activeOrgId, fileId);
      setFiles((prev) => prev.map((f) => (f.id === fileId ? res.file : f)));
      setSelectedFileDetail({
        ...res.file,
        datasets: res.datasets,
        extraction_errors: res.extraction_errors,
      });
    } catch (err) {
      reportError(err);
    } finally {
      setReprocessingId(null);
    }
  };

  const handleDownloadFile = async (file: UploadedFileRecord) => {
    if (!activeOrgId) return;
    try {
      await ingestionService.downloadUpload(activeOrgId, file.id, file.sanitized_filename);
    } catch (err) {
      reportError(err);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    if (!activeOrgId) return;
    clearError();
    try {
      await ingestionService.deleteUpload(activeOrgId, fileId);
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      if (selectedFileDetail?.id === fileId) {
        setSelectedFileDetail(null);
      }
    } catch (err) {
      reportError(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Upload Data"
          description="Securely upload CSV, Excel, PDF, and DOCX files for automated validation, schema detection, and indexing."
          mode="live_api"
          actions={
            <Link
              to="/datasets"
              className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              View Datasets
            </Link>
          }
        />

        {!activeOrgId ? (
          <EmptyState
            title="No active organization selected"
            description="Create or select an organization before uploading business data."
            action={
              <Link
                to="/organizations"
                className="inline-flex rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
              >
                Go to Organization Settings
              </Link>
            }
          />
        ) : !canUpload ? (
          <InlineErrorState
            title="Upload Permission Required"
            message="Your role in the active organization is read-only. Uploading files requires Analyst, Admin, or Owner permissions."
          />
        ) : (
          <>
            {validationError && (
              <InlineErrorState title="File Validation Error" message={validationError} />
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-10 text-center transition ${
                isDragging
                  ? "border-[#2563EB] bg-[#EFF6FF]"
                  : "border-[#BFDBFE] bg-[#EFF6FF]/40 hover:border-[#2563EB] hover:bg-[#EFF6FF]/70"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                aria-label="Upload business files"
                accept=".csv,.xlsx,.xls,.pdf,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-2xs">
                <UploadIcon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                Drag and drop files here, or browse
              </h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Supported formats:{" "}
                <span className="font-medium text-[#0F172A]">CSV, XLSX, XLS, PDF, DOCX</span>{" "}
                &middot; Max 25 MB per file &middot; Magic-byte &amp; macro-safety verified
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white shadow-2xs transition hover:bg-[#1D4ED8]"
              >
                Select Files
              </button>
              <label className="mt-4 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                <input
                  type="checkbox"
                  checked={backgroundMode}
                  onChange={(e) => setBackgroundMode(e.target.checked)}
                  className="rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                Run extraction in background worker queue
              </label>
            </div>

            {queue.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">Recent Upload Activity</h3>
                <div className="space-y-3">
                  {queue.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold text-[#0F172A]">{item.fileName}</div>
                          <div className="mt-0.5 text-xs text-[#64748B]">
                            {item.fileType} &middot; {formatBytes(item.fileSizeBytes)}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${
                              item.uploadStatus === "Uploaded"
                                ? "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]"
                                : item.uploadStatus === "Failed"
                                  ? "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]"
                                  : "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]"
                            }`}
                          >
                            Upload: {item.uploadStatus}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${
                              item.processingStatus === "Ready"
                                ? "bg-[#EFF6FF] text-[#2563EB] ring-[#BFDBFE]"
                                : item.processingStatus === "Error"
                                  ? "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]"
                                  : "bg-[#F1F5F9] text-[#64748B] ring-[#E2E8F0]"
                            }`}
                          >
                            Processing: {item.processingStatus}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            item.uploadStatus === "Failed" ? "bg-[#DC2626]" : "bg-[#2563EB]"
                          }`}
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>

                      {item.errorMessage && (
                        <p className="mt-2 text-xs text-[#DC2626]">{item.errorMessage}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* File Management & Processing Reports */}
        {activeOrgId && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Organization File Management
              </h2>
              <button
                type="button"
                onClick={() => void loadFiles()}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Refresh
              </button>
            </div>

            {loadingFiles ? (
              <LoadingState label="Loading uploaded files..." />
            ) : files.length === 0 ? (
              <EmptyState
                title="No uploaded files yet"
                description="Upload a CSV, Excel workbook, PDF, or Word document to view processing reports here."
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-7">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th className="px-4 py-3 font-medium">File</th>
                          <th className="px-4 py-3 font-medium">Size</th>
                          <th className="px-4 py-3 font-medium">Processing</th>
                          <th className="px-4 py-3 font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {files.map((file) => (
                          <tr
                            key={file.id}
                            className={
                              selectedFileDetail?.id === file.id
                                ? "bg-[#EFF6FF]"
                                : "hover:bg-[#F8FAFC]"
                            }
                          >
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#0F172A]">
                                {file.sanitized_filename}
                              </div>
                              <div className="text-[11px] text-[#64748B]">
                                {file.file_extension.toUpperCase()} &middot;{" "}
                                {formatTimestamp(file.created_at)}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-[#0F172A] tabular-nums">
                              {formatBytes(file.file_size_bytes)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${
                                  file.processing_status === "Completed"
                                    ? "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]"
                                    : file.processing_status === "CompletedWithWarnings"
                                      ? "bg-[#FFFBEB] text-[#D97706] ring-[#FDE68A]"
                                      : file.processing_status === "Failed"
                                        ? "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]"
                                        : "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]"
                                }`}
                              >
                                {file.processing_status}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleInspectFile(file.id)}
                                  className="font-medium text-[#2563EB] hover:text-[#1D4ED8]"
                                >
                                  Report
                                </button>
                                {canUpload && typeof ingestionService.reprocessUpload === "function" && (
                                  <button
                                    type="button"
                                    disabled={reprocessingId === file.id}
                                    onClick={() => void handleReprocessFile(file.id)}
                                    className="font-medium text-[#0F172A] hover:text-[#2563EB] disabled:opacity-50"
                                  >
                                    {reprocessingId === file.id ? "Reprocessing..." : "Reprocess"}
                                  </button>
                                )}
                                {typeof ingestionService.downloadUpload === "function" && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadFile(file)}
                                    className="font-medium text-[#64748B] hover:text-[#0F172A]"
                                  >
                                    Download
                                  </button>
                                )}
                                {canManage && (
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteFile(file.id)}
                                    className="font-medium text-[#DC2626] hover:underline"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <aside className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-5">
                  {selectedFileDetail ? (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-[#0F172A]">
                          Processing Report &middot; {selectedFileDetail.sanitized_filename}
                        </h3>
                        <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                          SHA-256: {selectedFileDetail.sha256_checksum.slice(0, 16)}...
                        </p>
                      </div>

                      {selectedFileDetail.processing_report && (
                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                            <div className="text-[#64748B]">Datasets</div>
                            <div className="font-semibold text-[#0F172A]">
                              {selectedFileDetail.processing_report.datasets_created}
                            </div>
                          </div>
                          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                            <div className="text-[#64748B]">Warnings</div>
                            <div className="font-semibold text-[#0F172A]">
                              {selectedFileDetail.processing_report.warnings_count}
                            </div>
                          </div>
                          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                            <div className="text-[#64748B]">Rows / Pages</div>
                            <div className="font-semibold text-[#0F172A] tabular-nums">
                              {selectedFileDetail.processing_report.dataset_kind === "tabular"
                                ? `${selectedFileDetail.processing_report.total_rows} rows`
                                : `${selectedFileDetail.processing_report.document_pages} pages`}
                            </div>
                          </div>
                          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                            <div className="text-[#64748B]">Duration</div>
                            <div className="font-semibold text-[#0F172A] tabular-nums">
                              {selectedFileDetail.processing_report.duration_ms} ms
                            </div>
                          </div>
                        </div>
                      )}

                      {selectedFileDetail.extraction_errors.length > 0 && (
                        <div>
                          <div className="text-xs font-semibold text-[#0F172A]">
                            Extraction Warnings &amp; Notes
                          </div>
                          <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto text-xs">
                            {selectedFileDetail.extraction_errors.map((issue) => (
                              <li
                                key={issue.id}
                                className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[#0F172A]"
                              >
                                <span className="font-mono text-[11px] font-semibold text-[#D97706]">
                                  [{issue.error_code}]
                                </span>{" "}
                                {issue.message}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-[#64748B]">
                      Select &ldquo;Report&rdquo; on any uploaded file to inspect its processing
                      metrics and extraction warnings.
                    </div>
                  )}
                </aside>
              </div>
            )}
            {filesMeta && filesMeta.total > FILES_PAGE_SIZE && (
              <div className="flex items-center justify-between pt-2 text-xs text-[#64748B]">
                <span>
                  Showing {filesMeta.offset + 1}–
                  {Math.min(filesMeta.offset + files.length, filesMeta.total)} of{" "}
                  {filesMeta.total} files
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={filesOffset === 0}
                    onClick={() => setFilesOffset(Math.max(0, filesOffset - FILES_PAGE_SIZE))}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 font-medium text-[#0F172A] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!filesMeta.has_more}
                    onClick={() => setFilesOffset(filesOffset + FILES_PAGE_SIZE)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 font-medium text-[#0F172A] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
