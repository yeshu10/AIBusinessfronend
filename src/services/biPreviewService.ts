import type {
  AnalyticsBundle,
  AnalyticsTimeframe,
  ChatMessage,
  ConversationThread,
  DataSourceItem,
  DatasetItem,
  OverviewSnapshot,
} from "../types";

/**
 * Typed UI preview service for Phase 3 BI screens whose backend AI,
 * ingestion, and dataset endpoints will be implemented in later phases.
 */

const OVERVIEW_DATA: OverviewSnapshot = {
  kpis: [
    {
      id: "datasets",
      label: "Total Datasets",
      value: "14",
      change: "+3 this month",
      trend: "up",
      subtitle: "Structured tables & files",
    },
    {
      id: "documents",
      label: "Uploaded Documents",
      value: "128",
      change: "+18 this week",
      trend: "up",
      subtitle: "PDF, CSV, XLSX & reports",
    },
    {
      id: "queries",
      label: "Total AI Queries",
      value: "1,482",
      change: "+24.6% vs last 30d",
      trend: "up",
      subtitle: "Natural language & SQL runs",
    },
    {
      id: "revenue",
      label: "Revenue Overview",
      value: "$482,900",
      change: "+14.2% MoM",
      trend: "up",
      subtitle: "Net recognized revenue",
    },
  ],
  revenueMonthly: [
    { label: "Jul", value: 310 },
    { label: "Aug", value: 342 },
    { label: "Sep", value: 368 },
    { label: "Oct", value: 405 },
    { label: "Nov", value: 438 },
    { label: "Dec", value: 483 },
  ],
  salesTrends: [
    { label: "W1", value: 112, secondaryValue: 96 },
    { label: "W2", value: 128, secondaryValue: 108 },
    { label: "W3", value: 121, secondaryValue: 114 },
    { label: "W4", value: 146, secondaryValue: 122 },
  ],
  recentActivity: [
    {
      id: "act-1",
      actor: "Revenue Ops",
      action: "Synced dataset",
      target: "Q4_Enterprise_Orders.csv",
      timestamp: "12 mins ago",
      category: "dataset",
    },
    {
      id: "act-2",
      actor: "Ask AI",
      action: "Answered query",
      target: "Top 5 regions by net margin in Q4",
      timestamp: "38 mins ago",
      category: "query",
    },
    {
      id: "act-3",
      actor: "Finance Team",
      action: "Uploaded document",
      target: "Annual_Procurement_Policy.pdf",
      timestamp: "2 hours ago",
      category: "upload",
    },
    {
      id: "act-4",
      actor: "Workspace",
      action: "Verified RBAC policy",
      target: "Organization isolation active",
      timestamp: "Today",
      category: "organization",
    },
  ],
  latestInsights: [
    {
      id: "ins-1",
      title: "Enterprise plan renewals jumped 19% in North America",
      summary:
        "Annual contract renewals outpaced Q3 projections, driven by multi-seat expansion in mid-market accounts.",
      impact: "Growth",
      metricDelta: "+19.4%",
      dataset: "subscriptions_ledger",
      generatedAt: "2 hours ago",
    },
    {
      id: "ins-2",
      title: "Refund spike detected in APAC starter tier",
      summary:
        "Refund rate rose 2.1 points over the last 7 days following onboarding friction on CSV imports.",
      impact: "Anomaly",
      metricDelta: "+2.1 pts",
      dataset: "stripe_refunds_q4",
      generatedAt: "5 hours ago",
    },
    {
      id: "ins-3",
      title: "High-margin SKU bundle opportunity identified",
      summary:
        "Customers purchasing Analytics Pro frequently add Data Connector packs within 14 days.",
      impact: "Opportunity",
      metricDelta: "$42k est.",
      dataset: "Q4_Enterprise_Orders.csv",
      generatedAt: "Yesterday",
    },
  ],
};

