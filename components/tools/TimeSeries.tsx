"use client";

// ============================================================
// TimeSeries — time series decomposition + moving average
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

const WINDOWS = [2, 3, 5, 7] as const;

const AGG_FUNCTIONS = ["sum", "avg", "count"] as const;

export default function TimeSeries() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [dateCol, setDateCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [aggFunc, setAggFunc] = useState("sum");
  const [maWindow, setMaWindow] = useState(3);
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
      let aggExpr: string;
      if (aggFunc === "count") {
        aggExpr = "count(*)";
      } else {
        aggExpr = `${aggFunc}("${valueCol}"::DOUBLE)`;
      }

      const sql = `
        WITH daily AS (
          SELECT
            "${dateCol}"::DATE AS dt,
            ${aggExpr} AS value
          FROM "${tableName}"
          WHERE "${dateCol}" IS NOT NULL
          GROUP BY dt
        ),
        smoothed AS (
          SELECT
            dt,
            value,
            round(avg(value) OVER (ORDER BY dt ROWS BETWEEN ${maWindow - 1} PRECEDING AND CURRENT ROW), 2) AS ma_${maWindow}
          FROM daily
        )
        SELECT * FROM smoothed ORDER BY dt
      `;

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      addCard("table", "timeseries", t("tools.timeSeries.cardTitle", { valueCol, dateCol }), {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      const dates = rowData.map((r) => String(r.dt).slice(0, 10));
      const values = rowData.map((r) => Number(r.value ?? 0));
      const maVals = rowData.map((r) => Number(r[`ma_${maWindow}`] ?? 0));

      const aggFuncLabels: Record<string, string> = {
        sum: t("tools.timeSeries.aggFuncs.sum"),
        avg: t("tools.timeSeries.aggFuncs.avg"),
        count: t("tools.timeSeries.aggFuncs.count"),
      };

      const chartConfig: ChartConfig = {
        chartType: "line",
        title: t("tools.timeSeries.chartTitle", { valueCol, maWindow }),
        xAxis: {
          name: dateCol,
          data: dates,
        },
        yAxis: { name: aggFuncLabels[aggFunc] || aggFunc },
        series: [
          { name: valueCol, type: "line", data: values },
          { name: `MA(${maWindow})`, type: "line", data: maVals },
        ],
        insight: t("tools.timeSeries.insight", { aggFunc: aggFuncLabels[aggFunc] || aggFunc, valueCol, dateCol }),
      };

      addCard("chart", "timeseries", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("TimeSeries error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.timeSeries.dateCol")}</label>
        <select value={dateCol} onChange={(e) => setDateCol(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
          <option value="">{t("common.selectDateColumn")}</option>
          {dateCols.map((c) => (
            <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.timeSeries.valueCol")}</label>
        <select value={valueCol} onChange={(e) => setValueCol(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
          <option value="">{t("common.selectNumericColumn")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.timeSeries.aggregate")}</label>
        <div className="flex gap-2">
          {AGG_FUNCTIONS.map((f) => {
            const aggLabels: Record<string, string> = {
              sum: t("tools.timeSeries.aggFuncs.sum"),
              avg: t("tools.timeSeries.aggFuncs.avg"),
              count: t("tools.timeSeries.aggFuncs.count"),
            };
            return (
              <button
                key={f}
                onClick={() => setAggFunc(f)}
                className={`flex-1 py-1.5 text-sm font-medium ${
                  aggFunc === f
                    ? "bg-inverted text-inverted-foreground border-2 border-black"
                    : "bg-white text-foreground border-2 border-black"
                }`}
              >
                {aggLabels[f]}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.timeSeries.maWindow")}</label>
        <div className="flex gap-2">
          {WINDOWS.map((w) => {
            const maLabels: Record<number, string> = {
              2: t("tools.timeSeries.ma2"),
              3: t("tools.timeSeries.ma3"),
              5: t("tools.timeSeries.ma5"),
              7: t("tools.timeSeries.ma7"),
            };
            return (
              <button
                key={w}
                onClick={() => setMaWindow(w)}
                className={`flex-1 py-1.5 text-sm font-medium ${
                  maWindow === w
                    ? "bg-inverted text-inverted-foreground border-2 border-black"
                    : "bg-white text-foreground border-2 border-black"
                }`}
              >
                {maLabels[w]}
              </button>
            );
          })}
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !dateCol || !valueCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.timeSeries.runBtn")}
      </button>
    </div>
  );
}
