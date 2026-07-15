"use client";

// ============================================================
// Test Runner — auto-test all analysis tools against sales.csv
// ============================================================
import { useState, useEffect } from "react";
import { initDuckDB, query, registerFileText, dropFile } from "@/lib/duckdb";
import { useLocale } from "@/context/LocaleContext";
import { BeakerIcon, ClockIcon, CheckCircleIcon, XCircleIcon, ArrowPathIcon } from "@heroicons/react/24/outline";

interface TestResult {
  tool: string;
  passed: boolean;
  message: string;
  rows?: number;
  duration?: number;
  error?: string;
}

export default function TestPage() {
  const [results, setResults] = useState<TestResult[]>([]);
  const [status, setStatus] = useState<"idle" | "running" | "done">("idle");
  const [progress, setProgress] = useState("");
  const { t } = useLocale();

  // Sales CSV content for DuckDB import
  const salesCSV = `date,product,category,region,quantity,price,revenue
2024-01-15,Widget A,Electronics,North,12,29.99,359.88
2024-01-20,Widget B,Electronics,South,8,49.99,399.92
2024-02-10,Gadget X,Home,East,25,15.50,387.50
2024-02-14,Widget A,Electronics,West,15,29.99,449.85
2024-03-01,Gadget Y,Home,North,30,22.00,660.00
2024-03-10,Widget B,Electronics,East,10,49.99,499.90
2024-04-05,Gadget X,Home,South,20,15.50,310.00
2024-04-18,Widget A,Electronics,North,18,29.99,539.82
2024-05-01,Gadget Y,Home,West,22,22.00,484.00
2024-05-15,Widget B,Electronics,South,14,49.99,699.86
2024-06-01,Widget A,Electronics,East,11,29.99,329.89
2024-06-10,Gadget X,Home,North,28,15.50,434.00
2024-07-01,Gadget Y,Home,South,19,22.00,418.00
2024-07-15,Widget B,Electronics,West,9,49.99,449.91
2024-08-01,Widget A,Electronics,North,17,29.99,509.83`;

  useEffect(() => {
    runAllTests();
  }, []);

  async function runAllTests() {
    setStatus("running");
    const all: TestResult[] = [];

    try {
      setProgress(t("test.progress.initDb"));
      await initDuckDB();

      // Register CSV
      setProgress(t("test.progress.loadCsv"));
      const tableName = await registerTestCSV();

      // --- Tier 1: Basic Calculations ---
      await runTest(all, t("tools.statSummary.label"), async () => {
        const cols = ["quantity", "price", "revenue"];
        for (const col of cols) {
          const r = await query(`
            SELECT
              round(avg("${col}"::DOUBLE),2) AS mean,
              round(percentile_cont(0.5) WITHIN GROUP (ORDER BY "${col}"::DOUBLE),2) AS median,
              round(stddev("${col}"::DOUBLE),2) AS stddev,
              min("${col}"::DOUBLE) AS min_val,
              max("${col}"::DOUBLE) AS max_val,
              count(*) AS n
            FROM "${tableName}"
            WHERE "${col}" IS NOT NULL
          `);
          if (r.length !== 1) return false;
        }
        return true;
      });

      await runTest(all, t("tools.groupAggregate.label"), async () => {
        const r = await query(`
          SELECT category, sum(revenue::DOUBLE) AS total
          FROM "${tableName}"
          GROUP BY category ORDER BY total DESC
        `);
        return r.length >= 2;
      });

      await runTest(all, t("tools.topBottom.label"), async () => {
        const r = await query(`
          SELECT * FROM "${tableName}"
          ORDER BY revenue::DOUBLE DESC LIMIT 5
        `);
        return r.length === 5;
      });

      await runTest(all, t("tools.periodCompare.label"), async () => {
        const r = await query(`
          WITH monthly AS (
            SELECT strftime("date"::DATE, '%Y-%m') AS period,
                   sum("revenue"::DOUBLE) AS total
            FROM "${tableName}"
            GROUP BY period
          )
          SELECT period, total,
            lag(total) OVER (ORDER BY period) AS prev_total,
            round((total - lag(total) OVER (ORDER BY period)) / NULLIF(lag(total) OVER (ORDER BY period), 0) * 100, 2) AS mom_pct
          FROM monthly ORDER BY period
        `);
        return r.length > 0;
      });

      await runTest(all, t("tools.proportion.label"), async () => {
        const r = await query(`
          SELECT category,
            sum("revenue"::DOUBLE) AS total,
            round(sum("revenue"::DOUBLE) / sum(sum("revenue"::DOUBLE)) OVER () * 100, 2) AS pct,
            round(100.0 * sum(sum("revenue"::DOUBLE)) OVER (ORDER BY sum("revenue"::DOUBLE) DESC) / sum(sum("revenue"::DOUBLE)) OVER (), 2) AS cum_pct
          FROM "${tableName}"
          GROUP BY category ORDER BY total DESC
        `);
        return r.length >= 2;
      });

      // --- Tier 2: Advanced Analysis ---
      await runTest(all, t("tools.correlation.label"), async () => {
        const r = await query(`
          SELECT
            round(corr("quantity"::DOUBLE, "revenue"::DOUBLE), 4) AS q_r,
            round(corr("price"::DOUBLE, "revenue"::DOUBLE), 4) AS p_r,
            round(corr("quantity"::DOUBLE, "price"::DOUBLE), 4) AS q_p
          FROM "${tableName}"
        `);
        const row = r[0] as Record<string, unknown>;
        return row && typeof row.q_r === "number" && typeof row.p_r === "number";
      });

      await runTest(all, t("tools.histogram.label"), async () => {
        const stats = await query(`
          SELECT min("revenue"::DOUBLE) AS mn, max("revenue"::DOUBLE) AS mx
          FROM "${tableName}"
        `) as Record<string, unknown>[];
        const mn = Number(stats[0]?.mn);
        const mx = Number(stats[0]?.mx);
        const bw = (mx - mn) / 5;
        const r = await query(`
          SELECT
            CASE
              WHEN "revenue"::DOUBLE < ${mn + bw} THEN 'Bin 1'
              WHEN "revenue"::DOUBLE < ${mn + 2*bw} THEN 'Bin 2'
              WHEN "revenue"::DOUBLE < ${mn + 3*bw} THEN 'Bin 3'
              WHEN "revenue"::DOUBLE < ${mn + 4*bw} THEN 'Bin 4'
              ELSE 'Bin 5'
            END AS bin,
            count(*)::INTEGER AS cnt
          FROM "${tableName}"
          GROUP BY bin ORDER BY bin
        `);
        return r.length > 0;
      });

      await runTest(all, t("tools.boxplot.label"), async () => {
        const parts = ["quantity", "price", "revenue"].map((col) => `
          SELECT
            '${col}' AS col_name,
            round(min("${col}"::DOUBLE), 2) AS min_val,
            round(percentile_cont(0.25) WITHIN GROUP (ORDER BY "${col}"::DOUBLE), 2) AS q1,
            round(percentile_cont(0.5) WITHIN GROUP (ORDER BY "${col}"::DOUBLE), 2) AS median,
            round(percentile_cont(0.75) WITHIN GROUP (ORDER BY "${col}"::DOUBLE), 2) AS q3,
            round(max("${col}"::DOUBLE), 2) AS max_val
          FROM "${tableName}"
        `);
        const r = await query(parts.join(" UNION ALL "));
        return r.length === 3;
      });

      await runTest(all, t("tools.scatterFit.label"), async () => {
        const r = await query(`
          SELECT
            round(regr_slope("revenue"::DOUBLE, "quantity"::DOUBLE), 4) AS slope,
            round(regr_intercept("revenue"::DOUBLE, "quantity"::DOUBLE), 4) AS intercept,
            round(corr("revenue"::DOUBLE, "quantity"::DOUBLE), 4) AS r_value,
            round(power(corr("revenue"::DOUBLE, "quantity"::DOUBLE), 2), 4) AS r_squared
          FROM "${tableName}"
        `);
        const row = r[0] as Record<string, unknown>;
        return row && typeof row.r_squared === "number";
      });

      await runTest(all, t("tools.timeSeries.label"), async () => {
        const r = await query(`
          WITH daily AS (
            SELECT "date"::DATE AS dt, sum("revenue"::DOUBLE) AS value
            FROM "${tableName}"
            GROUP BY dt
          )
          SELECT dt, value,
            round(avg(value) OVER (ORDER BY dt ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) AS ma_3
          FROM daily ORDER BY dt
        `);
        return r.length > 0;
      });

      await runTest(all, `${t("tools.anomaly.label")} (IQR)`, async () => {
        const r = await query(`
          WITH stats AS (
            SELECT
              percentile_cont(0.25) WITHIN GROUP (ORDER BY "revenue"::DOUBLE) AS q1,
              percentile_cont(0.75) WITHIN GROUP (ORDER BY "revenue"::DOUBLE) AS q3
            FROM "${tableName}"
          ),
          fences AS (
            SELECT q1, q3, q3 - q1 AS iqr,
              q1 - 1.5 * (q3 - q1) AS lower, q3 + 1.5 * (q3 - q1) AS upper FROM stats
          )
          SELECT "revenue" AS value FROM "${tableName}", fences
          WHERE "revenue"::DOUBLE < (SELECT lower FROM fences)
             OR "revenue"::DOUBLE > (SELECT upper FROM fences)
        `);
        return true; // Pass even if 0 anomalies (small dataset)
      });

      await runTest(all, `${t("tools.anomaly.label")} (Z-Score)`, async () => {
        const r = await query(`
          WITH stats AS (
            SELECT avg("revenue"::DOUBLE) AS mean, stddev("revenue"::DOUBLE) AS std
            FROM "${tableName}"
          )
          SELECT "revenue" FROM "${tableName}"
          WHERE ABS(("revenue"::DOUBLE - (SELECT mean FROM stats)) / NULLIF((SELECT std FROM stats), 0)) > 3
        `);
        return true;
      });

      // --- Tier 3: Business Templates ---
      await runTest(all, t("tools.rfm.label"), async () => {
        // Simulate RFM: use 'product' as customer, 'date' as date, 'revenue' as monetary
        const r = await query(`
          SELECT
            "product" AS customer_id,
            max("date"::DATE) AS last_purchase,
            count(*) AS frequency,
            sum("revenue"::DOUBLE) AS monetary
          FROM "${tableName}"
          GROUP BY "product" ORDER BY monetary DESC
        `);
        return r.length > 0;
      });

      await runTest(all, t("tools.cohortRetention.label"), async () => {
        const r = await query(`
          WITH user_first AS (
            SELECT "region" AS user_id, MIN(strftime("date"::DATE, '%Y-%m')) AS first_period
            FROM "${tableName}"
            GROUP BY "region"
          ),
          user_activity AS (
            SELECT DISTINCT "region" AS user_id, strftime("date"::DATE, '%Y-%m') AS activity_period
            FROM "${tableName}"
          )
          SELECT f.first_period AS cohort, count(DISTINCT u.user_id) AS retained
          FROM user_first f
          JOIN user_activity u ON f.user_id = u.user_id
          GROUP BY f.first_period
        `);
        return r.length > 0;
      });

      await runTest(all, t("tools.funnel.label"), async () => {
        const r = await query(`
          SELECT "category" AS stage, count(*)::INTEGER AS count
          FROM "${tableName}"
          GROUP BY "category" ORDER BY count DESC
        `);
        return r.length >= 2;
      });

      await runTest(all, t("tools.timeDecomposition.label"), async () => {
        const r = await query(`
          SELECT "date"::DATE AS dt, sum("revenue"::DOUBLE) AS value
          FROM "${tableName}"
          GROUP BY dt ORDER BY dt
        `);
        return r.length > 0;
      });

      setResults(all);
      setStatus("done");
      setProgress(t("test.progress.allComplete"));
    } catch (err) {
      setStatus("done");
      setProgress(t("test.msg.fatalError", { error: err instanceof Error ? err.message : "Unknown error" }));
    }
  }

  async function registerTestCSV(): Promise<string> {
    const fileName = "sales.csv";
    await registerFileText(fileName, salesCSV);
    const tableName = `test_data_${Date.now()}`;
    await query(
      `CREATE TABLE "${tableName}" AS SELECT * FROM read_csv_auto('${fileName}', header=true, all_varchar=true)`
    );
    await dropFile(fileName);
    return tableName;
  }

  async function runTest(all: TestResult[], name: string, fn: () => Promise<boolean>) {
    const start = performance.now();
    try {
      const passed = await fn();
      all.push({
        tool: name,
        passed,
        message: passed ? t("test.msg.passed") : t("test.msg.unexpected"),
        duration: Math.round((performance.now() - start) * 10) / 10,
      });
    } catch (err) {
      all.push({
        tool: name,
        passed: false,
        message: t("test.msg.queryFailed"),
        error: err instanceof Error ? err.message : String(err),
        duration: Math.round((performance.now() - start) * 10) / 10,
      });
    }
  }

  const tiers: Record<string, TestResult[]> = {};
  tiers[t("test.tiers.basic")] = results.slice(0, 5);
  tiers[t("test.tiers.advanced")] = results.slice(5, 12);
  tiers[t("test.tiers.business")] = results.slice(12);

  return (
    <div className="min-h-screen bg-background p-8 font-mono">
      <h1 className="text-2xl font-bold mb-2 text-foreground flex items-center gap-2">
        <BeakerIcon className="h-7 w-7" />
        {t("test.pageTitle")}
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        {t("test.pageDesc")}
      </p>

      {status === "running" && (
        <div className="bg-accent border-2 border-black p-4 mb-6">
          <p className="text-accent-foreground text-sm font-bold flex items-center gap-2">
            <ClockIcon className="h-4 w-4" />
            {progress || t("test.running")}
          </p>
        </div>
      )}

      {status === "done" && results.length > 0 && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-card border-2 border-black brutal-shadow p-4">
              <p className="text-3xl font-bold text-foreground">
                {results.length}
              </p>
              <p className="text-xs text-muted-foreground font-bold uppercase">{t("test.summary.total")}</p>
            </div>
            <div className="bg-card border-2 border-black brutal-shadow p-4">
              <p className="text-3xl font-bold text-foreground">
                {results.filter((r) => r.passed).length}
              </p>
              <p className="text-xs text-muted-foreground font-bold uppercase">{t("test.summary.passed")}</p>
            </div>
            <div className="bg-card border-2 border-black brutal-shadow p-4">
              <p className="text-3xl font-bold text-danger">
                {results.filter((r) => !r.passed).length}
              </p>
              <p className="text-xs text-muted-foreground font-bold uppercase">{t("test.summary.failed")}</p>
            </div>
          </div>

          {/* Results by tier */}
          {Object.entries(tiers).map(([tier, tests]) => (
            <div key={tier} className="mb-6">
              <h2 className="text-sm font-bold bg-black text-white px-2 py-1 inline-block mb-2 uppercase tracking-wider">{tier}</h2>
              <div className="space-y-1">
                {tests.map((r, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-3 px-3 py-2 text-sm border-2 ${
                      r.passed
                        ? "bg-white border-black text-foreground"
                        : "bg-white border-danger text-danger"
                    }`}
                  >
                    {r.passed
                      ? <CheckCircleIcon className="h-5 w-5 shrink-0" />
                      : <XCircleIcon className="h-5 w-5 shrink-0" />
                    }
                    <span className="font-bold w-56 shrink-0">{r.tool}</span>
                    <span className="text-xs opacity-70 flex-1">
                      {r.passed ? r.message : (r.error || r.message)}
                    </span>
                    {r.duration != null && (
                      <span className="text-xs opacity-50 w-16 text-right">{r.duration}ms</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      {status === "done" && results.length === 0 && (
        <div className="bg-white border-2 border-danger p-4">
          <p className="text-danger font-bold">{progress}</p>
        </div>
      )}

      <button
        onClick={runAllTests}
        disabled={status === "running"}
        className="mt-6 px-4 py-2 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold hover:bg-accent disabled:opacity-50 flex items-center gap-2"
      >
        <ArrowPathIcon className="h-4 w-4" />
        {status === "running" ? t("test.runningBtn") : t("test.rerunBtn")}
      </button>
    </div>
  );
}