const INITIAL_THREADS: ConversationThread[] = [
  {
    id: "thread-rev-q4",
    title: "Q4 Revenue & Regional Breakdown",
    updatedAt: "Today, 2:14 PM",
    messageCount: 2,
    starred: true,
    summary: "Analyzed net revenue across regions and identified top growth segments.",
    tags: ["Revenue", "SQL", "Q4"],
    messages: [
      {
        id: "m-1",
        role: "user",
        content: "Show me monthly revenue trends for H2 and explain what drove the December spike.",
        createdAt: "2:14 PM",
      },
      {
        id: "m-2",
        role: "assistant",
        content:
          "Monthly net revenue grew steadily from $310k in July to $483k in December (+55.8% across H2). December's 10.3% MoM surge was led by Enterprise annual renewals ($194k) and add-on seat expansions in North America.",
        createdAt: "2:14 PM",
        sqlQuery: `SELECT
  DATE_TRUNC('month', invoiced_at) AS month,
  ROUND(SUM(net_amount_cents) / 100.0, 2) AS net_revenue_usd
FROM sales_orders
WHERE invoiced_at >= '2026-07-01'
GROUP BY 1
ORDER BY 1 ASC;`,
        sqlExplanation:
          "Aggregates finalized invoice net amounts from the sales_orders table grouped by calendar month for the second half of the year, excluding voided drafts.",
        chart: {
          title: "Monthly Net Revenue ($k)",
          unit: "$k",
          points: [
            { label: "Jul", value: 310 },
            { label: "Aug", value: 342 },
            { label: "Sep", value: 368 },
            { label: "Oct", value: 405 },
            { label: "Nov", value: 438 },
            { label: "Dec", value: 483 },
          ],
        },
        sources: [
          {
            id: "src-1",
            title: "Q4_Enterprise_Orders.csv",
            type: "Dataset",
            location: "12,480 rows",
          },
          {
            id: "src-2",
            title: "FY26_Board_Revenue_Memo.pdf",
            type: "Document",
            location: "Page 4",
          },
        ],
      },
    ],
  },
  {
    id: "thread-churn",
    title: "Customer Retention & Churn Cohorts",
    updatedAt: "Yesterday",
    messageCount: 2,
    starred: false,
    summary: "Evaluated 90-day cohort retention across self-serve vs enterprise tiers.",
    tags: ["Retention", "Cohorts"],
    messages: [
      {
        id: "m-3",
        role: "user",
        content: "Compare 90-day retention by plan tier.",
        createdAt: "Yesterday",
      },
      {
        id: "m-4",
        role: "assistant",
        content:
          "Enterprise accounts hold 96.4% 90-day retention compared to 88.1% in Growth and 74.5% in Starter. Accounts that connect at least 2 data sources within week 1 retain 2.3x better.",
        createdAt: "Yesterday",
        sqlQuery: `SELECT
  plan_tier,
  ROUND(AVG(retained_day_90::int) * 100, 1) AS retention_pct
FROM customer_cohorts
GROUP BY plan_tier
ORDER BY retention_pct DESC;`,
        sqlExplanation:
          "Computes the percentage of active customers remaining at day 90 segmented by subscription plan tier.",
        chart: {
          title: "90-Day Retention Rate (%)",
          unit: "%",
          points: [
            { label: "Enterprise", value: 96.4 },
            { label: "Growth", value: 88.1 },
            { label: "Starter", value: 74.5 },
          ],
        },
        sources: [
          {
            id: "src-3",
            title: "subscriptions_ledger",
            type: "Dataset",
            location: "PostgreSQL",
          },
        ],
      },
    ],
  },
];

const DATA_SOURCES: DataSourceItem[] = [
  {
    id: "ds-postgres",
    name: "Production Analytics DB",
    provider: "PostgreSQL 17",
    category: "Database",
    status: "Connected",
    recordsCount: "1.4M rows",
    lastSyncedAt: "5 mins ago",
    description: "Primary relational warehouse for orders, invoices, and customer cohorts.",
  },
  {
    id: "ds-uploads",
    name: "Workspace File Uploads",
    provider: "CSV / XLSX / PDF",
    category: "Files",
    status: "Connected",
    recordsCount: "128 files",
    lastSyncedAt: "12 mins ago",
    description: "Ad-hoc spreadsheets, financial PDFs, and policy documents uploaded by analysts.",
  },
  {
    id: "ds-stripe",
    name: "Stripe Billing",
    provider: "Stripe",
    category: "Payments",
    status: "Syncing",
    recordsCount: "84.2k events",
    lastSyncedAt: "Syncing now",
    description: "Subscriptions, MRR movements, refunds, and invoice payment status.",
  },
  {
    id: "ds-sheets",
    name: "Finance Forecast Sheets",
    provider: "Google Sheets",
    category: "Spreadsheet",
    status: "Available",
    recordsCount: "—",
    lastSyncedAt: null,
    description: "Connect live budget targets and quarterly forecast spreadsheets.",
  },
  {
    id: "ds-hubspot",
    name: "HubSpot CRM",
    provider: "HubSpot",
    category: "CRM",
    status: "Available",
    recordsCount: "—",
    lastSyncedAt: null,
    description: "Pipeline stages, deal velocity, and sales attribution metrics.",
  },
];

