"use client";

// ============================================================
// TimeDecomposition — Trend / Seasonal / Residual decomposition
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

type SeasonPeriod = 7 | 12 | 4 | 52;

const SEASONS: SeasonPeriod[] = [7, 12, 4, 52];

export default function TimeDecomposition() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [dateCol, setDateCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [seasonPeriod, setSeasonPeriod] = useState<SeasonPeriod>(12);
  const [maWindow, setMaWindow] = useState(3);
  const [isRunning, setIsRunning] = useState(false);

  const dateCols = useMemo(
    () => columns.filter((c) => c.type === "date" || c.type === "text"),
    [columns]
  );
  const numericCols = useMemo(() => columns.filter((c) => c.type === "numeric"), [columns]);

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  if (dateCols.length === 0 || numericCols.length === 0) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  async function run() {
    if (!dateCol || !valueCol) return;
    setIsRunning(true);

    try {
      // Step 1: Aggregated time series
      const rawSql = `
        SELECT
          "${dateCol}"::DATE AS dt,
          sum("${valueCol}"::DOUBLE) AS value
        FROM "${tableName}"
        WHERE "${dateCol}" IS NOT NULL AND "${valueCol}" IS NOT NULL
        GROUP BY dt
        ORDER BY dt
      `;
      const rawRows = await query(rawSql);
      const rawData: Record<string, unknown>[] = rawRows;

      if (rawData.length < seasonPeriod * 2) {
        addCard("text", "time-decomposition", t("tools.timeDecomposition.textCardTitle"), {
          columns: [],
          rows: [],
          message: t("tools.timeDecomposition.needMore", { n: seasonPeriod * 2, actual: rawData.length }),
        });
        return;
      }

      // Step 2: Compute trend (centered moving average) in SQL
      const halfW = Math.floor(maWindow / 2);
      const trendSql = `
        WITH ts AS (
          SELECT
            "${dateCol}"::DATE AS dt,
            sum("${valueCol}"::DOUBLE) AS value,
            row_number() OVER (ORDER BY "${dateCol}"::DATE) - 1 AS rn
          FROM "${tableName}"
          WHERE "${dateCol}" IS NOT NULL AND "${valueCol}" IS NOT NULL
          GROUP BY dt
        )
        SELECT
          dt,
          value,
          rn,
          round(avg(value) OVER (ORDER BY rn ROWS BETWEEN ${maWindow - 1} PRECEDING AND CURRENT ROW), 4) AS trend_ma
        FROM ts
        ORDER BY dt
      `;
      const trendRows = await query(trendSql);
      const trendData: Record<string, unknown>[] = trendRows;

      // Step 3: In JS, compute detrended, seasonal, residual
      const tsValues = trendData.map((r) => ({
        dt: String(r.dt).slice(0, 10),
        value: Number(r.value),
        rn: Number(r.rn),
        trend: Number(r.trend_ma),
      }));

      // Compute detrended
      const detrended = tsValues.map((p) => ({
        ...p,
        detrended: round4(p.value - p.trend),
      }));

      // Build seasonal factors: for each position in cycle, average detrended
      const seasonalSum: number[] = new Array(seasonPeriod).fill(0);
      const seasonalCount: number[] = new Array(seasonPeriod).fill(0);

      for (const p of detrended) {
        const idx = p.rn % seasonPeriod;
        seasonalSum[idx] += p.detrended;
        seasonalCount[idx]++;
      }

      const seasonalFactors = seasonalSum.map((sum, i) =>
        round4(seasonalCount[i] > 0 ? sum / seasonalCount[i] : 0)
      );

      // Center seasonal factors (sum should be ~0)
      const seasonalMean =
        seasonalFactors.reduce((a, b) => a + b, 0) / seasonalFactors.length;
      const centeredSeasonal = seasonalFactors.map((s) => round4(s - seasonalMean));

      // Compute residual = original - trend - seasonal
      const decomposed = detrended.map((p) => {
        const si = p.rn % seasonPeriod;
        const seasonal = centeredSeasonal[si];
        const residual = round4(p.detrended - seasonal);
        return {
          ...p,
          seasonal,
          residual,
        };
      });

      // Table
      addCard("table", "time-decomposition", t("tools.timeDecomposition.cardTitle", { valueCol, seasonPeriod }), {
        columns: [
          t("tools.timeDecomposition.tableDate"),
          t("tools.timeDecomposition.tableOriginal"),
          t("tools.timeDecomposition.tableTrend"),
          t("tools.timeDecomposition.tableSeasonal"),
          t("tools.timeDecomposition.tableResidual"),
        ],
        rows: decomposed.map((d) => {
          const row: Record<string, unknown> = {};
          row[t("tools.timeDecomposition.tableDate")] = d.dt;
          row[t("tools.timeDecomposition.tableOriginal")] = d.value;
          row[t("tools.timeDecomposition.tableTrend")] = d.trend;
          row[t("tools.timeDecomposition.tableSeasonal")] = d.seasonal;
          row[t("tools.timeDecomposition.tableResidual")] = d.residual;
          return row;
        }),
      });

      // Chart: 4 series
      const dates = decomposed.map((d) => d.dt);
      const values = decomposed.map((d) => d.value);
      const trends = decomposed.map((d) => d.trend);
      const seasonals = decomposed.map((d) => d.seasonal);
      const residuals = decomposed.map((d) => d.residual);

      const chartConfig: ChartConfig = {
        chartType: "line",
        title: t("tools.timeDecomposition.chartTitle", { seasonPeriod }),
        xAxis: { name: t("tools.timeDecomposition.tableDate"), data: dates },
        yAxis: { name: t("tools.timeDecomposition.tableOriginal") },
        series: [
          { name: t("tools.timeDecomposition.chartOriginal"), type: "line", data: values },
          { name: t("tools.timeDecomposition.chartTrend"), type: "line", data: trends },
          { name: t("tools.timeDecomposition.chartSeasonal"), type: "line", data: seasonals },
          { name: t("tools.timeDecomposition.chartResidual"), type: "line", data: residuals },
        ],
        insight: t("tools.timeDecomposition.insight", { n: seasonPeriod }),
      };

      addCard("chart", "time-decomposition", chartConfig.title as string, chartConfig);

      // Bonus: seasonal factors card
      addCard("table", "time-decomposition", t("tools.timeDecomposition.seasonalTitle", { seasonPeriod }), {
        columns: [t("tools.timeDecomposition.tablePosition"), t("tools.timeDecomposition.tableFactor")],
        rows: centeredSeasonal.map((s, i) => {
          const row: Record<string, unknown> = {};
          row[t("tools.timeDecomposition.tablePosition")] = `Pos ${i + 1}`;
          row[t("tools.timeDecomposition.tableFactor")] = s;
          return row;
        }),
      });
    } catch (err) {
      console.error("TimeDecomposition error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.timeDecomposition.dateCol")}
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
          {t("tools.timeDecomposition.valueCol")}
        </label>
        <select
          value={valueCol}
          onChange={(e) => setValueCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectColumn")}</option>
          {numericCols.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.timeDecomposition.seasonalPeriod", { n: seasonPeriod })}
        </label>
        <div className="flex gap-2 flex-wrap">
          {SEASONS.map((s) => {
            const seasonLabels: Record<number, string> = {
              7: t("tools.timeDecomposition.season7"),
              12: t("tools.timeDecomposition.season12"),
              4: t("tools.timeDecomposition.season4"),
              52: t("tools.timeDecomposition.season52"),
            };
            return (
              <button
                key={s}
                onClick={() => setSeasonPeriod(s)}
                className={`flex-1 py-1.5 text-sm font-medium ${
                  seasonPeriod === s
                    ? "bg-inverted text-inverted-foreground border-2 border-black"
                    : "bg-white text-foreground border-2 border-black"
                }`}
              >
                {seasonLabels[s]}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.timeDecomposition.maWindow", { n: maWindow })}
        </label>
        <input
          type="range"
          min={2}
          max={12}
          step={1}
          value={maWindow}
          onChange={(e) => setMaWindow(parseInt(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted">
          <span>{t("tools.timeDecomposition.noisy")}</span>
          <span>{t("tools.timeDecomposition.smooth")}</span>
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !dateCol || !valueCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("tools.timeDecomposition.decomposing") : t("tools.timeDecomposition.runBtn")}
      </button>
    </div>
  );
}

function round4(v: number): number {
  return Math.round(v * 10000) / 10000;
}
