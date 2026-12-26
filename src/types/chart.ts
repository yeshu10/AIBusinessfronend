export type ChartType = "bar" | "line" | "pie" | "area" | "horizontal_bar";
export type TrendDirection = "upward" | "downward" | "mixed" | "flat" | "n/a";

export interface ChartSeriesConfig {
  data_key: string;
  label: string;
  color: string;
}

export interface ChartPointStat {
  label: string;
  value: number;
}

export interface ChartChangeHighlight {
  from_label: string;
  to_label: string;
  delta: number;
  pct_change?: number | null;
  direction: "increase" | "decrease" | "flat";
}

export interface ChartInsights {
  primary_metric: string;
  primary_metric_label: string;
  highest: ChartPointStat;
  lowest: ChartPointStat;
  total: number;
  average: number;
  first_to_last_change_pct?: number | null;
  trend_direction: TrendDirection;
  significant_changes: ChartChangeHighlight[];
  summary: string;
}

export interface ChartConfig {
  chart_type: ChartType;
  title: string;
  x_axis_key: string;
  x_axis_label: string;
  y_axis_label: string;
  series: ChartSeriesConfig[];
  data: Array<Record<string, unknown>>;
  insights?: ChartInsights;
}
