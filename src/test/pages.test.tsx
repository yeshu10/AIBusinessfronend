import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppRoutes } from "../App";
import { AppErrorProvider, AuthProvider } from "../context";
import {
  analyticsService,
  assistantService,
  authService,
  healthService,
  ingestionService,
  organizationService,
} from "../services";
import type {
  ChartConfig,
  ConversationSummary,
  DatasetDetail,
  DatasetSummary,
  UploadedFileRecord,
  UserProfile,
} from "../types";

const MOCK_USER: UserProfile = {
  id: "user-1",
  email: "owner@acme.com",
  full_name: "Alex Morgan",
  is_active: true,
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-01T10:00:00Z",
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

const MOCK_DATASETS: DatasetSummary[] = [
  {
    id: "dset-1",
    organization_id: "org-1",
    uploaded_file_id: "file-1",
    name: "Q4_Enterprise_Orders.csv",
    dataset_kind: "tabular",
    source_format: "CSV",
    sheet_name: null,
    row_count: 5,
    column_count: 3,
    document_page_count: null,
    document_word_count: null,
    document_metadata: null,
    status: "Ready",
    created_at: "2026-12-11T10:00:00Z",
    updated_at: "2026-12-11T10:00:00Z",
  },
  {
    id: "dset-2",
    organization_id: "org-1",
    uploaded_file_id: "file-2",
    name: "subscriptions_ledger.xlsx",
    dataset_kind: "tabular",
    source_format: "XLSX",
    sheet_name: "Sheet1",
    row_count: 10,
    column_count: 2,
    document_page_count: null,
    document_word_count: null,
    document_metadata: null,
    status: "Ready",
    created_at: "2026-12-11T10:05:00Z",
    updated_at: "2026-12-11T10:05:00Z",
  },
];

const MOCK_DATASET_DETAIL_1: DatasetDetail = {
  ...MOCK_DATASETS[0],
  columns: [
    {
      id: "col-1",
      column_index: 0,
      column_name: "order_date",
      detected_type: "date",
      nullable: false,
      missing_count: 0,
      unique_count: 5,
      sample_values: ["2026-12-01"],
    },
  ],
  preview_rows: [{ order_date: "2026-12-01" }],
  document_sections: [],
  extraction_errors: [],
};

const MOCK_DATASET_DETAIL_2: DatasetDetail = {
  ...MOCK_DATASETS[1],
  columns: [
    {
      id: "col-2",
      column_index: 0,
      column_name: "plan_tier",
      detected_type: "category",
      nullable: false,
      missing_count: 0,
      unique_count: 3,
      sample_values: ["Enterprise", "Growth"],
    },
  ],
  preview_rows: [{ plan_tier: "Enterprise" }],
  document_sections: [],
  extraction_errors: [],
};

const MOCK_UPLOADED_FILE: UploadedFileRecord = {
  id: "file-1",
  organization_id: "org-1",
  uploaded_by_user_id: "user-1",
  original_filename: "sales.csv",
  sanitized_filename: "sales.csv",
  file_extension: "csv",
  declared_content_type: "text/csv",
  detected_mime_type: "text/csv",
  file_size_bytes: 128,
  sha256_checksum: "abc123def456",
  upload_status: "Uploaded",
  processing_status: "Completed",
  processing_report: {
    dataset_kind: "tabular",
    datasets_created: 1,
    total_rows: 5,
    total_columns: 3,
    document_pages: 0,
    document_words: 0,
    warnings_count: 0,
    errors_count: 0,
    duration_ms: 12.4,
  },
  created_at: "2026-12-11T10:00:00Z",
  updated_at: "2026-12-11T10:00:00Z",
};

function seedAuthenticatedSession() {
  window.localStorage.setItem(
    "ayb_auth_tokens",
    JSON.stringify({
      access_token: "test-access-token",
      refresh_token: "test-refresh-token",
      token_type: "bearer",
      expires_in: 900,
    }),
  );
  window.localStorage.setItem("ayb_active_org_id", "org-1");
}

function renderAtRoute(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppErrorProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </AppErrorProvider>
    </MemoryRouter>,
  );
}

