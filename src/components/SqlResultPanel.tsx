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
      {/* Toolbar: Chart / Table toggle + CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
          {details.chart && (
            <button
              type="button"
              onClick={() => setViewMode("chart")}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                viewMode === "chart"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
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
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Table View ({details.row_count})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {typeof latencyMs === "number" && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              {latencyMs} ms
            </span>
          )}
          {cacheHit && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
              Cached
            </span>
          )}
          {details.rows.length > 0 && details.columns.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => exportRowsToCsv("query-results.csv", details.columns, details.rows)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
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
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
              >
                Export Summary
              </button>
            </>
          )}
        </div>
      </div>

      {/* Chart + Verified Statistical Insights */}
      {viewMode === "chart" && details.chart && (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <DynamicChart config={details.chart} />

          {insights && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="grid gap-2.5 sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Highest
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
                    {insights.highest.value.toLocaleString()} ({insights.highest.label})
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Lowest
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-rose-700 tabular-nums">
                    {insights.lowest.value.toLocaleString()} ({insights.lowest.label})
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Average
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-800 tabular-nums">
                    {insights.average.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                    Period Change
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-800 tabular-nums">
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
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-rose-50 text-rose-700 ring-rose-200"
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

              <p className="text-xs text-slate-600">{insights.summary}</p>
            </div>
          )}
        </div>
      )}

      {/* Tabular Representation */}
      {viewMode === "table" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {details.rows.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Query executed successfully and returned 0 rows.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    {details.columns.map((col) => (
                      <th key={col} className="px-3.5 py-2.5 font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {details.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/70">
                      {details.columns.map((col) => (
                        <td key={col} className="px-3.5 py-2 text-slate-700 tabular-nums">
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
      <details className="rounded-xl border border-slate-200 bg-white p-4">
        <summary className="cursor-pointer text-xs font-semibold text-slate-700">
          SQL Query &amp; Calculation Details ({details.row_count} row(s))
        </summary>
        <p className="mt-2 text-xs text-slate-600">{details.explanation}</p>
        <p className="mt-1 text-[11px] text-slate-500">{details.calculation_notes}</p>
        <pre className="mt-2.5 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
          <code>{details.sql_query}</code>
        </pre>
      </details>
    </div>
  );
}