const DATASETS: DatasetItem[] = [
  {
    id: "dset-1",
    name: "Q4_Enterprise_Orders.csv",
    sourceName: "Workspace File Uploads",
    format: "CSV",
    rowCount: 12480,
    columnCount: 8,
    sizeLabel: "4.8 MB",
    status: "Ready",
    updatedAt: "12 mins ago",
    columns: [
      { name: "order_id", type: "string", nullable: false },
      { name: "region", type: "string", nullable: false },
      { name: "segment", type: "string", nullable: false },
      { name: "net_amount", type: "currency", nullable: false },
      { name: "invoiced_at", type: "date", nullable: false },
    ],
    sampleRows: [
      { order_id: "ORD-9041", region: "North America", segment: "Enterprise", net_amount: 14800, invoiced_at: "2026-12-08" },
      { order_id: "ORD-9042", region: "EMEA", segment: "Mid-Market", net_amount: 6450, invoiced_at: "2026-12-08" },
      { order_id: "ORD-9043", region: "APAC", segment: "Enterprise", net_amount: 19200, invoiced_at: "2026-12-09" },
    ],
  },
  {
    id: "dset-2",
    name: "subscriptions_ledger",
    sourceName: "Production Analytics DB",
    format: "PostgreSQL",
    rowCount: 58320,
    columnCount: 11,
    sizeLabel: "22.4 MB",
    status: "Ready",
    updatedAt: "5 mins ago",
    columns: [
      { name: "account_id", type: "string", nullable: false },
      { name: "plan_tier", type: "string", nullable: false },
      { name: "mrr_usd", type: "currency", nullable: false },
      { name: "retained_day_90", type: "boolean", nullable: false },
      { name: "renewed_at", type: "date", nullable: true },
    ],
    sampleRows: [
      { account_id: "ACC-118", plan_tier: "Enterprise", mrr_usd: 2400, retained_day_90: "true", renewed_at: "2026-12-01" },
      { account_id: "ACC-119", plan_tier: "Growth", mrr_usd: 690, retained_day_90: "true", renewed_at: "2026-12-03" },
    ],
  },
  {
    id: "dset-3",
    name: "FY26_Board_Revenue_Memo.pdf",
    sourceName: "Workspace File Uploads",
    format: "PDF",
    rowCount: 24,
    columnCount: 3,
    sizeLabel: "1.9 MB",
    status: "Ready",
    updatedAt: "2 hours ago",
    columns: [
      { name: "page_number", type: "number", nullable: false },
      { name: "section_heading", type: "string", nullable: false },
      { name: "chunk_text", type: "string", nullable: false },
    ],
    sampleRows: [
      { page_number: 1, section_heading: "Executive Summary", chunk_text: "H2 net revenue exceeded target by 8.4%..." },
      { page_number: 4, section_heading: "Regional Performance", chunk_text: "North America enterprise renewals..." },
    ],
  },
  {
    id: "dset-4",
    name: "stripe_refunds_q4.xlsx",
    sourceName: "Stripe Billing",
    format: "XLSX",
    rowCount: 1840,
    columnCount: 6,
    sizeLabel: "940 KB",
    status: "Processing",
    updatedAt: "Just now",
    columns: [
      { name: "refund_id", type: "string", nullable: false },
      { name: "amount_usd", type: "currency", nullable: false },
      { name: "reason", type: "string", nullable: true },
      { name: "created_at", type: "date", nullable: false },
    ],
    sampleRows: [
      { refund_id: "REF-401", amount_usd: 99, reason: "duplicate_charge", created_at: "2026-12-10" },
    ],
  },
];