describe("Ask Your Business Phase 3 & 4 Frontend Pages", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authService, "getMe").mockResolvedValue(MOCK_USER);
    vi.spyOn(authService, "getConfig").mockResolvedValue({ email_enabled: false });
    vi.spyOn(healthService, "getReadiness").mockResolvedValue({
      status: "ok",
      service: "Ask Your Business API",
      version: "0.1.0",
      environment: "development",
      timestamp: "2026-12-11T10:00:00Z",
      database: {
        connected: true,
        latency_ms: 2.4,
        dialect: "postgresql",
        alembic_revision: "f73144294a4b",
        error: null,
      },
    });
    vi.spyOn(organizationService, "checkAnalyticsAccess").mockResolvedValue({
      organization_id: "org-1",
      role: "Owner",
    });
    vi.spyOn(organizationService, "checkDataUploadAccess").mockResolvedValue({
      organization_id: "org-1",
      role: "Owner",
    });
    vi.spyOn(organizationService, "listMembers").mockResolvedValue([
      {
        id: "mem-1",
        organization_id: "org-1",
        user_id: "user-1",
        email: "owner@acme.com",
        full_name: "Alex Morgan",
        role: "Owner",
        joined_at: "2026-12-01T10:00:00Z",
      },
    ]);
    vi.spyOn(ingestionService, "listUploads").mockResolvedValue([]);
    vi.spyOn(ingestionService, "listUploadsPaginated").mockResolvedValue({
      items: [],
      meta: null,
    });
    vi.spyOn(ingestionService, "uploadFile").mockResolvedValue({
      file: MOCK_UPLOADED_FILE,
      datasets: [MOCK_DATASETS[0]],
      extraction_errors: [],
    });
    vi.spyOn(ingestionService, "listDatasets").mockResolvedValue(MOCK_DATASETS);
    vi.spyOn(ingestionService, "listDatasetsPaginated").mockResolvedValue({
      items: MOCK_DATASETS,
      meta: null,
    });
    vi.spyOn(analyticsService, "getOverview").mockResolvedValue({
      organization_id: "org-1",
      total_datasets: 2,
      tabular_datasets: 2,
      document_datasets: 0,
      total_uploaded_files: 0,
      total_chunks: 0,
      total_queries: 0,
      avg_latency_ms: 0,
      cache_hit_rate_pct: 0,
      route_breakdown: [],
      recent_insights: [],
      top_datasets: [],
    });
    vi.spyOn(analyticsService, "getHistory").mockResolvedValue({
      items: [],
      meta: null,
    });
    vi.spyOn(assistantService, "getSuggestions").mockResolvedValue([
      {
        question: "What was total revenue and units sold across regions?",
        category: "SQL Analytics",
      },
    ]);
    vi.spyOn(assistantService, "chatStream").mockImplementation(async (req, callbacks) => {
      const res = await assistantService.chat(req);
      callbacks.onComplete(res);
    });
    vi.spyOn(ingestionService, "getDatasetDetail").mockImplementation(async (_orgId, dsId) => {
      return dsId === "dset-2" ? MOCK_DATASET_DETAIL_2 : MOCK_DATASET_DETAIL_1;
    });
    const mockConversations: ConversationSummary[] = [
      {
        id: "conv-1",
        organization_id: "org-1",
        user_id: "user-1",
        title: "Q4 Revenue & Regional Breakdown",
        starred: true,
        last_route: "HYBRID",
        message_count: 2,
        last_message_preview: "Enterprise net revenue grew 14.2% in Q4.",
        created_at: "2026-12-11T10:00:00Z",
        updated_at: "2026-12-11T10:05:00Z",
      },
    ];
    vi.spyOn(assistantService, "listConversations").mockResolvedValue(mockConversations);
    vi.spyOn(assistantService, "listConversationsPaginated").mockResolvedValue({
      items: mockConversations,
      meta: null,
    });
    vi.spyOn(assistantService, "deleteConversation").mockResolvedValue({ deleted: true });
    const mockChart: ChartConfig = {
      chart_type: "bar",
      title: "Total Revenue by Region",
      x_axis_key: "region",
      x_axis_label: "Region",
      y_axis_label: "Total Revenue",
      series: [{ data_key: "total_revenue", label: "Total Revenue", color: "#4f46e5" }],
      data: [
        { region: "North America", total_revenue: 31400 },
        { region: "EMEA", total_revenue: 13200 },
      ],
      insights: {
        primary_metric: "total_revenue",
        primary_metric_label: "Total Revenue",
        highest: { label: "North America", value: 31400 },
        lowest: { label: "EMEA", value: 13200 },
        total: 44600,
        average: 22300,
        first_to_last_change_pct: null,
        trend_direction: "n/a",
        significant_changes: [],
        summary: "Total Revenue peaked at 31,400.00 (North America).",
      },
    };

    vi.spyOn(assistantService, "chat").mockResolvedValue({
      conversation_id: "conv-new",
      conversation_title: "Q4 Regional Revenue",
      user_message: {
        id: "msg-u1",
        conversation_id: "conv-new",
        role: "user",
        content: "What was total revenue and units sold across regions?",
        created_at: "2026-12-11T10:00:00Z",
      },
      assistant_message: {
        id: "msg-a1",
        conversation_id: "conv-new",
        role: "assistant",
        content: "Enterprise net revenue grew 14.2% in Q4 [Source 1].",
        route: "HYBRID",
        created_at: "2026-12-11T10:00:01Z",
        structured_payload: {
          route: "HYBRID",
          standalone_question: "What was total revenue and units sold across regions?",
          routing_reason: "Combines SQL sales metrics with document context.",
          calculated_metrics: ["total_revenue: 44600.5"],
          document_evidence: ["Governance policy verified [Source 1]."],
          possible_explanations: ["Strong North America renewals drove Q4 growth."],
          insufficient_evidence: false,
          sql_details: {
            sql_query:
              "SELECT region, SUM(revenue) AS total_revenue FROM sample_sales_q4 GROUP BY region",
            explanation: "Aggregates revenue by region.",
            calculation_notes: "Excludes missing cells.",
            datasets_used: ["sample_sales_q4.csv"],
            columns: ["region", "total_revenue"],
            rows: mockChart.data,
            row_count: 2,
            chart: mockChart,
          },
          citations: [
            {
              source_number: 1,
              chunk_id: "chunk-1",
              dataset_id: "dset-1",
              document_name: "sample_business_policy.pdf",
              page_number: 1,
              section_heading: "1. Executive Summary",
              chunk_index: 0,
              score: 0.91,
              excerpt: "Net enterprise revenue increased 14.2 percent in Q4.",
            },
          ],
        },
      },
      payload: {
        route: "HYBRID",
        standalone_question: "What was total revenue and units sold across regions?",
        routing_reason: "Combines SQL sales metrics with document context.",
        calculated_metrics: ["total_revenue: 44600.5"],
        document_evidence: ["Governance policy verified [Source 1]."],
        possible_explanations: ["Strong North America renewals drove Q4 growth."],
        insufficient_evidence: false,
        sql_details: {
          sql_query:
            "SELECT region, SUM(revenue) AS total_revenue FROM sample_sales_q4 GROUP BY region",
          explanation: "Aggregates revenue by region.",
          calculation_notes: "Excludes missing cells.",
          datasets_used: ["sample_sales_q4.csv"],
          columns: ["region", "total_revenue"],
          rows: mockChart.data,
          row_count: 2,
          chart: mockChart,
        },
        citations: [
          {
            source_number: 1,
            chunk_id: "chunk-1",
            dataset_id: "dset-1",
            document_name: "sample_business_policy.pdf",
            page_number: 1,
            section_heading: "1. Executive Summary",
            chunk_index: 0,
            score: 0.91,
            excerpt: "Net enterprise revenue increased 14.2 percent in Q4.",
          },
        ],
      },
    });
  });

  it("redirects unauthenticated users from protected routes to login", async () => {
    renderAtRoute("/dashboard");
    expect(await screen.findByText(/Sign in to your workspace/i)).toBeInTheDocument();
  });

  it("renders Register and Forgot Password pages cleanly", async () => {
    renderAtRoute("/register");
    expect(await screen.findByText(/Create your account/i)).toBeInTheDocument();

    renderAtRoute("/forgot-password");
    expect(await screen.findByText(/Email delivery is not configured/i)).toBeInTheDocument();
  });

  it("renders Dashboard Overview with live dataset counts, charts, insights, and live health", async () => {
    seedAuthenticatedSession();
    renderAtRoute("/dashboard");

    expect(await screen.findByText(/Welcome back, Alex Morgan/i)).toBeInTheDocument();
    expect(await screen.findByText("Total Datasets")).toBeInTheDocument();
    expect(screen.getByText("Uploaded Documents")).toBeInTheDocument();
    expect(screen.getByText("Total AI Queries")).toBeInTheDocument();
    expect(screen.getAllByText("Revenue Overview").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Sales Trends")).toBeInTheDocument();
    expect(screen.getByText(/Latest AI-Generated Insights/i)).toBeInTheDocument();
    expect(screen.getByText("Recent Activity")).toBeInTheDocument();
    expect(await screen.findByText(/Operational/i)).toBeInTheDocument();
  });

  it("renders AI Business Assistant and displays hybrid SQL + RAG response", async () => {
    seedAuthenticatedSession();
    const user = userEvent.setup();
    renderAtRoute("/ask-ai");

    expect(
      await screen.findByText(/Ask anything about your business data/i),
    ).toBeInTheDocument();
    const suggestedBtn = screen.getByRole("button", {
      name: /What was total revenue and units sold across regions/i,
    });
    await user.click(suggestedBtn);

    expect(await screen.findByText(/Enterprise net revenue grew 14.2% in Q4/i)).toBeInTheDocument();
    expect(screen.getByText(/Calculated Metrics \(SQL Verified\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Document Evidence \(RAG Cited\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Possible Explanations/i)).toBeInTheDocument();
    expect(screen.getByText(/\[Source 1\] sample_business_policy\.pdf/i)).toBeInTheDocument();
  });

  it("shows RBAC restriction on Ask AI when analytics access is denied", async () => {
    seedAuthenticatedSession();
    vi.spyOn(organizationService, "checkAnalyticsAccess").mockRejectedValue(
      new Error("Your role does not permit this action."),
    );

    renderAtRoute("/ask-ai");
    expect(await screen.findByText(/Analytics & AI Access Restricted/i)).toBeInTheDocument();
  });

  it("renders Data Sources with search filtering and empty state", async () => {
    seedAuthenticatedSession();
    const user = userEvent.setup();
    renderAtRoute("/data-sources");

    expect(await screen.findByText("Production Analytics DB")).toBeInTheDocument();
    const searchInput = screen.getByPlaceholderText(/Search connectors/i);
    await user.type(searchInput, "nonexistent-source");
    expect(await screen.findByText(/No matching data sources/i)).toBeInTheDocument();
  });

  it("renders Upload Data page, rejects unsupported files, and uploads valid CSV via API", async () => {
    seedAuthenticatedSession();
    const user = userEvent.setup({ applyAccept: false });
    renderAtRoute("/upload");

    expect(await screen.findByText(/Drag and drop files here, or browse/i)).toBeInTheDocument();
    const fileInput = screen.getByLabelText(/Upload business files/i);

    const badFile = new File(["binary"], "malware.exe", { type: "application/octet-stream" });
    await user.upload(fileInput, badFile);
    expect((await screen.findAllByText(/Unsupported file type/i)).length).toBeGreaterThanOrEqual(1);

    const csvFile = new File(["id,amount\n1,100"], "sales.csv", { type: "text/csv" });
    await user.upload(fileInput, csvFile);
    expect((await screen.findAllByText("sales.csv")).length).toBeGreaterThanOrEqual(1);
    expect(ingestionService.uploadFile).toHaveBeenCalledTimes(1);
  });

  it("renders Datasets page from live API and inspects dataset schema", async () => {
    seedAuthenticatedSession();
    const user = userEvent.setup();
    renderAtRoute("/datasets");

    expect(
      (await screen.findAllByText("Q4_Enterprise_Orders.csv")).length,
    ).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByText("subscriptions_ledger.xlsx"));
    await waitFor(() => {
      expect(screen.getAllByText("plan_tier").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders Analytics and Insights page and supports timeframe switching", async () => {
    seedAuthenticatedSession();
    const user = userEvent.setup();
    renderAtRoute("/insights");

    expect((await screen.findAllByText(/Revenue \(30D\)/i)).length).toBeGreaterThanOrEqual(1);
    await user.click(screen.getByRole("button", { name: "12M" }));
    expect((await screen.findAllByText(/Revenue \(12M\)/i)).length).toBeGreaterThanOrEqual(1);
  });

  it("renders Conversation History page with filtering and deletion", async () => {
    seedAuthenticatedSession();
    const user = userEvent.setup();
    renderAtRoute("/history");

    expect(await screen.findByText("Q4 Revenue & Regional Breakdown")).toBeInTheDocument();
    const deleteButtons = screen.getAllByRole("button", { name: "Delete" });
    await user.click(deleteButtons[0]);
    expect(screen.queryByText("Q4 Revenue & Regional Breakdown")).not.toBeInTheDocument();
  });

  it("renders Organization Settings and User Profile connected to live APIs", async () => {
    seedAuthenticatedSession();
    renderAtRoute("/organizations");

    expect(await screen.findByText(/General Settings/i)).toBeInTheDocument();
    expect(await screen.findByText("owner@acme.com")).toBeInTheDocument();

    renderAtRoute("/profile");
    expect(await screen.findByText("Account Information")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Alex Morgan")).toBeInTheDocument();
  });
});
