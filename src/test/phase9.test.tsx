import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DynamicChart } from "../components";
import { AppErrorProvider, AuthProvider } from "../context";
import { AskAiPage, HistoryPage, InsightsPage } from "../pages";
import {
  analyticsService,
  assistantService,
  authService,
  biPreviewService,
  organizationService,
} from "../services";
import type { ChartConfig, UserProfile } from "../types";

const PHASE9_USER: UserProfile = {
  id: "user-1",
  email: "owner@acme.com",
  full_name: "Acme Owner",
  is_active: true,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
  memberships: [
    {
      organization_id: "org-1",
      organization_name: "Acme Corp",
      organization_slug: "acme-corp",
      role: "Owner",
      permissions: [
        "org:read",
        "org:update",
        "org:delete",
        "members:read",
        "members:manage",
        "data:read",
        "data:upload",
        "data:manage",
        "analytics:access",
      ],
    },
  ],
};

function renderWithAuth(ui: React.ReactElement, route = "/ask-ai") {
  window.localStorage.setItem(
    "ayb_auth_tokens",
    JSON.stringify({
      access_token: "phase9-access-token",
      refresh_token: "phase9-refresh-token",
      token_type: "bearer",
      expires_in: 900,
    }),
  );
  window.localStorage.setItem("ayb_active_org_id", "org-1");

  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppErrorProvider>
        <AuthProvider>{ui}</AuthProvider>
      </AppErrorProvider>
    </MemoryRouter>,
  );
}

