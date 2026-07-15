"use client";

// ============================================================
// GroupAggregate — GROUP BY with aggregation functions
// ============================================================
import { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

const AGG_FUNC_VALUES = ["count", "sum", "avg", "min", "max", "count_distinct"] as const;

export default function GroupAggregate() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [groupCol, setGroupCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [aggFunc, setAggFunc] = useState("count");
  const [isRunning, setIsRunning] = useState(false);

  const categoryCols = useMemo(
    () => columns.filter((c) => c.type === "text" || c.type === "boolean" || (c.type === "numeric" && (c.distinctCount ?? 0) <= 20)),
    [columns]
  );

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  async function run() {
    if (!groupCol) return;
    setIsRunning(true);

    try {
      let aggExpr: string;
      if (aggFunc === "count_distinct") {
        aggExpr = `count(DISTINCT "${valueCol || groupCol}")`;
      } else if (aggFunc === "count") {
        aggExpr = "count(*)";
      } else {
        const target = valueCol || columns.find((c) => c.type === "numeric")?.name;
        if (!target) {
          aggExpr = "count(*)";
        } else {
          aggExpr = `${aggFunc}("${target}"::DOUBLE)`;
        }
      }

      const sql = `SELECT "${groupCol}", ${aggExpr} AS ${aggFunc} FROM "${tableName}" GROUP BY "${groupCol}" ORDER BY ${aggFunc} DESC LIMIT 50`;
      const rows = await query(sql);

      const rowData: Record<string, unknown>[] = rows as Record<string, unknown>[];

      addCard("table", "group-aggregate", t("tools.groupAggregate.cardTitle", { col: groupCol, aggFunc }), {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      const xData = rowData.map((r) => String(r[groupCol]));
      const yData = rowData.map((r) => Number(r[aggFunc] ?? 0));

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.groupAggregate.chartTitle", { col: groupCol, aggFunc }),
        xAxis: { name: groupCol, data: xData },
        yAxis: { name: aggFunc },
        series: [{ name: aggFunc, type: "bar", data: yData }],
      };

      addCard("chart", "group-aggregate", chartConfig.title, chartConfig);
    } catch (err) {
      console.error("GroupAggregate error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.groupAggregate.groupBy")}</label>
        <select value={groupCol} onChange={(e) => setGroupCol(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
          <option value="">{t("common.selectPlaceholder")}</option>
          {categoryCols.map((c) => (
            <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.groupAggregate.aggFunc")}</label>
        <select value={aggFunc} onChange={(e) => setAggFunc(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
          {AGG_FUNC_VALUES.map((v) => (
            <option key={v} value={v}>{t(`tools.groupAggregate.aggFuncs.${v}`)}</option>
          ))}
        </select>
      </div>

      {aggFunc !== "count" && aggFunc !== "count_distinct" && (
        <div>
          <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.groupAggregate.valueCol")}</label>
          <select value={valueCol} onChange={(e) => setValueCol(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
            <option value="">{t("common.autoSelectNumeric")}</option>
            {columns.map((c) => (
              <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
            ))}
          </select>
        </div>
      )}

      <button
        onClick={run}
        disabled={isRunning || !groupCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.groupAggregate.runBtn")}
      </button>
    </div>
  );
}
