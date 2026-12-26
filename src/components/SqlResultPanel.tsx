import { useState } from "react";
import type { SqlDetails } from "../types";
import { downloadTextBlob, exportRowsToCsv } from "../utils";
import { DynamicChart } from "./DynamicChart";

interface SqlResultPanelProps {
  details: SqlDetails;
  latencyMs?: number | null;
  cacheHit?: boolean;
}

export function SqlResultPanel({ details, latencyMs, cacheHit }: SqlResultPanelProps) {
  const [viewMode, setViewMode] = useState<"chart" | "table">(
    details.chart ? "chart" : "table",
  );

  const insights = details.chart?.insights;

  return (
    <div className="space-y-3">
      {/* Toolbar: Chart / Table toggle + Exports */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
          {details.chart && (
            <button
              type="button"
              onClick={() => setViewMode("chart")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "chart"
                  ? "bg-[#2563EB] text-white"
                  : "text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              Chart View
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              viewMode === "table"
                ? "bg-[#2563EB] text-white"
                : "text-[#64748B] hover:text-[#0F172A]"
            }`}
          >
            Table View ({details.row_count})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {typeof latencyMs === "number" && (
            <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
              {latencyMs} ms
            </span>
          )}
          {cacheHit && (
            <span className="rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-[11px] font-medium text-[#16A34A] ring-1 ring-[#BBF7D0]">
              Cached
            </span>
          )}
          {details.rows.length > 0 && details.columns.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => exportRowsToCsv("query-results.csv", details.columns, details.rows)}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  const md = [
                    `# ${details.chart?.title ?? "Query Analysis Report"}`,
                    "",
                    `**Datasets:** ${details.datasets_used.join(", ")}`,
                    `**Rows Returned:** ${details.row_count}`,
                    insights ? `**Verified Finding:** ${insights.summary}` : "",
                    "",
                    "```sql",
                    details.sql_query,
                    "```",
                  ]
                    .filter(Boolean)
                    .join("\n");
                  downloadTextBlob("query-analysis-report.md", md, "text/markdown;charset=utf-8");
                }}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#0F172A] shadow-2xs transition hover:bg-[#F8FAFC]"
              >
                Export Summary
              </button>
            </>
          )}
        </div>
      </div>

      {/* Chart + Verified Statistical Insights */}
      {viewMode === "chart" && details.chart && (
        <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
          <DynamicChart config={details.chart} />

          {insights && (
            <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
              <div className="grid gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    Highest
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#16A34A] tabular-nums">
                    {insights.highest.value.toLocaleString()} ({insights.highest.label})
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    Lowest
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#DC2626] tabular-nums">
                    {insights.lowest.value.toLocaleString()} ({insights.lowest.label})
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    Average
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                    {insights.average.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    Period Change
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                    {insights.first_to_last_change_pct !== null &&
                    insights.first_to_last_change_pct !== undefined
                      ? `${insights.first_to_last_change_pct > 0 ? "+" : ""}${insights.first_to_last_change_pct}% (${insights.trend_direction})`
                      : insights.trend_direction !== "n/a"
                        ? insights.trend_direction
                        : "—"}
                  </div>
                </div>
              </div>

              {insights.significant_changes.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {insights.significant_changes.map((chg, idx) => (
                    <span
                      key={idx}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${
                        chg.direction === "increase"
                          ? "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]"
                          : "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]"
                      }`}
                    >
                      {chg.from_label} &rarr; {chg.to_label}: {chg.delta > 0 ? "+" : ""}
                      {chg.delta.toLocaleString()}
                      {chg.pct_change !== null && chg.pct_change !== undefined
                        ? ` (${chg.pct_change > 0 ? "+" : ""}${chg.pct_change}%)`
                        : ""}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-xs text-[#64748B]">{insights.summary}</p>
            </div>
          )}
        </div>
      )}

      {/* Tabular Representation */}
      {viewMode === "table" && (
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
          {details.rows.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              Query executed successfully and returned 0 rows.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B]">
                  <tr>
                    {details.columns.map((col) => (
                      <th key={col} className="px-3.5 py-2.5 font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {details.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#F8FAFC]">
                      {details.columns.map((col) => (
                        <td key={col} className="px-3.5 py-2 text-[#0F172A] tabular-nums">
                          {row[col] === null || row[col] === undefined ? "—" : String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SQL Query & Calculation Audit */}
      <details className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <summary className="cursor-pointer text-xs font-semibold text-[#0F172A]">
          SQL Query &amp; Calculation Details ({details.row_count} row(s))
        </summary>
        <p className="mt-2 text-xs text-[#64748B]">{details.explanation}</p>
        <p className="mt-1 text-[11px] text-[#64748B]">{details.calculation_notes}</p>
        <pre className="mt-2.5 overflow-x-auto rounded-lg bg-[#172554] p-3 text-xs text-white">
          <code>{details.sql_query}</code>
        </pre>
      </details>
    </div>
  );
}
