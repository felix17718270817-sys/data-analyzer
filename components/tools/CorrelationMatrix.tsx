"use client";

// ============================================================
// CorrelationMatrix — pairwise Pearson correlation
// ============================================================
// Computes corr() for every pair of numeric columns using DuckDB,
// outputs a matrix table + heatmap-style chart.
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function CorrelationMatrix() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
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
    setIsRunning(true);
    try {
      const cols = numericCols;
      // Generate pairwise correlation queries
      const parts: string[] = [];
      for (let i = 0; i < cols.length; i++) {
        for (let j = i; j < cols.length; j++) {
          const a = cols[i].name;
          const b = cols[j].name;
          parts.push(`
            SELECT
              '${a}' AS col_a,
              '${b}' AS col_b,
              round(corr("${a}"::DOUBLE, "${b}"::DOUBLE), 4) AS correlation
            FROM "${tableName}"
            WHERE "${a}" IS NOT NULL AND "${b}" IS NOT NULL
          `);
        }
      }

      const sql = parts.join(" UNION ALL ");
      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      // Pivot into matrix form
      const matrix: Record<string, Record<string, number>> = {};
      const colNames = cols.map((c) => c.name);
      for (const r of rowData) {
        const a = String(r.col_a);
        const b = String(r.col_b);
        const v = Number(r.correlation ?? 0);
        if (!matrix[a]) matrix[a] = {};
        if (!matrix[b]) matrix[b] = {};
        matrix[a][b] = v;
        matrix[b][a] = v;
      }

      // Table: matrix with row labels
      const tableCols = ["column", ...colNames];
      const tableRows = colNames.map((name) => {
        const row: Record<string, unknown> = { column: name };
        for (const c of colNames) {
          row[c] = matrix[name]?.[c]?.toFixed(3) ?? "1.000";
        }
        return row;
      });

      addCard("table", "correlation", t("tools.correlation.cardTitle"), {
        columns: tableCols,
        rows: tableRows,
      });

      // Heatmap: use the pairwise data directly
      const heatmapData = rowData
        .filter((r) => String(r.col_a) !== String(r.col_b))
        .map((r) => [
          colNames.indexOf(String(r.col_a)),
          colNames.indexOf(String(r.col_b)),
          Number(r.correlation ?? 0),
        ] as [number, number, number]);

      // Mirror for full heatmap
      const mirrored = [...heatmapData];
      for (const d of heatmapData) {
        mirrored.push([d[1], d[0], d[2]]);
      }

      const chartConfig: ChartConfig = {
        chartType: "heatmap",
        title: t("tools.correlation.chartTitle"),
        xAxis: { name: "", data: colNames },
        yAxis: { name: "", data: colNames },
        series: [
          {
            name: t("tools.correlation.label"),
            type: "heatmap",
            data: mirrored,
          },
        ],
        insight: t("tools.correlation.insight"),
      };

      addCard("chart", "correlation", chartConfig.title, chartConfig);
    } catch (err) {
      console.error("Correlation error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        {t("tools.correlation.computeHint", { n: numericCols.length })}
      </p>
      <div className="text-xs text-muted space-y-0.5">
        {numericCols.map((c) => (
          <span key={c.name} className="inline-block mr-2 px-1.5 py-0.5 bg-background">
            {c.name}
          </span>
        ))}
      </div>
      <button
        onClick={run}
        disabled={isRunning}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.correlation.runBtn")}
      </button>
    </div>
  );
}
