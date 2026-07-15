"use client";

// ============================================================
// AnomalyDetection — IQR-based and Z-Score-based outlier detection
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

type Method = "iqr" | "zscore";

export default function AnomalyDetection() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [col, setCol] = useState("");
  const [method, setMethod] = useState<Method>("iqr");
  const [threshold, setThreshold] = useState(3); // z-score threshold, hidden for IQR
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
      let sql: string;

      if (method === "iqr") {
        sql = `
          WITH stats AS (
            SELECT
              percentile_cont(0.25) WITHIN GROUP (ORDER BY "${col}"::DOUBLE) AS q1,
              percentile_cont(0.75) WITHIN GROUP (ORDER BY "${col}"::DOUBLE) AS q3
            FROM "${tableName}"
            WHERE "${col}" IS NOT NULL
          ),
          fences AS (
            SELECT
              q1,
              q3,
              q3 - q1 AS iqr,
              q1 - 1.5 * (q3 - q1) AS lower,
              q3 + 1.5 * (q3 - q1) AS upper
            FROM stats
          )
          SELECT
            "${col}" AS value,
            row_number() OVER () AS row_idx,
            CASE
              WHEN "${col}"::DOUBLE < (SELECT lower FROM fences) THEN 'Low outlier'
              WHEN "${col}"::DOUBLE > (SELECT upper FROM fences) THEN 'High outlier'
            END AS anomaly_type,
            round("${col}"::DOUBLE - (SELECT q3 FROM fences), 4) AS distance_from_q3
          FROM "${tableName}", fences
          WHERE "${col}" IS NOT NULL
            AND ("${col}"::DOUBLE < (SELECT lower FROM fences)
              OR "${col}"::DOUBLE > (SELECT upper FROM fences))
          ORDER BY "${col}"::DOUBLE DESC
        `;
      } else {
        // Z-Score
        sql = `
          WITH stats AS (
            SELECT
              avg("${col}"::DOUBLE) AS mean,
              stddev("${col}"::DOUBLE) AS std
            FROM "${tableName}"
            WHERE "${col}" IS NOT NULL
          )
          SELECT
            "${col}" AS value,
            row_number() OVER () AS row_idx,
            CASE
              WHEN ("${col}"::DOUBLE - (SELECT mean FROM stats)) / NULLIF((SELECT std FROM stats), 0) > ${threshold} THEN 'High outlier'
              WHEN ("${col}"::DOUBLE - (SELECT mean FROM stats)) / NULLIF((SELECT std FROM stats), 0) < -${threshold} THEN 'Low outlier'
            END AS anomaly_type,
            round(("${col}"::DOUBLE - (SELECT mean FROM stats)) / NULLIF((SELECT std FROM stats), 0), 4) AS z_score
          FROM "${tableName}"
          WHERE "${col}" IS NOT NULL
            AND ABS(("${col}"::DOUBLE - (SELECT mean FROM stats)) / NULLIF((SELECT std FROM stats), 0)) > ${threshold}
          ORDER BY "${col}"::DOUBLE DESC
        `;
      }

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      if (rowData.length === 0) {
        addCard("text", "anomaly-detection", t("tools.anomaly.noAnomalies", { col }), {
          columns: [],
          rows: [],
        });
        return;
      }

      const label = method === "iqr"
        ? t("tools.anomaly.iqrLabel")
        : `${t("tools.anomaly.zscoreLabel")} (|z| > ${threshold})`;

      addCard("table", "anomaly-detection", t("tools.anomaly.anomaliesFound", { col, label }), {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      // Chart: show anomaly values vs index
      const chartConfig: ChartConfig = {
        chartType: "scatter",
        title: t("tools.anomaly.anomaliesFound", { col, label }),
        xAxis: {
          name: t("tools.anomaly.xAxis"),
          data: rowData.map((r) => String(r.row_idx ?? "")),
        },
        yAxis: { name: col },
        series: [
          {
            name: t("tools.anomaly.seriesName", { col }),
            type: "scatter",
            data: rowData.map((r) => [Number(r.row_idx ?? 0), Number(r.value ?? 0)] as [number, number]),
          },
        ],
        insight: `${t("tools.anomaly.insightFound", { n: rowData.length, col, label })} ${method === "iqr" ? t("tools.anomaly.insightIqrTail") : t("tools.anomaly.insightZscoreTail", { threshold })}`,
      };

      addCard("chart", "anomaly-detection", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("AnomalyDetection error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.anomaly.numericCol")}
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
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.anomaly.method")}</label>
        <div className="flex gap-2">
          <button
            onClick={() => setMethod("iqr")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              method === "iqr"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.anomaly.iqrLabel")}
          </button>
          <button
            onClick={() => setMethod("zscore")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              method === "zscore"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.anomaly.zscoreLabel")}
          </button>
        </div>
        <p className="text-xs text-muted mt-1">
          {method === "iqr"
            ? t("tools.anomaly.iqrHint")
            : t("tools.anomaly.zscoreHint")}
        </p>
      </div>

      {method === "zscore" && (
        <div>
          <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
            {t("tools.anomaly.threshold", { threshold })}
          </label>
          <input
            type="range"
            min={1}
            max={5}
            step={0.5}
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted">
            <span>{t("tools.anomaly.loose")}</span>
            <span>{t("tools.anomaly.strict")}</span>
          </div>
        </div>
      )}

      <button
        onClick={run}
        disabled={isRunning || !col}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("tools.anomaly.detecting") : t("tools.anomaly.runBtn")}
      </button>
    </div>
  );
}
