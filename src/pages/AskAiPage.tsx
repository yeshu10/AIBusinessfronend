import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  DataSourceBadge,
  InlineErrorState,
  LoadingState,
  PageHeader,
  SparklesIcon,
  SqlResultPanel,
} from "../components";
import { useAppError, useAuth } from "../context";
import { DashboardLayout } from "../layouts";
import { assistantService, organizationService, ragService } from "../services";
import type {
  AssistantRoute,
  ConversationMessage,
  ConversationSummary,
  SuggestedQuestionItem,
} from "../types";
import { formatTimestamp, normalizeError } from "../utils";

const DEFAULT_SUGGESTIONS: SuggestedQuestionItem[] = [
  {
    question: "What was total revenue and units sold across regions?",
    category: "SQL Analytics",
  },
  {
    question: "Which region contributed the most revenue?",
    category: "Category Comparison",
  },
  {
    question: "What does our internal governance policy say about financial datasets?",
    category: "Document RAG",
  },
  {
    question: "Why did performance differ across regions in Q4?",
    category: "Hybrid SQL + RAG",
  },
];

const ROUTE_BADGE: Record<AssistantRoute, { label: string; style: string }> = {
  SQL_ONLY: { label: "SQL Analytics", style: "bg-[#EFF6FF] text-[#2563EB] ring-[#BFDBFE]" },
  RAG_ONLY: { label: "Document RAG", style: "bg-[#F0F9FF] text-[#0EA5E9] ring-[#BAE6FD]" },
  HYBRID: { label: "Hybrid SQL + RAG", style: "bg-[#EFF6FF] text-[#172554] ring-[#93C5FD]" },
  CLARIFICATION: {
    label: "Clarification Needed",
    style: "bg-[#FFFBEB] text-[#D97706] ring-[#FDE68A]",
  },
};

