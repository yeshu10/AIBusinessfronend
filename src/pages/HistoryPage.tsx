import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  EmptyState,
  InlineErrorState,
  LoadingState,
  PageHeader,
  SearchIcon,
  SparklesIcon,
} from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { assistantService } from "../services";
import type { ConversationSummary, PaginationMeta } from "../types";
import { formatTimestamp, normalizeError } from "../utils";

const PAGE_SIZE = 10;

export function HistoryPage() {
  const { activeOrgId } = useAuth();
  const { reportError } = useAppError();

  const [threads, setThreads] = useState<ConversationSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState("");

  const loadHistory = useCallback(async () => {
    if (!activeOrgId) {
      setThreads([]);
      setMeta(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (typeof assistantService.listConversationsPaginated === "function") {
        const res = await assistantService.listConversationsPaginated(activeOrgId, {
          search: search.trim() || undefined,
          starredOnly,
          limit: PAGE_SIZE,
          offset,
        });
        setThreads(res.items);
        setMeta(res.meta);
      } else {
        const data = await assistantService.listConversations(activeOrgId);
        setThreads(
          data.filter((thread) => {
            if (starredOnly && !thread.starred) return false;
            if (!search.trim()) return true;
            const q = search.toLowerCase();
            return (
              thread.title.toLowerCase().includes(q) ||
              (thread.last_message_preview ?? "").toLowerCase().includes(q)
            );
          }),
        );
        setMeta(null);
      }
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId, offset, search, starredOnly]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const toggleStar = async (conv: ConversationSummary) => {
    if (!activeOrgId) return;
    try {
      const updated = await assistantService.updateConversation(activeOrgId, conv.id, {
        starred: !conv.starred,
      });
      setThreads((prev) => prev.map((t) => (t.id === conv.id ? updated : t)));
    } catch (err) {
      reportError(err);
    }
  };

  const saveRename = async (convId: string) => {
    if (!activeOrgId || !titleDraft.trim()) {
      setEditingId(null);
      return;
    }
    try {
      const updated = await assistantService.updateConversation(activeOrgId, convId, {
        title: titleDraft.trim(),
      });
      setThreads((prev) => prev.map((t) => (t.id === convId ? updated : t)));
      setEditingId(null);
    } catch (err) {
      reportError(err);
    }
  };

  const deleteThread = async (id: string) => {
    if (!activeOrgId) return;
    try {
      await assistantService.deleteConversation(activeOrgId, id);
      setThreads((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      reportError(err);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Conversation History"
          description="Save, rename, export, or continue your organization-scoped AI Business Assistant conversations."
          mode="live_api"
          actions={
            <Link
              to="/ask-ai"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-xs hover:bg-indigo-500"
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              New Query
            </Link>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setOffset(0);
                setSearch(e.target.value);
              }}
              placeholder="Search past conversations..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setOffset(0);
              setStarredOnly((v) => !v);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              starredOnly
                ? "bg-amber-50 text-amber-800 ring-1 ring-amber-300"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {starredOnly ? "Showing Starred" : "Starred Only"}
          </button>
        </div>

        {!activeOrgId ? (
          <EmptyState
            title="No active organization"
            description="Select an organization to view your conversation history."
          />
        ) : loading ? (
          <LoadingState label="Loading conversation history..." />
        ) : error ? (
          <InlineErrorState message={error} onRetry={() => void loadHistory()} />
        ) : threads.length === 0 ? (
          <EmptyState
            title="No conversations found"
            description="Start a conversation in Ask AI or clear your search filters."
            action={
              <Link
                to="/ask-ai"
                className="inline-flex rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                Open Ask AI
              </Link>
            }
          />
        ) : (
          <>
            <div className="space-y-3">
              {threads.map((thread) => (
                <div
                  key={thread.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
                >
                  <div className="min-w-0 flex-1">
                    {editingId === thread.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={titleDraft}
                          onChange={(e) => setTitleDraft(e.target.value)}
                          aria-label="Conversation title"
                          className="min-w-[240px] flex-1 rounded-lg border border-indigo-300 px-3 py-1.5 text-sm text-slate-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void saveRename(thread.id)}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">{thread.title}</h3>
                        {thread.last_route && (
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                            {thread.last_route}
                          </span>
                        )}
                      </div>
                    )}
                    {thread.last_message_preview && (
                      <p className="mt-1 text-xs text-slate-500">{thread.last_message_preview}</p>
                    )}
                    <div className="mt-2 text-[11px] text-slate-400">
                      {formatTimestamp(thread.updated_at)} &middot; {thread.message_count} messages
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleStar(thread)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                        thread.starred
                          ? "border-amber-300 bg-amber-50 text-amber-800"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {thread.starred ? "Starred" : "Star"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(thread.id);
                        setTitleDraft(thread.title);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Rename
                    </button>
                    {typeof assistantService.exportConversation === "function" && (
                      <button
                        type="button"
                        onClick={() =>
                          activeOrgId &&
                          void assistantService.exportConversation(activeOrgId, thread.id, "markdown")
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Export
                      </button>
                    )}
                    <Link
                      to={`/ask-ai?thread=${encodeURIComponent(thread.id)}`}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => void deleteThread(thread.id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {meta && meta.total > PAGE_SIZE && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-500">
                <span>
                  Showing {meta.offset + 1}–{Math.min(meta.offset + threads.length, meta.total)} of{" "}
                  {meta.total} conversations
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={offset === 0}
                    onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!meta.has_more}
                    onClick={() => setOffset(offset + PAGE_SIZE)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
