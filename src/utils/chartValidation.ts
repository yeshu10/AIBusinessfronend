import type { ChartConfig, ChartType } from "../types";

const SUPPORTED_CHART_TYPES: ReadonlySet<ChartType> = new Set([
  "bar",
  "line",
  "pie",
  "area",
  "horizontal_bar",
]);

export type ChartValidationResult =
  | { valid: true; config: ChartConfig }
  | { valid: false; reason: string };

export function validateChartConfig(config: ChartConfig | null | undefined): ChartValidationResult {
  if (!config) {
    return { valid: false, reason: "No chart configuration provided." };
  }

  if (!SUPPORTED_CHART_TYPES.has(config.chart_type)) {
    return { valid: false, reason: `Unsupported chart type "${String(config.chart_type)}".` };
  }

  if (!config.x_axis_key || !config.x_axis_key.trim()) {
    return { valid: false, reason: "Missing x_axis_key in chart configuration." };
  }

  if (!Array.isArray(config.series) || config.series.length === 0) {
    return { valid: false, reason: "Chart must define at least one data series." };
  }

  if (!Array.isArray(config.data) || config.data.length === 0) {
    return { valid: false, reason: "Chart dataset is empty." };
  }

  for (const row of config.data) {
    if (typeof row !== "object" || row === null || !(config.x_axis_key in row)) {
      return {
        valid: false,
        reason: `Chart row is missing x-axis key "${config.x_axis_key}".`,
      };
    }
  }

  for (const series of config.series) {
    const hasNumericPoint = config.data.some(
      (row) => typeof row[series.data_key] === "number" && Number.isFinite(row[series.data_key]),
    );
    if (!hasNumericPoint) {
      return {
        valid: false,
        reason: `Series "${series.data_key}" contains no valid numeric values.`,
      };
    }
  }

  return { valid: true, config };
}

export function isPieEligible(config: ChartConfig): boolean {
  if (config.series.length !== 1 || config.data.length < 2 || config.data.length > 8) {
    return false;
  }
  const key = config.series[0].data_key;
  return config.data.every((row) => {
    const val = row[key];
    return typeof val === "number" && Number.isFinite(val) && val >= 0;
  });
}