export function AskAiPage() {
  const { activeOrgId, hasPermission } = useAuth();
  const { reportError, clearError } = useAppError();
  const [searchParams] = useSearchParams();

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedQuestionItem[]>(DEFAULT_SUGGESTIONS);
  const [input, setInput] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [sending, setSending] = useState(false);
  const [streamStage, setStreamStage] = useState<string>("Starting analysis...");
  const [streamingDraft, setStreamingDraft] = useState<string>("");
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [sendErrorMessage, setSendErrorMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>("");

  const [indexing, setIndexing] = useState(false);
  const [indexNotice, setIndexNotice] = useState<string | null>(null);

  const [rbacChecking, setRbacChecking] = useState(false);
  const [rbacAllowed, setRbacAllowed] = useState(true);
  const [rbacError, setRbacError] = useState<string | null>(null);

  const canIndex = hasPermission("data:upload");

  const loadConversationMessages = useCallback(
    async (orgId: string, convId: string) => {
      setLoadingMessages(true);
      try {
        const detail = await assistantService.getConversation(orgId, convId);
        setActiveConversationId(detail.id);
        setMessages(detail.messages);
      } catch (err) {
        reportError(err);
      } finally {
        setLoadingMessages(false);
      }
    },
    [reportError],
  );

  useEffect(() => {
    let active = true;
    async function initWorkspace() {
      if (!activeOrgId) {
        setRbacAllowed(true);
        setConversations([]);
        setMessages([]);
        setActiveConversationId(null);
        setSuggestions(DEFAULT_SUGGESTIONS);
        return;
      }

      setRbacChecking(true);
      setRbacError(null);
      try {
        await organizationService.checkAnalyticsAccess(activeOrgId);
        if (!active) return;
        setRbacAllowed(true);

        setLoadingThreads(true);
        const [convList, dynamicSuggestions] = await Promise.all([
          assistantService.listConversations(activeOrgId),
          typeof assistantService.getSuggestions === "function"
            ? assistantService.getSuggestions(activeOrgId).catch(() => DEFAULT_SUGGESTIONS)
            : Promise.resolve(DEFAULT_SUGGESTIONS),
        ]);
        if (!active) return;
        setConversations(convList);
        if (dynamicSuggestions.length > 0) {
          setSuggestions(dynamicSuggestions);
        }

        const requestedId = searchParams.get("thread");
        const prefillQ = searchParams.get("q");
        if (prefillQ) {
          setInput(prefillQ);
        }
        if (requestedId && convList.some((c) => c.id === requestedId)) {
          await loadConversationMessages(activeOrgId, requestedId);
        } else {
          setActiveConversationId(null);
          setMessages([]);
        }
      } catch (err) {
        if (active) {
          setRbacAllowed(false);
          setRbacError(normalizeError(err).message);
        }
      } finally {
        if (active) {
          setRbacChecking(false);
          setLoadingThreads(false);
        }
      }
    }

    void initWorkspace();
    return () => {
      active = false;
    };
  }, [activeOrgId, loadConversationMessages, searchParams]);

  const startNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setFailedPrompt(null);
    setSendErrorMessage(null);
    clearError();
  };

  const handleIndexDocuments = async () => {
    if (!activeOrgId || indexing) return;
    setIndexing(true);
    setIndexNotice(null);
    clearError();
    try {
      const res = await ragService.indexDocuments({ organization_id: activeOrgId });
      setIndexNotice(
        `Indexed ${res.datasets_processed} document(s): ${res.total_chunks} chunks ` +
          `(${res.embedded_chunks} newly embedded, ${res.reused_chunks} reused).`,
      );
    } catch (err) {
      reportError(err);
    } finally {
      setIndexing(false);
    }
  };

  const handleRenameSubmit = async (convId: string) => {
    if (!activeOrgId || !renameDraft.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      const updated = await assistantService.updateConversation(activeOrgId, convId, {
        title: renameDraft.trim(),
      });
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
      setRenamingId(null);
    } catch (err) {
      reportError(err);
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    if (!activeOrgId) return;
    try {
      await assistantService.deleteConversation(activeOrgId, convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversationId === convId) {
        startNewConversation();
      }
    } catch (err) {
      reportError(err);
    }
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending || !rbacAllowed || !activeOrgId) return;

    clearError();
    setFailedPrompt(null);
    setSendErrorMessage(null);
    setInput("");
    setSending(true);
    setStreamStage("Routing question and gathering context...");
    setStreamingDraft("");

    const controller = new AbortController();
    abortRef.current = controller;

    const optimisticUser: ConversationMessage = {
      id: `temp-user-${Date.now()}`,
      conversation_id: activeConversationId ?? "pending",
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    const applyCompletedResponse = (res: Awaited<ReturnType<typeof assistantService.chat>>) => {
      setActiveConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);

      const updatedSummary: ConversationSummary = {
        id: res.conversation_id,
        organization_id: activeOrgId,
        user_id: "",
        title: res.conversation_title,
        starred: false,
        last_route: res.payload.route,
        message_count: messages.length + 2,
        last_message_preview: res.assistant_message.content.slice(0, 120),
        created_at: res.user_message.created_at,
        updated_at: res.assistant_message.created_at,
      };

      setConversations((prev) => {
        const existing = prev.find((c) => c.id === res.conversation_id);
        const without = prev.filter((c) => c.id !== res.conversation_id);
        return [existing ? { ...updatedSummary, starred: existing.starred } : updatedSummary, ...without];
      });
    };

    try {
      if (typeof assistantService.chatStream === "function") {
        let completed = false;
        await assistantService.chatStream(
          {
            organization_id: activeOrgId,
            message: trimmed,
            conversation_id: activeConversationId,
          },
          {
            signal: controller.signal,
            onStatus: (_stage, label) => setStreamStage(label),
            onToken: (token) => setStreamingDraft((prev) => prev + token),
            onComplete: (res) => {
              completed = true;
              applyCompletedResponse(res);
            },
          },
        );
        if (!completed) {
          const fallback = await assistantService.chat({
            organization_id: activeOrgId,
            message: trimmed,
            conversation_id: activeConversationId,
          });
          applyCompletedResponse(fallback);
        }
      } else {
        const res = await assistantService.chat({
          organization_id: activeOrgId,
          message: trimmed,
          conversation_id: activeConversationId,
        });
        applyCompletedResponse(res);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      const normalized = normalizeError(err);
      setFailedPrompt(trimmed);
      setSendErrorMessage(normalized.message);
      reportError(err);
    } finally {
      abortRef.current = null;
      setStreamingDraft("");
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(input);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-5">
        <PageHeader
          title="AI Business Assistant"
          description="Unified conversational BI combining Text-to-SQL calculations, RAG document evidence, and follow-up memory."
          mode="live_api"
          modeLabel="Live Streaming SQL + RAG Assistant"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {activeConversationId &&
                activeOrgId &&
                typeof assistantService.exportConversation === "function" && (
                  <button
                    type="button"
                    onClick={() =>
                      void assistantService.exportConversation(
                        activeOrgId,
                        activeConversationId,
                        "markdown",
                      )
                    }
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
                  >
                    Export Report (.md)
                  </button>
                )}
              {canIndex && activeOrgId && (
                <button
                  type="button"
                  onClick={() => void handleIndexDocuments()}
                  disabled={indexing}
                  className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC] disabled:opacity-60"
                >
                  {indexing ? "Indexing Documents..." : "Index Documents for RAG"}
                </button>
              )}
            </div>
          }
        />

        {indexNotice && (
          <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs text-[#16A34A]">
            {indexNotice}
          </div>
        )}

        {rbacChecking ? (
          <LoadingState label="Verifying organization analytics permissions..." />
        ) : !rbacAllowed ? (
          <InlineErrorState
            title="Analytics & AI Access Restricted"
            message={
              rbacError ||
              "Your role in the active organization does not permit accessing the AI assistant (requires Analyst, Admin, or Owner)."
            }
          />
        ) : (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Chat History Sidebar */}
            <aside className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-3">
              <button
                type="button"
                onClick={startNewConversation}
                className="w-full rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#1D4ED8]"
              >
                + New Conversation
              </button>

              <div className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Your Conversations
              </div>
              <div className="mt-2 space-y-1.5">
                {loadingThreads ? (
                  <div className="py-4 text-xs text-[#64748B]">Loading history...</div>
                ) : conversations.length === 0 ? (
                  <div className="py-4 text-xs text-[#64748B]">No conversations yet.</div>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.id}
                      className={`group rounded-lg p-2.5 transition ${
                        activeConversationId === conv.id
                          ? "bg-[#EFF6FF] text-[#172554] ring-1 ring-[#BFDBFE]"
                          : "hover:bg-[#F8FAFC]"
                      }`}
                    >
                      {renamingId === conv.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            aria-label="Rename conversation title"
                            className="min-w-0 flex-1 rounded border border-[#2563EB] bg-white px-2 py-1 text-xs text-[#0F172A] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleRenameSubmit(conv.id)}
                            className="rounded bg-[#2563EB] px-2 py-1 text-[10px] font-medium text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingId(null)}
                            className="rounded border border-[#E2E8F0] px-1.5 py-1 text-[10px] text-[#64748B]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              activeOrgId && void loadConversationMessages(activeOrgId, conv.id)
                            }
                            className="w-full text-left"
                          >
                            <div className="truncate text-xs font-medium text-[#0F172A]">
                              {conv.title}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between text-[11px] text-[#64748B]">
                              <span>{conv.last_route ?? "Chat"}</span>
                              <span>{conv.message_count} msgs</span>
                            </div>
                          </button>
                          <div className="mt-1.5 flex items-center gap-2 text-[10px] text-[#64748B]">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(conv.id);
                                setRenameDraft(conv.title);
                              }}
                              className="hover:text-[#2563EB]"
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteConversation(conv.id)}
                              className="hover:text-[#DC2626]"
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </aside>

            {/* Conversational Analytics Workspace */}
            <section className="flex min-h-[580px] flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] lg:col-span-9">
              <div className="flex-1 space-y-5 overflow-y-auto p-6">
                {loadingMessages ? (
                  <LoadingState label="Loading conversation messages..." />
                ) : messages.length === 0 ? (
                  <div className="mx-auto max-w-2xl py-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
                      <SparklesIcon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-4 text-lg font-semibold text-[#0F172A]">
                      Ask anything about your business data
                    </h2>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Automatically routes quantitative questions to safe SQL, policy/document
                      questions to RAG, causal questions to Hybrid SQL + RAG, and ambiguous queries
                      to clarification.
                    </p>
                    <div className="mt-3 flex justify-center">
                      <DataSourceBadge
                        mode="live_api"
                        label="Connected to /api/v1/assistant/chat"
                      />
                    </div>

                    <div className="mt-6 grid gap-2.5 text-left sm:grid-cols-2">
                      {suggestions.map((item) => (
                        <button
                          key={item.question}
                          type="button"
                          onClick={() => void sendPrompt(item.question)}
                          className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left transition hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                        >
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                            {item.category}
                            {item.source_hint ? ` · ${item.source_hint}` : ""}
                          </div>
                          <div className="mt-1 text-xs font-medium text-[#0F172A]">
                            {item.question}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.role === "user") {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-xl rounded-2xl bg-[#2563EB] px-4 py-3 text-sm text-white shadow-2xs">
                            <p>{msg.content}</p>
                            <div className="mt-1 text-right text-[10px] text-white/75">
                              {formatTimestamp(msg.created_at)}
                            </div>
                          </div>
                        </div>
                      );
                    }

                    const payload = msg.structured_payload;
                    const routeMeta = payload?.route ? ROUTE_BADGE[payload.route] : null;

                    return (
                      <article
                        key={msg.id}
                        className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[#172554]">
                              Ask Your Business AI
                            </span>
                            {routeMeta && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${routeMeta.style}`}
                              >
                                {routeMeta.label}
                              </span>
                            )}
                            {typeof payload?.latency_ms === "number" && (
                              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#64748B] ring-1 ring-[#E2E8F0]">
                                {payload.latency_ms} ms
                              </span>
                            )}
                            {payload?.cache_hit && (
                              <span className="rounded-full bg-[#F0FDF4] px-2 py-0.5 text-[10px] font-medium text-[#16A34A] ring-1 ring-[#BBF7D0]">
                                Cached Retrieval
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#64748B]">
                            {formatTimestamp(msg.created_at)}
                          </span>
                        </div>

                        <p className="whitespace-pre-line text-sm leading-relaxed text-[#0F172A]">
                          {msg.content}
                        </p>

                        {payload && payload.calculated_metrics.length > 0 && (
                          <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#172554]">
                              Calculated Metrics (SQL Verified)
                            </div>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#0F172A]">
                              {payload.calculated_metrics.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {payload && payload.document_evidence.length > 0 && (
                          <div className="rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] p-3.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0EA5E9]">
                              Document Evidence (RAG Cited)
                            </div>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#0F172A]">
                              {payload.document_evidence.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {payload && payload.possible_explanations.length > 0 && (
                          <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#D97706]">
                              Possible Explanations (Analytical Interpretation)
                            </div>
                            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#0F172A]">
                              {payload.possible_explanations.map((item, i) => (
                                <li key={i}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {payload?.sql_details && (
                          <SqlResultPanel
                            details={payload.sql_details}
                            latencyMs={payload.latency_ms}
                            cacheHit={payload.cache_hit}
                          />
                        )}

                        {payload && payload.citations.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="text-[11px] font-medium text-[#64748B]">
                              Sources:
                            </span>
                            {payload.citations.map((src) => (
                              <span
                                key={src.chunk_id}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] text-[#0F172A]"
                              >
                                <span className="font-medium">
                                  [Source {src.source_number}] {src.document_name}
                                </span>
                                <span className="text-[#64748B]">
                                  ({src.page_number ? `Page ${src.page_number}` : "Section"} &middot;{" "}
                                  {Math.round(src.score * 100)}%)
                                </span>
                              </span>
                            ))}
                          </div>
                        )}

                        {payload &&
                          payload.followup_suggestions &&
                          payload.followup_suggestions.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-3">
                              <span className="text-[11px] font-medium text-[#64748B]">
                                Suggested Follow-ups:
                              </span>
                              {payload.followup_suggestions.map((follow) => (
                                <button
                                  key={follow}
                                  type="button"
                                  disabled={sending}
                                  onClick={() => void sendPrompt(follow)}
                                  className="rounded-full border border-[#BFDBFE] bg-white px-3 py-1 text-[11px] font-medium text-[#2563EB] transition hover:bg-[#EFF6FF]"
                                >
                                  {follow}
                                </button>
                              ))}
                            </div>
                          )}
                      </article>
                    );
                  })
                )}

                {sending && (
                  <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs text-[#0F172A]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#2563EB] border-t-transparent" />
                        <span className="font-medium text-[#172554]">{streamStage}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => abortRef.current?.abort()}
                        className="rounded border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] text-[#64748B] hover:bg-[#F8FAFC]"
                      >
                        Stop
                      </button>
                    </div>
                    {streamingDraft && (
                      <p className="whitespace-pre-line text-sm text-[#0F172A]">{streamingDraft}</p>
                    )}
                  </div>
                )}

                {failedPrompt && sendErrorMessage && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#DC2626]">
                    <div>
                      <span className="font-semibold">Query failed:</span> {sendErrorMessage}
                    </div>
                    <button
                      type="button"
                      onClick={() => void sendPrompt(failedPrompt)}
                      className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
                    >
                      Retry Question
                    </button>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSubmit}
                className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div className="flex items-end gap-3">
                  <textarea
                    rows={2}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask a quantitative, document, or follow-up business question..."
                    className="flex-1 resize-none rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#64748B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim() || !activeOrgId}
                    className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white shadow-2xs transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
