import { useRef, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartConfig, ChartType } from "../types";
import { exportChartAsPng, exportChartAsSvg, isPieEligible, validateChartConfig } from "../utils";

const PIE_COLORS = ["#4f46e5", "#10b981", "#0ea5e9", "#f59e0b", "#8b5cf6", "#ec4899", "#64748b"];

const CHART_TYPE_LABELS: Array<{ type: ChartType; label: string }> = [
  { type: "bar", label: "Bar" },
  { type: "line", label: "Line" },
  { type: "area", label: "Area" },
  { type: "horizontal_bar", label: "Horizontal" },
  { type: "pie", label: "Pie" },
];

interface DynamicChartProps {
  config: ChartConfig | null | undefined;
  allowTypeSwitch?: boolean;
  exportable?: boolean;
}

export function DynamicChart({
  config,
  allowTypeSwitch = true,
  exportable = true,
}: DynamicChartProps) {
  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const validation = validateChartConfig(config);
  const [overrideType, setOverrideType] = useState<ChartType | null>(null);

  if (!validation.valid) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
        {validation.reason}
      </div>
    );
  }

  const validated = validation.config;
  const activeType = overrideType ?? validated.chart_type;
  const pieAllowed = isPieEligible(validated);

  return (
    <div className="space-y-3" data-testid="dynamic-chart" data-chart-type={activeType}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-slate-900">{validated.title}</h4>
          <p className="text-[11px] text-slate-500">
            {validated.x_axis_label} vs. {validated.y_axis_label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowTypeSwitch && (
            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {CHART_TYPE_LABELS.filter((item) => item.type !== "pie" || pieAllowed).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setOverrideType(item.type)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    activeType === item.type
                      ? "bg-white text-indigo-700 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          {exportable && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="export-chart-svg"
                onClick={() => exportChartAsSvg(chartContainerRef.current, "chart-export.svg")}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                SVG
              </button>
              <button
                type="button"
                data-testid="export-chart-png"
                onClick={() => void exportChartAsPng(chartContainerRef.current, "chart-export.png")}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                PNG
              </button>
            </div>
          )}
        </div>
      </div>

      <div ref={chartContainerRef} className="h-[280px] w-full min-w-0">
        <ResponsiveContainer width="100%" height={280}>
          {activeType === "line" ? (
            <LineChart data={validated.data} margin={{ top: 10, right: 18, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey={validated.x_axis_key}
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.x_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.y_axis_label,
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              {validated.series.map((ser) => (
                <Line
                  key={ser.data_key}
                  type="monotone"
                  dataKey={ser.data_key}
                  name={ser.label}
                  stroke={ser.color}
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          ) : activeType === "area" ? (
            <AreaChart data={validated.data} margin={{ top: 10, right: 18, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey={validated.x_axis_key}
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.x_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.y_axis_label,
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              {validated.series.map((ser) => (
                <Area
                  key={ser.data_key}
                  type="monotone"
                  dataKey={ser.data_key}
                  name={ser.label}
                  stroke={ser.color}
                  fill={ser.color}
                  fillOpacity={0.18}
                  strokeWidth={2.2}
                />
              ))}
            </AreaChart>
          ) : activeType === "horizontal_bar" ? (
            <BarChart
              data={validated.data}
              layout="vertical"
              margin={{ top: 10, right: 18, left: 24, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.y_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <YAxis
                type="category"
                dataKey={validated.x_axis_key}
                width={110}
                tick={{ fontSize: 11, fill: "#475569" }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              {validated.series.map((ser) => (
                <Bar
                  key={ser.data_key}
                  dataKey={ser.data_key}
                  name={ser.label}
                  fill={ser.color}
                  radius={[0, 4, 4, 0]}
                />
              ))}
            </BarChart>
          ) : activeType === "pie" && pieAllowed ? (
            <PieChart>
              <Pie
                data={validated.data}
                dataKey={validated.series[0].data_key}
                nameKey={validated.x_axis_key}
                cx="50%"
                cy="50%"
                outerRadius={95}
                label={({ name, percent }) =>
                  `${String(name ?? "")} (${Math.round((percent ?? 0) * 100)}%)`
                }
              >
                {validated.data.map((_, idx) => (
                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
            </PieChart>
          ) : (
            <BarChart data={validated.data} margin={{ top: 10, right: 18, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey={validated.x_axis_key}
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.x_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#475569" }}
                label={{
                  value: validated.y_axis_label,
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "#64748b",
                }}
              />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              {validated.series.map((ser) => (
                <Bar
                  key={ser.data_key}
                  dataKey={ser.data_key}
                  name={ser.label}
                  fill={ser.color}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