const ANALYTICS_BY_TIMEFRAME: Record<AnalyticsTimeframe, AnalyticsBundle> = {
  "7D": {
    timeframe: "7D",
    revenueTotal: "$118,400",
    revenueChange: "+6.4%",
    ordersTotal: "342",
    ordersChange: "+4.1%",
    avgOrderValue: "$346",
    conversionRate: "4.8%",
    revenueSeries: [
      { label: "Mon", value: 14 },
      { label: "Tue", value: 16 },
      { label: "Wed", value: 15 },
      { label: "Thu", value: 19 },
      { label: "Fri", value: 21 },
      { label: "Sat", value: 16 },
      { label: "Sun", value: 17 },
    ],
    categoryBreakdown: [
      { label: "Enterprise", value: 64 },
      { label: "Mid-Market", value: 34 },
      { label: "Self-Serve", value: 20 },
    ],
    insights: OVERVIEW_DATA.latestInsights,
  },
  "30D": {
    timeframe: "30D",
    revenueTotal: "$482,900",
    revenueChange: "+14.2%",
    ordersTotal: "1,418",
    ordersChange: "+11.5%",
    avgOrderValue: "$340",
    conversionRate: "5.1%",
    revenueSeries: OVERVIEW_DATA.salesTrends,
    categoryBreakdown: [
      { label: "Enterprise", value: 256 },
      { label: "Mid-Market", value: 142 },
      { label: "Self-Serve", value: 85 },
    ],
    insights: OVERVIEW_DATA.latestInsights,
  },
  "90D": {
    timeframe: "90D",
    revenueTotal: "$1,326,000",
    revenueChange: "+18.9%",
    ordersTotal: "3,980",
    ordersChange: "+15.2%",
    avgOrderValue: "$333",
    conversionRate: "4.9%",
    revenueSeries: [
      { label: "Oct", value: 405 },
      { label: "Nov", value: 438 },
      { label: "Dec", value: 483 },
    ],
    categoryBreakdown: [
      { label: "Enterprise", value: 710 },
      { label: "Mid-Market", value: 396 },
      { label: "Self-Serve", value: 220 },
    ],
    insights: OVERVIEW_DATA.latestInsights,
  },
  "12M": {
    timeframe: "12M",
    revenueTotal: "$4,610,000",
    revenueChange: "+31.4%",
    ordersTotal: "14,290",
    ordersChange: "+26.8%",
    avgOrderValue: "$322",
    conversionRate: "4.6%",
    revenueSeries: [
      { label: "Q1", value: 890 },
      { label: "Q2", value: 1040 },
      { label: "Q3", value: 1210 },
      { label: "Q4", value: 1470 },
    ],
    categoryBreakdown: [
      { label: "Enterprise", value: 2490 },
      { label: "Mid-Market", value: 1380 },
      { label: "Self-Serve", value: 740 },
    ],
    insights: OVERVIEW_DATA.latestInsights,
  },
};

export const biPreviewService = {
  getOverviewSnapshot(): Promise<OverviewSnapshot> {
    return Promise.resolve(OVERVIEW_DATA);
  },

  getConversationThreads(): Promise<ConversationThread[]> {
    return Promise.resolve(INITIAL_THREADS.map((t) => ({ ...t, messages: [...t.messages] })));
  },

  generatePreviewAssistantReply(prompt: string): Promise<ChatMessage> {
    const lower = prompt.toLowerCase();
    const isChurn = lower.includes("churn") || lower.includes("retention");

    return new Promise((resolve) => {
      window.setTimeout(() => {
        resolve({
          id: `msg-${Date.now()}`,
          role: "assistant",
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          content: isChurn
            ? "Preview insight: 90-day cohort retention averages 96.4% on Enterprise plans and 88.1% on Growth plans. Connecting live backend AI in Phase 4 will query your organization's indexed tables directly."
            : `Preview insight for "${prompt}": Q4 net revenue reached $483k (+10.3% MoM), with North America Enterprise accounts contributing 53% of total volume.`,
          sqlQuery: isChurn
            ? `SELECT plan_tier, ROUND(AVG(retained_day_90::int) * 100, 1) AS retention_pct\nFROM customer_cohorts\nGROUP BY plan_tier;`
            : `SELECT region, ROUND(SUM(net_amount), 2) AS total_revenue\nFROM q4_enterprise_orders\nGROUP BY region\nORDER BY total_revenue DESC;`,
          sqlExplanation:
            "Generated preview SQL illustrating how natural-language questions map to organization-scoped analytical queries.",
          chart: isChurn
            ? {
                title: "Retention by Tier (%)",
                unit: "%",
                points: [
                  { label: "Enterprise", value: 96.4 },
                  { label: "Growth", value: 88.1 },
                  { label: "Starter", value: 74.5 },
                ],
              }
            : {
                title: "Revenue by Region ($k)",
                unit: "$k",
                points: [
                  { label: "North America", value: 256 },
                  { label: "EMEA", value: 142 },
                  { label: "APAC", value: 85 },
                ],
              },
          sources: [
            {
              id: "prev-src-1",
              title: "Q4_Enterprise_Orders.csv",
              type: "Dataset",
              location: "UI Preview",
            },
          ],
        });
      }, 350);
    });
  },

  getDataSources(): Promise<DataSourceItem[]> {
    return Promise.resolve(DATA_SOURCES);
  },

  getDatasets(): Promise<DatasetItem[]> {
    return Promise.resolve(DATASETS);
  },

  getAnalyticsBundle(timeframe: AnalyticsTimeframe): Promise<AnalyticsBundle> {
    return Promise.resolve(ANALYTICS_BY_TIMEFRAME[timeframe]);
  },
};
