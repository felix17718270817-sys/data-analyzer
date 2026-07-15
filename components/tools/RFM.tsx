"use client";

// ============================================================
// RFM — Recency / Frequency / Monetary customer segmentation
// ============================================================
import { useState, useMemo } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

// Segment pattern → locale key mapping (resolved at runtime via t())
const SEGMENT_KEYS: Record<string, string> = {
  "555": "tools.rfm.segments.champions",
  "55_": "tools.rfm.segments.champions",
  "5_5": "tools.rfm.segments.champions",
  "_55": "tools.rfm.segments.loyalCustomers",
  "54_": "tools.rfm.segments.loyalCustomers",
  "_54": "tools.rfm.segments.loyalCustomers",
  "5_4": "tools.rfm.segments.potentialLoyalists",
  "45_": "tools.rfm.segments.potentialLoyalists",
  "44_": "tools.rfm.segments.atRisk",
  "_44": "tools.rfm.segments.atRisk",
  "4_4": "tools.rfm.segments.atRisk",
  "11_": "tools.rfm.segments.lost",
  "_11": "tools.rfm.segments.lost",
  "1_1": "tools.rfm.segments.lost",
};

export default function RFM() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [custCol, setCustCol] = useState("");
  const [dateCol, setDateCol] = useState("");
  const [valueCol, setValueCol] = useState("");
  const [scoringMethod, setScoringMethod] = useState<"quintile" | "fixed">("quintile");
  const [isRunning, setIsRunning] = useState(false);

  const textCols = useMemo(() => columns.filter((c) => c.type === "text"), [columns]);
  const dateCols = useMemo(
    () => columns.filter((c) => c.type === "date" || c.type === "text"),
    [columns]
  );
  const numericCols = useMemo(() => columns.filter((c) => c.type === "numeric"), [columns]);

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  if (textCols.length === 0 || dateCols.length === 0 || numericCols.length === 0) {
    return (
      <p className="text-sm text-muted">
        {t("common.noData")}
      </p>
    );
  }

  function segmentName(recencyScore: number, freqScore: number, monScore: number): string {
    const key = `${recencyScore}${freqScore}${monScore}`;
    // Match pattern: first try exact, then fuzzy
    const localeKey = SEGMENT_KEYS[key];
    if (localeKey) return t(localeKey);
    // Fuzzy match: use wildcard patterns
    for (const [pattern, localeK] of Object.entries(SEGMENT_KEYS)) {
      const re = new RegExp("^" + pattern.replace(/_/g, "\\d") + "$");
      if (re.test(key)) return t(localeK);
    }
    // Fallback heuristics
    const avg = (recencyScore + freqScore + monScore) / 3;
    if (avg >= 4) return t("tools.rfm.segments.loyalCustomers");
    if (avg >= 3) return t("tools.rfm.segments.potentialLoyalists");
    if (avg >= 2) return t("tools.rfm.segments.atRisk");
    return t("tools.rfm.segments.lost");
  }

  async function run() {
    if (!custCol || !dateCol || !valueCol) return;
    setIsRunning(true);

    try {
      // Step 1: Compute raw R/F/M values per customer
      const rfmSql = `
        WITH customer_metrics AS (
          SELECT
            "${custCol}" AS customer_id,
            MAX("${dateCol}"::DATE) AS last_purchase,
            julianday(MAX("${dateCol}"::DATE) OVER ()) - julianday(MAX("${dateCol}"::DATE)) AS recency_days,
            COUNT(*) AS frequency,
            SUM("${valueCol}"::DOUBLE) AS monetary
          FROM "${tableName}"
          WHERE "${custCol}" IS NOT NULL
            AND "${dateCol}" IS NOT NULL
            AND "${valueCol}" IS NOT NULL
          GROUP BY "${custCol}"
        )
        SELECT * FROM customer_metrics ORDER BY monetary DESC
      `;

      const rawRows = await query(rfmSql);
      const rawData: Record<string, unknown>[] = rawRows;

      if (rawData.length === 0) {
        addCard("text", "rfm", t("tools.rfm.textCardTitle"), {
          columns: [],
          rows: [],
          message: t("tools.rfm.noValidData"),
        });
        return;
      }

      // Step 2: Score based on quintiles or fixed rules
      const recencies = rawData.map((r) => Number(r.recency_days));
      const frequencies = rawData.map((r) => Number(r.frequency));
      const monetaries = rawData.map((r) => Number(r.monetary));

      let scored: Record<string, unknown>[];

      if (scoringMethod === "quintile") {
        // Sort and compute quintile thresholds
        const sorted = (arr: number[]) => [...arr].sort((a, b) => a - b);
        const pct = (arr: number[], p: number) => {
          const s = sorted(arr);
          const idx = Math.floor((p / 100) * (s.length - 1));
          return s[idx];
        };

        const rBorders = [20, 40, 60, 80].map((p) => pct(recencies, p));
        const fBorders = [20, 40, 60, 80].map((p) => pct(frequencies, p));
        const mBorders = [20, 40, 60, 80].map((p) => pct(monetaries, p));

        scored = rawData.map((r) => {
          const recency = Number(r.recency_days);
          const freq = Number(r.frequency);
          const mon = Number(r.monetary);

          // For recency: lower is better (more recent)
          let rScore = 1;
          for (let i = rBorders.length - 1; i >= 0; i--) {
            if (recency <= rBorders[i]) rScore = 5 - i;
          }

          // For frequency: higher is better
          let fScore = 1;
          for (let i = 0; i < fBorders.length; i++) {
            if (freq > fBorders[i]) fScore = i + 2;
          }

          // For monetary: higher is better
          let mScore = 1;
          for (let i = 0; i < mBorders.length; i++) {
            if (mon > mBorders[i]) mScore = i + 2;
          }

          return {
            ...r,
            r_score: rScore,
            f_score: fScore,
            m_score: mScore,
            rfm_score: rScore * 100 + fScore * 10 + mScore,
            segment: segmentName(rScore, fScore, mScore),
          };
        });
      } else {
        // Fixed thresholds: recency in days, frequency count, monetary value
        scored = rawData.map((r) => {
          const recency = Number(r.recency_days);
          const freq = Number(r.frequency);
          const mon = Number(r.monetary);

          let rScore: number;
          if (recency <= 7) rScore = 5;
          else if (recency <= 30) rScore = 4;
          else if (recency <= 90) rScore = 3;
          else if (recency <= 180) rScore = 2;
          else rScore = 1;

          let fScore: number;
          if (freq >= 50) fScore = 5;
          else if (freq >= 20) fScore = 4;
          else if (freq >= 10) fScore = 3;
          else if (freq >= 3) fScore = 2;
          else fScore = 1;

          let mScore: number;
          if (mon >= 10000) mScore = 5;
          else if (mon >= 5000) mScore = 4;
          else if (mon >= 1000) mScore = 3;
          else if (mon >= 500) mScore = 2;
          else mScore = 1;

          return {
            ...r,
            r_score: rScore,
            f_score: fScore,
            m_score: mScore,
            rfm_score: rScore * 100 + fScore * 10 + mScore,
            segment: segmentName(rScore, fScore, mScore),
          };
        });
      }

      // Sort by RFM score descending
      scored.sort((a, b) => Number(b.rfm_score) - Number(a.rfm_score));

      const methodLabel = scoringMethod === "quintile" ? t("tools.rfm.quintile") : t("tools.rfm.fixed");
      addCard("table", "rfm", t("tools.rfm.cardTitle", { method: methodLabel }), {
        columns: Object.keys(scored[0] || {}),
        rows: scored,
      });

      // Translate segment names
      const segmentLabels: Record<string, string> = {
        "Champions": t("tools.rfm.segmentChampions"),
        "Loyal Customers": t("tools.rfm.segmentLoyal"),
        "Potential Loyalists": t("tools.rfm.segmentPotential"),
        "At Risk": t("tools.rfm.segmentAtRisk"),
        "Lost": t("tools.rfm.segmentLost"),
        "Other": t("tools.rfm.segmentLost"),
      };

      // Chart: Segment distribution pie/bar
      const segmentCounts: Record<string, number> = {};
      for (const r of scored) {
        const seg = segmentLabels[String(r.segment)] || String(r.segment);
        segmentCounts[seg] = (segmentCounts[seg] || 0) + 1;
      }
      const segEntries = Object.entries(segmentCounts).sort((a, b) => b[1] - a[1]);

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: t("tools.rfm.chartTitle"),
        xAxis: { name: t("tools.rfm.xAxis"), data: segEntries.map(([k]) => k) },
        yAxis: { name: t("tools.rfm.yAxis") },
        series: [
          {
            name: t("tools.rfm.seriesCustomers"),
            type: "bar",
            data: segEntries.map(([, v]) => v),
          },
        ],
        insight: t("tools.rfm.insight", { method: methodLabel, n: segEntries.length, count: scored.length }),
      };

      addCard("chart", "rfm", chartConfig.title as string, chartConfig);
    } catch (err) {
      console.error("RFM error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">
          {t("tools.rfm.customerId")}
        </label>
        <select
          value={custCol}
          onChange={(e) => setCustCol(e.target.value)}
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
          {t("tools.rfm.dateCol")}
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
          {t("tools.rfm.monetaryValue")}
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
          {t("tools.rfm.scoringMethod")}
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => setScoringMethod("quintile")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              scoringMethod === "quintile"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.rfm.quintile")}
          </button>
          <button
            onClick={() => setScoringMethod("fixed")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              scoringMethod === "fixed"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.rfm.fixed")}
          </button>
        </div>
        <p className="text-xs text-muted mt-1">
          {scoringMethod === "quintile"
            ? t("tools.rfm.quintileHint")
            : t("tools.rfm.fixedHint")}
        </p>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !custCol || !dateCol || !valueCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.rfm.runBtn")}
      </button>
    </div>
  );
}
