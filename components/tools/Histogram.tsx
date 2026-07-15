"use client";

// ============================================================
// Histogram — frequency distribution for a numeric column
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function Histogram() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [col, setCol] = useState("");
  const [bins, setBins] = useState(10);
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

  async function run() {
    if (!col) return;
    setIsRunning(true);

    try {
      // Compute bin width from min/max
      const sql = `
        WITH stats AS (
          SELECT
            min("${col}"::DOUBLE) AS min_val,
            max("${col}"::DOUBLE) AS max_val
          FROM "${tableName}"
          WHERE "${col}" IS NOT NULL
        ),
        bin_params AS (
          SELECT
            min_val,
            (max_val - min_val) / ${bins} AS bin_width
          FROM stats
        ),
        binned AS (
          SELECT
            CASE
              WHEN "${col}"::DOUBLE = (SELECT max_val FROM stats) THEN ${bins - 1}
              ELSE floor(("${col}"::DOUBLE - (SELECT min_val FROM bin_params)) / NULLIF((SELECT bin_width FROM bin_params), 0))
            END AS bin_idx
          FROM "${tableName}"
          WHERE "${col}" IS NOT NULL
        )
        SELECT
          bin_idx,
          round((SELECT min_val FROM stats) + bin_idx * (SELECT bin_width FROM bin_params), 3) AS bin_start,
          round((SELECT min_val FROM stats) + (bin_idx + 1) * (SELECT bin_width FROM bin_params), 3) AS bin_end,
          count(*) AS frequency
        FROM binned
        WHERE bin_idx >= 0 AND bin_idx < ${bins}
        GROUP BY bin_idx
        ORDER BY bin_idx
      `;

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      // Build labels like "1.5 - 2.0"
      const labels = rowData.map(
        (r) => `${Number(r.bin_start).toFixed(1)}-${Number(r.bin_end).toFixed(1)}`
      );

      addCard("table", "histogram", t("tools.histogram.cardTitle", { col }), {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.histogram.chartTitle", { col, bins }),
        xAxis: { name: t("tools.histogram.xAxis", { col }), data: labels },
        yAxis: { name: t("tools.histogram.yAxis") },
        series: [
          {
            name: t("tools.histogram.yAxis"),
            type: "bar",
            data: rowData.map((r) => Number(r.frequency)),
          },
        ],
        insight: t("tools.histogram.insight", { col, n: rowData.length }),
      };

      addCard("chart", "histogram", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("Histogram error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.histogram.numericCol")}
        </label>
        <select
          value={col}
          onChange={(e) => setCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectColumn")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.type})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.histogram.numBins", { bins })}
        </label>
        <input
          type="range"
          min={5}
          max={50}
          value={bins}
          onChange={(e) => setBins(parseInt(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted">
          <span>5</span>
          <span>50</span>
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !col}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.histogram.runBtn")}
      </button>
    </div>
  );
}
