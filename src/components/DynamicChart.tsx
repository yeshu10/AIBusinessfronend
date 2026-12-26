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
import { CHART_PALETTE } from "./ui";

const CHART_TYPE_LABELS: Array<{ type: ChartType; label: string }> = [
  { type: "bar", label: "Bar" },
  { type: "line", label: "Line" },
  { type: "area", label: "Area" },
  { type: "horizontal_bar", label: "Horizontal" },
  { type: "pie", label: "Pie" },
];

const TOOLTIP_STYLE = {
  backgroundColor: "#FFFFFF",
  borderColor: "#E2E8F0",
  borderRadius: "8px",
  fontSize: "12px",
  color: "#0F172A",
  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
};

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
      <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
        {validation.reason}
      </div>
    );
  }

  const validated = validation.config;
  const activeType = overrideType ?? validated.chart_type;
  const pieAllowed = isPieEligible(validated);
  const seriesColor = (idx: number) => CHART_PALETTE[idx % CHART_PALETTE.length];

  return (
    <div className="space-y-3" data-testid="dynamic-chart" data-chart-type={activeType}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-[#0F172A]">{validated.title}</h4>
          <p className="text-[11px] text-[#64748B]">
            {validated.x_axis_label} vs. {validated.y_axis_label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowTypeSwitch && (
            <div className="flex flex-wrap gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              {CHART_TYPE_LABELS.filter((item) => item.type !== "pie" || pieAllowed).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setOverrideType(item.type)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                    activeType === item.type
                      ? "bg-[#2563EB] text-white shadow-2xs"
                      : "text-[#64748B] hover:text-[#0F172A]"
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
                className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                SVG
              </button>
              <button
                type="button"
                data-testid="export-chart-png"
                onClick={() => void exportChartAsPng(chartContainerRef.current, "chart-export.png")}
                className="rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-[11px] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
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
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey={validated.x_axis_key}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.x_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.y_axis_label,
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "#64748B" }} />
              {validated.series.map((ser, idx) => (
                <Line
                  key={ser.data_key}
                  type="monotone"
                  dataKey={ser.data_key}
                  name={ser.label}
                  stroke={seriesColor(idx)}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: seriesColor(idx) }}
                  activeDot={{ r: 5 }}
                />
              ))}
            </LineChart>
          ) : activeType === "area" ? (
            <AreaChart data={validated.data} margin={{ top: 10, right: 18, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey={validated.x_axis_key}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.x_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.y_axis_label,
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "#64748B" }} />
              {validated.series.map((ser, idx) => (
                <Area
                  key={ser.data_key}
                  type="monotone"
                  dataKey={ser.data_key}
                  name={ser.label}
                  stroke={seriesColor(idx)}
                  fill={seriesColor(idx)}
                  fillOpacity={0.14}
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
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.y_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <YAxis
                type="category"
                dataKey={validated.x_axis_key}
                width={110}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "#64748B" }} />
              {validated.series.map((ser, idx) => (
                <Bar
                  key={ser.data_key}
                  dataKey={ser.data_key}
                  name={ser.label}
                  fill={seriesColor(idx)}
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
                  <Cell key={idx} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "#64748B" }} />
            </PieChart>
          ) : (
            <BarChart data={validated.data} margin={{ top: 10, right: 18, left: 8, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey={validated.x_axis_key}
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.x_axis_label,
                  position: "insideBottom",
                  offset: -10,
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#64748B" }}
                axisLine={{ stroke: "#E2E8F0" }}
                tickLine={{ stroke: "#E2E8F0" }}
                label={{
                  value: validated.y_axis_label,
                  angle: -90,
                  position: "insideLeft",
                  fontSize: 11,
                  fill: "#64748B",
                }}
              />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "#64748B" }} />
              {validated.series.map((ser, idx) => (
                <Bar
                  key={ser.data_key}
                  dataKey={ser.data_key}
                  name={ser.label}
                  fill={seriesColor(idx)}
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
