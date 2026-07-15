"use client";

// ============================================================
// CohortRetention — user retention across time periods
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

type Granularity = "monthly" | "weekly";

export default function CohortRetention() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [userCol, setUserCol] = useState("");
  const [dateCol, setDateCol] = useState("");
  const [granularity, setGranularity] = useState<Granularity>("monthly");
  const [maxPeriods, setMaxPeriods] = useState(12);
  const [isRunning, setIsRunning] = useState(false);

  const textCols = useMemo(() => columns.filter((c) => c.type === "text"), [columns]);
  const dateCols = useMemo(
    () => columns.filter((c) => c.type === "date" || c.type === "text"),
    [columns]
  );

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  if (textCols.length === 0 || dateCols.length === 0) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  async function run() {
    if (!userCol || !dateCol) return;
    setIsRunning(true);

    try {
      const periodFormat = granularity === "monthly" ? "%Y-%m" : "%Y-%W";
      const periodLabel = granularity === "monthly"
        ? t("tools.cohortRetention.periodMonth")
        : t("tools.cohortRetention.periodWeek");

      // Step 1: First activity period for each user
      // Step 2: All activity periods for each user
      // Step 3: Join to compute period offset and count
      const sql = `
        WITH user_first AS (
          SELECT
            "${userCol}" AS user_id,
            MIN(strftime("${dateCol}"::DATE, '${periodFormat}')) AS first_period
          FROM "${tableName}"
          WHERE "${userCol}" IS NOT NULL AND "${dateCol}" IS NOT NULL
          GROUP BY "${userCol}"
        ),
        user_activity AS (
          SELECT DISTINCT
            "${userCol}" AS user_id,
            strftime("${dateCol}"::DATE, '${periodFormat}') AS activity_period
          FROM "${tableName}"
          WHERE "${userCol}" IS NOT NULL AND "${dateCol}" IS NOT NULL
        ),
        joined AS (
          SELECT
            f.first_period AS cohort,
            u.user_id,
            u.activity_period
          FROM user_first f
          JOIN user_activity u ON f.user_id = u.user_id
        ),
        -- Compute period offsets and cohort sizes
        cohort_sizes AS (
          SELECT first_period AS cohort, count(DISTINCT user_id) AS size
          FROM user_first
          GROUP BY first_period
        ),
        retention AS (
          SELECT
            j.cohort,
            -- Compute period offset: months between activity and first period
            CASE
              WHEN '${granularity}' = 'monthly' THEN
                (CAST(substr(j.activity_period, 1, 4) AS INTEGER) - CAST(substr(j.cohort, 1, 4) AS INTEGER)) * 12
                + (CAST(substr(j.activity_period, 6, 2) AS INTEGER) - CAST(substr(j.cohort, 6, 2) AS INTEGER))
              ELSE
                CAST(j.activity_period AS INTEGER) - CAST(j.cohort AS INTEGER)
            END AS period_offset,
            count(DISTINCT j.user_id) AS retained
          FROM joined j
          GROUP BY j.cohort, period_offset
        )
        SELECT
          r.cohort,
          r.period_offset,
          r.retained,
          cs.size AS cohort_size,
          round(r.retained / cs.size::DOUBLE * 100, 2) AS retention_pct
        FROM retention r
        JOIN cohort_sizes cs ON r.cohort = cs.cohort
        WHERE r.period_offset >= 0 AND r.period_offset < ${maxPeriods}
        ORDER BY r.cohort, r.period_offset
      `;

      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      if (rowData.length === 0) {
        addCard("text", "cohort-retention", t("tools.cohortRetention.textCardTitle"), {
          columns: [],
          rows: [],
          message: t("tools.cohortRetention.notEnough"),
        });
        return;
      }

      // Build cohort x period matrix
      const cohortSet = new Set<string>();
      const maxOffset = Math.min(
        maxPeriods - 1,
        Math.max(...rowData.map((r) => Number(r.period_offset)))
      );

      const matrix: Map<string, Map<number, number>> = new Map();
      for (const r of rowData) {
        const cohort = String(r.cohort);
        const offset = Number(r.period_offset);
        const pct = Number(r.retention_pct);
        cohortSet.add(cohort);
        if (!matrix.has(cohort)) matrix.set(cohort, new Map());
        matrix.get(cohort)!.set(offset, pct);
      }

      const sortedCohorts = [...cohortSet].sort();

      const granularityLabel = granularity === "monthly"
        ? t("tools.cohortRetention.monthly")
        : t("tools.cohortRetention.weekly");

      // Table: pivoted retention matrix
      const tableColumns = [
        t("tools.cohortRetention.tableCohort"),
        t("tools.cohortRetention.tableSize"),
        ...Array.from({ length: maxOffset + 1 }, (_, i) => t("tools.cohortRetention.tablePeriod", { label: periodLabel, n: i })),
      ];
      const tableRows = sortedCohorts.map((cohort) => {
        const row: Record<string, unknown> = {};
        row[t("tools.cohortRetention.tableCohort")] = cohort;
        // Get cohort size from first data row for this cohort
        const firstRow = rowData.find((r) => String(r.cohort) === cohort);
        const size = firstRow ? Number(firstRow.cohort_size) : 0;
        row[t("tools.cohortRetention.tableSize")] = size;
        row[t("tools.cohortRetention.tablePeriod", { label: periodLabel, n: 0 })] = 100; // Period 0 is always 100%
        for (let i = 1; i <= maxOffset; i++) {
          const pct = matrix.get(cohort)?.get(i);
          row[t("tools.cohortRetention.tablePeriod", { label: periodLabel, n: i })] = pct != null ? `${pct}%` : "-";
        }
        return row;
      });

      addCard("table", "cohort-retention", t("tools.cohortRetention.cardTitle", { granularity: granularityLabel }), {
        columns: tableColumns,
        rows: tableRows,
      });

      // Heatmap chart
      const heatData: [number, number, number][] = [];
      sortedCohorts.forEach((cohort, ci) => {
        for (let pi = 0; pi <= maxOffset; pi++) {
          const pct = matrix.get(cohort)?.get(pi);
          if (pct != null) {
            heatData.push([pi, ci, pct]);
          }
        }
      });

      const chartConfig: ChartConfig = {
        chartType: "heatmap",
        title: t("tools.cohortRetention.chartTitle", { granularity: granularityLabel }),
        xAxis: {
          name: t("tools.cohortRetention.xAxis", { label: periodLabel }),
          data: Array.from({ length: maxOffset + 1 }, (_, i) => t("tools.cohortRetention.tablePeriod", { label: periodLabel, n: i })),
        },
        yAxis: { name: t("tools.cohortRetention.tableCohort") },
        series: [
          {
            name: "Retention %",
            type: "heatmap",
            data: heatData.map(([x, y, v]) => [x, y, v]),
          },
        ],
        insight: t("tools.cohortRetention.insight", { n: maxOffset + 1, label: periodLabel }),
      };

      addCard("chart", "cohort-retention", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("CohortRetention error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.cohortRetention.userIdCol")}
        </label>
        <select
          value={userCol}
          onChange={(e) => setUserCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectColumn")}</option>
          {textCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.cohortRetention.dateCol")}
        </label>
        <select
          value={dateCol}
          onChange={(e) => setDateCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectColumn")}</option>
          {dateCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.type})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.cohortRetention.granularity")}
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => setGranularity("monthly")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              granularity === "monthly"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.cohortRetention.monthly")}
          </button>
          <button
            onClick={() => setGranularity("weekly")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              granularity === "weekly"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.cohortRetention.weekly")}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.cohortRetention.maxPeriods", { n: maxPeriods })}
        </label>
        <input
          type="range"
          min={3}
          max={24}
          step={1}
          value={maxPeriods}
          onChange={(e) => setMaxPeriods(parseInt(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted">
          <span>3</span>
          <span>24</span>
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !userCol || !dateCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.cohortRetention.runBtn")}
      </button>
    </div>
  );
}
