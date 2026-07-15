"use client";

// ============================================================
// Proportion — percentage & Pareto (80/20) analysis
// ============================================================
// Groups by a category column, computes the aggregate for each
// group and its percentage of total, then calculates cumulative
// percentage. Produces a table + Pareto chart (bar + line).
// ============================================================
import { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

const AGG_FUNC_VALUES = ["sum", "count", "avg"] as const;

export default function Proportion() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();

  const [categoryCol, setCategoryCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [aggFunc, setAggFunc] = useState("sum");
  const [isRunning, setIsRunning] = useState(false);

  const categoryCols = useMemo(
    () =>
      columns.filter(
        (c) =>
          c.type === "text" ||
          c.type === "boolean" ||
          c.type === "date" ||
          (c.type === "numeric" && (c.distinctCount ?? Infinity) <= 30)
      ),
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
    if (!categoryCol) return;
    setIsRunning(true);

    try {
      // Determine the value expression
      let aggExpr: string;
      if (aggFunc === "count") {
        aggExpr = "count(*)";
      } else {
        const target = valueCol || numericCols[0]?.name;
        if (!target) {
          aggExpr = "count(*)";
        } else {
          aggExpr = `${aggFunc}("${target}"::DOUBLE)`;
        }
      }

      const sql = `
        WITH agg AS (
          SELECT
            "${categoryCol}" AS category,
            ${aggExpr} AS value
          FROM "${tableName}"
          GROUP BY category
        ),
        ranked AS (
          SELECT
            category,
            value,
            ROUND(value / NULLIF(SUM(value) OVER (), 0) * 100, 2) AS percentage,
            ROUND(SUM(value) OVER (ORDER BY value DESC) / NULLIF(SUM(value) OVER (), 0) * 100, 2) AS cumulative_pct
          FROM agg
        )
        SELECT * FROM ranked ORDER BY value DESC LIMIT 50
      `;

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      // Table card
      addCard("table", "proportion", t("tools.proportion.cardTitle", { col: categoryCol }), {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      // Pareto chart: bars for value/percentage + line for cumulative
      const categories = rowData.map((r) => String(r.category).slice(0, 20));
      const values = rowData.map((r) => Number(r.value ?? 0));
      const cumPcts = rowData.map((r) => Number(r.cumulative_pct ?? 0));

      // Find the 80/20 cutoff
      const p80Idx = cumPcts.findIndex((v) => v >= 80);

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.proportion.chartTitle", { col: categoryCol }),
        xAxis: { name: categoryCol, data: categories },
        yAxis: { name: aggFunc === "count" ? t("tools.proportion.aggFuncs.count") : aggFunc },
        series: [
          { name: aggFunc === "count" ? t("tools.proportion.aggFuncs.count") : aggFunc, type: "bar", data: values },
          { name: "Cumulative %", type: "line", data: cumPcts },
        ],
        insight: p80Idx >= 0
          ? t("tools.proportion.insightPareto")
          : t("tools.proportion.insightDistribution", { aggFunc, col: categoryCol }),
      };

      addCard("chart", "proportion", chartConfig.title, chartConfig);
    } catch (err) {
      console.error("Proportion error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.proportion.categoryCol")}
        </label>
        <select
          value={categoryCol}
          onChange={(e) => setCategoryCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectCategory")}</option>
          {categoryCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.type})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.proportion.aggregate")}
        </label>
        <div className="flex gap-2">
          {AGG_FUNC_VALUES.map((v) => (
            <button
              key={v}
              onClick={() => setAggFunc(v)}
              className={`flex-1 py-1.5 text-sm font-medium ${
                aggFunc === v
                  ? "bg-inverted text-inverted-foreground border-2 border-black"
                  : "bg-white text-foreground border-2 border-black"
              }`}
            >
              {t(`tools.proportion.aggFuncs.${v}`)}
            </button>
          ))}
        </div>
      </div>

      {aggFunc !== "count" && (
        <div>
          <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
            {t("tools.proportion.valueCol")}
          </label>
          <select
            value={valueCol}
            onChange={(e) => setValueCol(e.target.value)}
            className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
          >
            <option value="">{t("common.autoSelectNumeric")}</option>
            {numericCols.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
        </div>
      )}

      <button
        onClick={run}
        disabled={isRunning || !categoryCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.proportion.runBtn")}
      </button>
    </div>
  );
}