describe("Phase 9 Advanced Product Features", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, "getMe").mockResolvedValue(PHASE9_USER);
    vi.spyOn(organizationService, "checkAnalyticsAccess").mockResolvedValue({
      organization_id: "org-1",
      role: "Owner",
    });
  });

  it("renders chart SVG and PNG export triggers on DynamicChart", () => {
    const config: ChartConfig = {
      chart_type: "bar",
      title: "Regional Revenue",
      x_axis_key: "region",
      x_axis_label: "Region",
      y_axis_label: "Revenue ($)",
      series: [{ data_key: "revenue", label: "Revenue", color: "#4f46e5" }],
      data: [
        { region: "North America", revenue: 25000 },
        { region: "EMEA", revenue: 15000 },
      ],
    };

    render(<DynamicChart config={config} />);
    expect(screen.getByTestId("export-chart-svg")).toBeInTheDocument();
    expect(screen.getByTestId("export-chart-png")).toBeInTheDocument();
  });

  it("supports AskAiPage streaming, conversation rename/delete, and retry on error", async () => {
    const user = userEvent.setup();
    vi.spyOn(assistantService, "listConversations").mockResolvedValue([
      {
        id: "conv-1",
        organization_id: "org-1",
        user_id: "user-1",
        title: "Q4 Revenue Chat",
        starred: false,
        last_route: "SQL_ONLY",
        message_count: 2,
        last_message_preview: "Total revenue is $44,600.50",
        created_at: "2026-12-13T10:00:00Z",
        updated_at: "2026-12-13T10:05:00Z",
      },
    ]);
    vi.spyOn(assistantService, "getSuggestions").mockResolvedValue([
      {
        question: "Compare total revenue by region.",
        category: "SQL Analytics",
        source_hint: "sales.csv",
      },
    ]);
    vi.spyOn(assistantService, "updateConversation").mockResolvedValue({
      id: "conv-1",
      organization_id: "org-1",
      user_id: "user-1",
      title: "Renamed Executive Thread",
      starred: false,
      last_route: "SQL_ONLY",
      message_count: 2,
      last_message_preview: "Total revenue is $44,600.50",
      created_at: "2026-12-13T10:00:00Z",
      updated_at: "2026-12-13T10:06:00Z",
    });

    const streamSpy = vi
      .spyOn(assistantService, "chatStream")
      .mockRejectedValueOnce(new Error("Temporary timeout"))
      .mockImplementationOnce(async (_req, callbacks) => {
        callbacks.onStatus?.("querying_sql", "Executing SQL analytics...");
        callbacks.onToken?.("Verified total ");
        callbacks.onComplete({
          conversation_id: "conv-2",
          conversation_title: "Compare total revenue by region.",
          user_message: {
            id: "u1",
            conversation_id: "conv-2",
            role: "user",
            content: "Compare total revenue by region.",
            created_at: "2026-12-13T12:00:00Z",
          },
          assistant_message: {
            id: "a1",
            conversation_id: "conv-2",
            role: "assistant",
            content: "Verified total revenue across regions is $44,600.50.",
            route: "SQL_ONLY",
            structured_payload: {
              route: "SQL_ONLY",
              standalone_question: "Compare total revenue by region.",
              routing_reason: "Tabular query",
              calculated_metrics: ["Total Revenue: $44,600.50"],
              document_evidence: [],
              possible_explanations: [],
              insufficient_evidence: false,
              citations: [],
              latency_ms: 42,
              cache_hit: true,
              followup_suggestions: ["Break down by tier"],
            },
            created_at: "2026-12-13T12:00:01Z",
          },
          payload: {
            route: "SQL_ONLY",
            standalone_question: "Compare total revenue by region.",
            routing_reason: "Tabular query",
            calculated_metrics: ["Total Revenue: $44,600.50"],
            document_evidence: [],
            possible_explanations: [],
            insufficient_evidence: false,
            citations: [],
            latency_ms: 42,
            cache_hit: true,
            followup_suggestions: ["Break down by tier"],
          },
        });
      });

    renderWithAuth(<AskAiPage />);

    // Rename existing sidebar conversation
    await screen.findByText("Q4 Revenue Chat");
    await user.click(screen.getByRole("button", { name: "Rename" }));
    const renameInput = screen.getByLabelText("Rename conversation title");
    await user.clear(renameInput);
    await user.type(renameInput, "Renamed Executive Thread");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Renamed Executive Thread")).toBeInTheDocument();

    // Dynamic suggestion click -> triggers error -> Retry Question succeeds via stream
    await user.click(screen.getByText("Compare total revenue by region."));
    expect(await screen.findByText(/Query failed:/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry Question" }));

    await waitFor(() => expect(streamSpy).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/Verified total revenue across regions/i)).toBeInTheDocument();
    expect(screen.getByText("Cached Retrieval")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Break down by tier" })).toBeInTheDocument();
  });

  it("renders live analytics overview, execution history, and report download on InsightsPage", async () => {
    const user = userEvent.setup();
    vi.spyOn(biPreviewService, "getAnalyticsBundle").mockResolvedValue({
      timeframe: "30D",
      revenueTotal: "$100k",
      revenueChange: "+10%",
      ordersTotal: "200",
      ordersChange: "+5%",
      avgOrderValue: "$500",
      conversionRate: "4.0%",
      revenueSeries: [{ label: "Week 1", value: 50 }],
      categoryBreakdown: [{ label: "Enterprise", value: 60 }],
      insights: [],
    });
    vi.spyOn(analyticsService, "getOverview").mockResolvedValue({
      organization_id: "org-1",
      total_datasets: 4,
      tabular_datasets: 2,
      document_datasets: 2,
      total_uploaded_files: 4,
      total_chunks: 18,
      total_queries: 7,
      avg_latency_ms: 85.4,
      cache_hit_rate_pct: 42.9,
      route_breakdown: [{ route: "SQL_ONLY", count: 5 }],
      recent_insights: [],
      top_datasets: [],
    });
    vi.spyOn(analyticsService, "getHistory").mockResolvedValue({
      items: [
        {
          id: "log-1",
          organization_id: "org-1",
          user_id: "user-1",
          conversation_id: "conv-1",
          message_id: "msg-1",
          question: "Show monthly revenue trend",
          standalone_question: "Show monthly revenue trend",
          route: "SQL_ONLY",
          status: "success",
          datasets_used: ["sales_q4.csv"],
          sql_query: "SELECT month, revenue FROM sales_q4 LIMIT 100",
          row_count: 6,
          citation_count: 0,
          latency_ms: 61.2,
          cache_hit: true,
          insight_summary: "Revenue peaked in December.",
          insights_metadata: null,
          error_message: null,
          created_at: "2026-12-13T11:00:00Z",
        },
      ],
      meta: { total: 1, limit: 10, offset: 0, has_more: false },
    });
    const downloadSpy = vi.spyOn(analyticsService, "downloadReport").mockResolvedValue();

    renderWithAuth(<InsightsPage />, "/insights");

    expect(await screen.findByText("Executed AI Queries")).toBeInTheDocument();
    expect(screen.getByText("42.9% cached")).toBeInTheDocument();
    expect(screen.getByText("Show monthly revenue trend")).toBeInTheDocument();
    expect(screen.getByText("Revenue peaked in December.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Download Report (.md)" }));
    expect(downloadSpy).toHaveBeenCalledWith("org-1", "markdown");
  });

  it("supports inline conversation rename and pagination on HistoryPage", async () => {
    const user = userEvent.setup();
    vi.spyOn(assistantService, "listConversationsPaginated").mockResolvedValue({
      items: [
        {
          id: "conv-9",
          organization_id: "org-1",
          user_id: "user-1",
          title: "Initial Board Prep",
          starred: false,
          last_route: "HYBRID",
          message_count: 4,
          last_message_preview: "Executive summary ready",
          created_at: "2026-12-13T09:00:00Z",
          updated_at: "2026-12-13T09:10:00Z",
        },
      ],
      meta: { total: 12, limit: 10, offset: 0, has_more: true },
    });
    vi.spyOn(assistantService, "updateConversation").mockResolvedValue({
      id: "conv-9",
      organization_id: "org-1",
      user_id: "user-1",
      title: "Final Q4 Board Review",
      starred: false,
      last_route: "HYBRID",
      message_count: 4,
      last_message_preview: "Executive summary ready",
      created_at: "2026-12-13T09:00:00Z",
      updated_at: "2026-12-13T09:12:00Z",
    });

    renderWithAuth(<HistoryPage />, "/history");

    expect(await screen.findByText("Initial Board Prep")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Rename" }));
    const titleInput = screen.getByLabelText("Conversation title");
    await user.clear(titleInput);
    await user.type(titleInput, "Final Q4 Board Review");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Final Q4 Board Review")).toBeInTheDocument();
  });
});
