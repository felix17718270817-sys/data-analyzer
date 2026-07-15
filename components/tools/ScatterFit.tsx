"use client";

// ============================================================
// ScatterFit — scatter plot + linear regression + R²
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function ScatterFit() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [xCol, setXCol] = useState("");
  const [yCol, setYCol] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const numericCols = useMemo(
    () => columns.filter((c) => c.type === "numeric"),
    [columns]
  );

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  if (numericCols.length < 2) {
    return <p className="text-sm text-muted">{t("tools.correlation.needTwoNumeric", { n: numericCols.length })}</p>;
  }

  async function run() {
    if (!xCol || !yCol) return;
    setIsRunning(true);

    try {
      // Get regression stats and scatter data
      const sql = `
        SELECT
          round(regr_slope("${yCol}"::DOUBLE, "${xCol}"::DOUBLE), 6) AS slope,
          round(regr_intercept("${yCol}"::DOUBLE, "${xCol}"::DOUBLE), 6) AS intercept,
          round(corr("${yCol}"::DOUBLE, "${xCol}"::DOUBLE), 6) AS r_value,
          round(power(corr("${yCol}"::DOUBLE, "${xCol}"::DOUBLE), 2), 6) AS r_squared,
          count(*)::INTEGER AS n
        FROM "${tableName}"
        WHERE "${xCol}" IS NOT NULL AND "${yCol}" IS NOT NULL
      `;

      const statsRows = await query(sql);
      const stats = statsRows[0] as Record<string, unknown>;
      const slope = Number(stats.slope);
      const intercept = Number(stats.intercept);
      const r = Number(stats.r_value);
      const r2 = Number(stats.r_squared);
      const n = Number(stats.n) ?? 0;

      // Get the scatter points (limit to 500 for performance)
      const dataSql = `
        SELECT "${xCol}"::DOUBLE AS x, "${yCol}"::DOUBLE AS y
        FROM "${tableName}"
        WHERE "${xCol}" IS NOT NULL AND "${yCol}" IS NOT NULL
        LIMIT 500
      `;
      const dataRows = await query(dataSql);
      const points: Record<string, unknown>[] = dataRows;
      const scatterData = points.map((p) => [Number(p.x), Number(p.y)] as [number, number]);

      // Build regression line (2 points: min x, max x)
      const xs = points.map((p) => Number(p.x));
      const xMin = Math.min(...xs);
      const xMax = Math.max(...xs);
      const lineData: [number, number][] = [
        [xMin, intercept + slope * xMin],
        [xMax, intercept + slope * xMax],
      ];

      // Table: regression summary
      addCard("table", "scatter-fit", t("tools.scatterFit.cardTitle", { yCol, xCol }), {
        columns: [t("tools.scatterFit.colMetric"), t("tools.scatterFit.colValue")],
        rows: [
          { Metric: t("tools.scatterFit.metricSlope"), Value: slope },
          { Metric: t("tools.scatterFit.metricIntercept"), Value: intercept },
          { Metric: t("tools.scatterFit.metricR"), Value: r },
          { Metric: t("tools.scatterFit.metricRSquared"), Value: r2 },
          { Metric: t("tools.scatterFit.metricSampleSize"), Value: n },
          { Metric: t("tools.scatterFit.metricEquation"), Value: `${yCol} = ${intercept.toFixed(4)} + ${slope.toFixed(4)} × ${xCol}` },
        ],
      });

      // Chart: scatter + regression line
      const chartConfig: ChartConfig = {
        chartType: "scatter",
        title: t("tools.scatterFit.chartTitle", { yCol, xCol, r2: r2.toFixed(4) }),
        xAxis: { name: xCol, data: [] },
        yAxis: { name: yCol, data: [] },
        series: [
          { name: "Data", type: "scatter", data: scatterData },
          { name: "Fit", type: "line", data: lineData },
        ],
        insight: interpolate(r2, t),
      };

      addCard("chart", "scatter-fit", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("ScatterFit error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.scatterFit.xAxis")}</label>
        <select value={xCol} onChange={(e) => setXCol(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
          <option value="">{t("common.selectColumn")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>{c.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.scatterFit.yAxis")}</label>
        <select value={yCol} onChange={(e) => setYCol(e.target.value)} className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5">
          <option value="">{t("common.selectColumn")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>{c.name}</option>
          ))}
        </select>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !xCol || !yCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.scatterFit.runBtn")}
      </button>
    </div>
  );
}

function interpolate(r2: number, t: (key: string, params?: Record<string, string | number>) => string): string {
  const pct = (r2 * 100).toFixed(0);
  if (r2 >= 0.8) return t("tools.scatterFit.insightStrong");
  if (r2 >= 0.5) return t("tools.scatterFit.insightModerate", { pct });
  if (r2 >= 0.2) return t("tools.scatterFit.insightWeak", { pct });
  return t("tools.scatterFit.insightVeryWeak");
}
