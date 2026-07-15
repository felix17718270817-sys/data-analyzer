"use client";

// ============================================================
// PeriodCompare — YoY / MoM / fixed-base comparison
// ============================================================
// Uses DuckDB window functions to compare metrics across periods.
// Supports three modes:
//   yoy   — Year-over-Year: compare each year vs previous year
//   mom   — Month-over-Month: compare each month vs previous month
//   fixed — Fixed-base: compare every period vs a chosen baseline
// ============================================================
import { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

type CompareMode = "yoy" | "mom" | "fixed";

const MODE_VALUES: CompareMode[] = ["yoy", "mom", "fixed"];

const MODE_KEYS: Record<CompareMode, string> = {
  yoy: "tools.periodCompare.yoyLabel",
  mom: "tools.periodCompare.momLabel",
  fixed: "tools.periodCompare.fixedLabel",
};

export default function PeriodCompare() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();

  const [dateCol, setDateCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [mode, setMode] = useState<CompareMode>("yoy");
  const [isRunning, setIsRunning] = useState(false);

  const dateCols = useMemo(
    () => columns.filter((c) => c.type === "date" || c.type === "text"),
    [columns]
  );
  const numericCols = useMemo(
    () => columns.filter((c) => c.type === "numeric"),
    [columns]
  );

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  async function run() {
    if (!dateCol || !valueCol) return;
    setIsRunning(true);

    try {
      // Determine the period format string for DuckDB's strftime
      const format = mode === "mom" ? "%Y-%m" : "%Y";

      let sql: string;
      if (mode === "fixed") {
        // Fixed-base: compare each period to the FIRST period's value
        sql = `
          WITH period_agg AS (
            SELECT
              strftime("${dateCol}"::DATE, '${format}') AS period,
              SUM("${valueCol}"::DOUBLE) AS value
            FROM "${tableName}"
            WHERE "${dateCol}" IS NOT NULL
            GROUP BY period
          ),
          base AS (
            SELECT value AS base_value FROM period_agg ORDER BY period LIMIT 1
          )
          SELECT
            period,
            ROUND(value, 2) AS value,
            ROUND(value - (SELECT base_value FROM base), 2) AS change,
            ROUND((value - (SELECT base_value FROM base)) / NULLIF((SELECT base_value FROM base), 0) * 100, 2) AS change_pct
          FROM period_agg
          ORDER BY period
        `;
      } else {
        // YoY / MoM: compare to previous period via LAG window function
        sql = `
          WITH period_agg AS (
            SELECT
              strftime("${dateCol}"::DATE, '${format}') AS period,
              SUM("${valueCol}"::DOUBLE) AS value
            FROM "${tableName}"
            WHERE "${dateCol}" IS NOT NULL
            GROUP BY period
          )
          SELECT
            period,
            ROUND(value, 2) AS value,
            ROUND(value - LAG(value) OVER (ORDER BY period), 2) AS change,
            ROUND(
              (value - LAG(value) OVER (ORDER BY period)) / NULLIF(LAG(value) OVER (ORDER BY period), 0) * 100,
              2
            ) AS change_pct
          FROM period_agg
          ORDER BY period
        `;
      }

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      // Table card
      addCard("table", "period-compare", t("tools.periodCompare.cardTitle", { mode: mode.toUpperCase() }), {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      // Chart: combo bar (value) + line (change %)
      const periods = rowData.map((r) => String(r.period));
      const values = rowData.map((r) => Number(r.value ?? 0));
      const changes = rowData.map((r) => Number(r.change_pct ?? 0));

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.periodCompare.chartTitle", { mode: mode.toUpperCase(), valueCol, dateCol }),
        xAxis: { name: mode === "mom" ? t("tools.periodCompare.xAxisMonth") : t("tools.periodCompare.xAxisYear"), data: periods },
        yAxis: { name: valueCol },
        series: [
          { name: valueCol, type: "bar", data: values },
          { name: t("tools.periodCompare.seriesChange"), type: "line", data: changes },
        ],
        insight:
          mode === "fixed"
            ? t("tools.periodCompare.insightFixed")
            : t("tools.periodCompare.insightYoYMoM", { period: mode === "yoy" ? "year" : "month" }),
      };

      addCard("chart", "period-compare", chartConfig.title, chartConfig);
    } catch (err) {
      console.error("PeriodCompare error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.periodCompare.dateCol")}
        </label>
        <select
          value={dateCol}
          onChange={(e) => setDateCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectDateColumn")}</option>
          {dateCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.type})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.periodCompare.valueCol")}
        </label>
        <select
          value={valueCol}
          onChange={(e) => setValueCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectNumericColumn")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.type})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.periodCompare.compareMode")}
        </label>
        <div className="space-y-1">
          {MODE_VALUES.map((v) => (
            <button
              key={v}
              onClick={() => setMode(v)}
              className={`w-full text-left px-3 py-1.5 text-sm ${
                mode === v
                  ? "bg-accent text-accent-foreground border-2 border-black"
                  : "bg-white text-foreground border-2 border-black"
              }`}
            >
              {t(MODE_KEYS[v])}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !dateCol || !valueCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.periodCompare.runBtn")}
      </button>
    </div>
  );
}
