import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DynamicChart, SqlResultPanel } from "../components";
import type { ChartConfig, SqlDetails } from "../types";
import { buildCsvContent, validateChartConfig } from "../utils";

const SAMPLE_LINE_CONFIG: ChartConfig = {
  chart_type: "line",
  title: "Revenue by Month",
  x_axis_key: "month",
  x_axis_label: "Month",
  y_axis_label: "Revenue",
  series: [{ data_key: "revenue", label: "Revenue", color: "#4f46e5" }],
  data: [
    { month: "Jul", revenue: 12000 },
    { month: "Aug", revenue: 15000 },
    { month: "Sep", revenue: 18000 },
  ],
  insights: {
    primary_metric: "revenue",
    primary_metric_label: "Revenue",
    highest: { label: "Sep", value: 18000 },
    lowest: { label: "Jul", value: 12000 },
    total: 45000,
    average: 15000,
    first_to_last_change_pct: 50,
    trend_direction: "upward",
    significant_changes: [
      {
        from_label: "Jul",
        to_label: "Aug",
        delta: 3000,
        pct_change: 25,
        direction: "increase",
      },
    ],
    summary: "Revenue peaked at 18,000.00 (Sep) and was lowest at 12,000.00 (Jul).",
  },
};

describe("Phase 8 Chart Validation, Rendering, and CSV Export", () => {
  it("validates chart configurations and rejects empty or malformed configs", () => {
    expect(validateChartConfig(null).valid).toBe(false);
    expect(
      validateChartConfig({
        ...SAMPLE_LINE_CONFIG,
        data: [],
      }).valid,
    ).toBe(false);
    expect(
      validateChartConfig({
        ...SAMPLE_LINE_CONFIG,
        x_axis_key: "nonexistent",
      }).valid,
    ).toBe(false);
    expect(
      validateChartConfig({
        ...SAMPLE_LINE_CONFIG,
        series: [{ data_key: "missing_metric", label: "Missing", color: "#000" }],
      }).valid,
    ).toBe(false);

    expect(validateChartConfig(SAMPLE_LINE_CONFIG).valid).toBe(true);
  });

  it("renders empty fallback cleanly when dataset is empty", () => {
    render(<DynamicChart config={{ ...SAMPLE_LINE_CONFIG, data: [] }} />);
    expect(screen.getByText(/Chart dataset is empty/i)).toBeInTheDocument();
  });

  it("renders DynamicChart and supports switching chart types", async () => {
    const user = userEvent.setup();
    render(<DynamicChart config={SAMPLE_LINE_CONFIG} />);

    const container = screen.getByTestId("dynamic-chart");
    expect(container).toHaveAttribute("data-chart-type", "line");
    expect(screen.getByText("Revenue by Month")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Pie" }));
    expect(screen.getByTestId("dynamic-chart")).toHaveAttribute("data-chart-type", "pie");

    await user.click(screen.getByRole("button", { name: "Horizontal" }));
    expect(screen.getByTestId("dynamic-chart")).toHaveAttribute(
      "data-chart-type",
      "horizontal_bar",
    );
  });

  it("renders SqlResultPanel with insights, table toggle, and CSV export", async () => {
    const user = userEvent.setup();
    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-csv");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const details: SqlDetails = {
      sql_query: "SELECT month, revenue FROM monthly_sales",
      explanation: "Monthly revenue totals.",
      calculation_notes: "Direct sum.",
      datasets_used: ["monthly_sales.csv"],
      columns: ["month", "revenue"],
      rows: SAMPLE_LINE_CONFIG.data,
      row_count: 3,
      chart: SAMPLE_LINE_CONFIG,
    };

    render(<SqlResultPanel details={details} />);

    expect(screen.getByText(/18,000 \(Sep\)/)).toBeInTheDocument();
    expect(screen.getByText(/12,000 \(Jul\)/)).toBeInTheDocument();
    expect(screen.getByText(/\+50% \(upward\)/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Table View \(3\)/i }));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("18000")).toBeInTheDocument();

    createObjectUrlSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it("escapes commas and quotes accurately when building CSV output", () => {
    const csv = buildCsvContent(
      ["region", "note"],
      [{ region: "North, America", note: 'Quoted "text"' }],
    );
    expect(csv).toBe('region,note\r\n"North, America","Quoted ""text"""');
  });
});
