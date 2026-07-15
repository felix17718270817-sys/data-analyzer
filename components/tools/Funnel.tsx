"use client";

// ============================================================
// Funnel — conversion funnel analysis with drop-off rates
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function Funnel() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [stageCol, setStageCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [sortBy, setSortBy] = useState<"count-desc" | "count-asc" | "natural">("count-desc");
  const [isRunning, setIsRunning] = useState(false);

  const textCols = useMemo(() => columns.filter((c) => c.type === "text"), [columns]);
  const numericCols = useMemo(() => columns.filter((c) => c.type === "numeric"), [columns]);

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  if (textCols.length === 0) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  async function run() {
    if (!stageCol) return;
    setIsRunning(true);

    try {
      // Count by stage, optionally summing a value column
      let sql: string;
      if (valueCol) {
        sql = `
          SELECT
            "${stageCol}" AS stage,
            count(*)::INTEGER AS count,
            round(sum("${valueCol}"::DOUBLE), 2) AS total_value
          FROM "${tableName}"
          WHERE "${stageCol}" IS NOT NULL
          GROUP BY "${stageCol}"
          ORDER BY
            CASE WHEN '${sortBy}' = 'count-desc' THEN count(*) END DESC,
            CASE WHEN '${sortBy}' = 'count-asc' THEN count(*) END ASC,
            "${stageCol}" ASC
        `;
      } else {
        sql = `
          SELECT
            "${stageCol}" AS stage,
            count(*)::INTEGER AS count
          FROM "${tableName}"
          WHERE "${stageCol}" IS NOT NULL
          GROUP BY "${stageCol}"
          ORDER BY
            CASE WHEN '${sortBy}' = 'count-desc' THEN count(*) END DESC,
            CASE WHEN '${sortBy}' = 'count-asc' THEN count(*) END ASC,
            "${stageCol}" ASC
        `;
      }

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      if (rowData.length < 2) {
        addCard("text", "funnel", t("tools.funnel.textCardTitle"), {
          columns: [],
          rows: [],
          message: t("tools.funnel.onlyNStages", { n: rowData.length }),
        });
        return;
      }

      // Compute conversion / drop-off rates
      const firstCount = Number(rowData[0].count);
      const enriched: Record<string, unknown>[] = rowData.map((r, i) => {
        const count = Number(r.count);
        const prevCount = i > 0 ? Number(rowData[i - 1].count) : count;
        return {
          ...r,
          overall_rate: round((count / firstCount) * 100),
          step_rate: round((count / prevCount) * 100),
          drop_off_pct: round(((prevCount - count) / prevCount) * 100),
        };
      });

      addCard("table", "funnel", t("tools.funnel.cardTitle", { col: stageCol }), {
        columns: Object.keys(enriched[0] || {}),
        rows: enriched,
      });

      // Chart: funnel bar (descending bar chart)
      const stageLabels = enriched.map((r) => String(r.stage));
      const counts = enriched.map((r) => Number(r.count));
      const overallRates = enriched.map((r) => Number(r.overall_rate));

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.funnel.chartTitle", { col: stageCol }),
        xAxis: { name: t("tools.funnel.xAxis"), data: stageLabels },
        yAxis: { name: t("tools.funnel.yAxis") },
        series: [
          { name: t("tools.funnel.seriesCount"), type: "bar", data: counts },
          { name: t("tools.funnel.seriesOverallPct"), type: "line", data: overallRates },
        ],
        insight: t("tools.funnel.insight", {
          firstStage: stageLabels[0],
          firstCount: counts[0],
          lastStage: stageLabels[stageLabels.length - 1],
          lastCount: counts[counts.length - 1],
          overallRate: overallRates[overallRates.length - 1],
        }),
      };

      addCard("chart", "funnel", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("Funnel error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.funnel.stageCol")}
        </label>
        <select
          value={stageCol}
          onChange={(e) => setStageCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectColumn")}</option>
          {textCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted mt-1">
          {t("tools.funnel.stageHint")}
        </p>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.funnel.valueCol")}
        </label>
        <select
          value={valueCol}
          onChange={(e) => setValueCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.countOnly")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.funnel.sortStages")}
        </label>
        <div className="flex gap-2">
          {([
            ["count-desc", t("tools.funnel.sortMost")],
            ["count-asc", t("tools.funnel.sortLeast")],
            ["natural", t("tools.funnel.sortAZ")],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setSortBy(val)}
              className={`flex-1 py-1.5 text-sm font-medium ${
                sortBy === val
                  ? "bg-inverted text-inverted-foreground border-2 border-black"
                  : "bg-white text-foreground border-2 border-black"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !stageCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.funnel.runBtn")}
      </button>
    </div>
  );
}

function round(v: number): number {
  return Math.round(v * 100) / 100;
}
