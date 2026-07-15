"use client";

// ============================================================
// BoxPlot — 5-number summary + IQR fences for numeric columns
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function BoxPlot() {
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

  async function run() {
    const cols = selectedCols.length > 0 ? selectedCols : numericCols.map((c) => c.name);
    if (cols.length === 0) return;
    setIsRunning(true);

    try {
      const parts = cols.map((col) => {
        const safe = `"${col}"`;
        return `
          SELECT
            '${col}' AS column_name,
            round(min(${safe}::DOUBLE), 4) AS min_val,
            round(percentile_cont(0.25) WITHIN GROUP (ORDER BY ${safe}::DOUBLE), 4) AS q1,
            round(percentile_cont(0.50) WITHIN GROUP (ORDER BY ${safe}::DOUBLE), 4) AS median,
            round(percentile_cont(0.75) WITHIN GROUP (ORDER BY ${safe}::DOUBLE), 4) AS q3,
            round(max(${safe}::DOUBLE), 4) AS max_val,
            round(avg(${safe}::DOUBLE), 4) AS mean,
            round(stddev(${safe}::DOUBLE), 4) AS stddev,
            count(*)::INTEGER AS count
          FROM "${tableName}"
          WHERE ${safe} IS NOT NULL
        `;
      });

      const sql = parts.join(" UNION ALL ");
      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      // Enrich with IQR and fences
      const enriched: Record<string, unknown>[] = rowData.map((r) => {
        const q1 = Number(r.q1);
        const q3 = Number(r.q3);
        const iqr = q3 - q1;
        return {
          ...r,
          iqr: round(iqr),
          lower_fence: round(q1 - 1.5 * iqr),
          upper_fence: round(q3 + 1.5 * iqr),
        };
      });

      addCard("table", "boxplot", t("tools.boxplot.cardTitle"), {
        columns: Object.keys(enriched[0] || {}),
        rows: enriched,
      });

      // Chart: use bar to show min/median/max with error-bar style
      // Use a grouped bar approach: min, q1, median, q3, max
      const colNames = enriched.map((r) => String(r.column_name));

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.boxplot.chartTitle"),
        xAxis: { name: t("tools.boxplot.xAxis"), data: colNames },
        yAxis: { name: t("tools.boxplot.yAxis") },
        series: [
          { name: t("tools.boxplot.seriesMin"), type: "bar", data: enriched.map((r) => Number(r.min_val)) },
          { name: t("tools.boxplot.seriesQ1"), type: "bar", data: enriched.map((r) => Number(r.q1)) },
          { name: t("tools.boxplot.seriesMedian"), type: "bar", data: enriched.map((r) => Number(r.median)) },
          { name: t("tools.boxplot.seriesQ3"), type: "bar", data: enriched.map((r) => Number(r.q3)) },
          { name: t("tools.boxplot.seriesMax"), type: "bar", data: enriched.map((r) => Number(r.max_val)) },
        ],
        insight: t("tools.boxplot.insight"),
      };

      addCard("chart", "boxplot", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("BoxPlot error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        {t("tools.boxplot.selectCols", { n: numericCols.length })}
      </p>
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
        onClick={run}
        disabled={isRunning}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.boxplot.runBtn")}
      </button>
    </div>
  );
}

function round(v: number): number {
  return Math.round(v * 10000) / 10000;
}
