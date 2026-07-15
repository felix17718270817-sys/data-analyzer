"use client";

// ============================================================
// StatSummary — descriptive statistics for numeric columns
// ============================================================
import { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function StatSummary() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  const numericCols = useMemo(
    () => columns.filter((c) => c.type === "numeric"),
    [columns]
  );

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  if (numericCols.length === 0) {
    return <p className="text-sm text-muted">{t("tools.statSummary.noNumeric")}</p>;
  }

  function toggleCol(name: string) {
    setSelectedCols((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  }

  async function runAnalysis() {
    const cols = selectedCols.length > 0 ? selectedCols : numericCols.map((c) => c.name);
    if (cols.length === 0) return;

    setIsRunning(true);
    try {
      const statsParts = cols.map((col) => {
        const safe = `"${col}"`;
        return `
          SELECT
            '${col}' AS column_name,
            count(*)::INTEGER AS count,
            count(${safe})::INTEGER AS non_null,
            round(avg(${safe}::DOUBLE), 4) AS mean,
            round(median(${safe}::DOUBLE), 4) AS median,
            round(stddev(${safe}::DOUBLE), 4) AS stddev,
            round(variance(${safe}::DOUBLE), 4) AS variance,
            round(max(${safe}::DOUBLE) - min(${safe}::DOUBLE), 4) AS range_val,
            round(percentile_cont(0.25) WITHIN GROUP (ORDER BY ${safe}::DOUBLE), 4) AS q1,
            round(percentile_cont(0.75) WITHIN GROUP (ORDER BY ${safe}::DOUBLE), 4) AS q3,
            round(min(${safe}::DOUBLE), 4) AS min_val,
            round(max(${safe}::DOUBLE), 4) AS max_val
          FROM "${tableName}"
        `;
      });

      const sql = statsParts.join(" UNION ALL ");
      const rows = await query(sql);

      // Build table card
      addCard("table", "stat-summary", t("tools.statSummary.cardTitle"), { columns: Object.keys(rows[0] || {}), rows });

      // Build chart card: box-plot style (using bar for simplicity)
      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.statSummary.chartTitle"),
        xAxis: { name: "Column", data: rows.map((r: Record<string, unknown>) => String(r.column_name)) },
        yAxis: { name: "Mean" },
        series: [
          {
            name: "Mean",
            type: "bar",
            data: rows.map((r: Record<string, unknown>) => Number(r.mean)),
          },
        ],
        insight: t("tools.statSummary.insight", { n: rows.length, count: String(rows[0]?.count ?? "?") }),
      };

      addCard("chart", "stat-summary", t("tools.statSummary.chartTitle"), chartConfig);
    } catch (err) {
      console.error("StatSummary error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">{t("tools.statSummary.selectHint")}</p>
      <div className="max-h-32 overflow-y-auto space-y-1">
        {numericCols.map((col) => (
          <label key={col.name} className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={selectedCols.includes(col.name)}
              onChange={() => toggleCol(col.name)}
              className="border-2 border-black"
            />
            <span className="text-foreground">{col.name}</span>
          </label>
        ))}
      </div>
      <button
        onClick={runAnalysis}
        disabled={isRunning || numericCols.length === 0}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.statSummary.runBtn")}
      </button>
    </div>
  );
}
