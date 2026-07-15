"use client";

// ============================================================
// TopBottom — Top/Bottom N ranking by any column
// ============================================================
import { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { query } from "@/lib/duckdb";
import type { ChartConfig } from "@/lib/types";

export default function TopBottom() {
  const { columns, tableName } = useData();
  const { addCard } = useCanvas();
  const { t } = useLocale();
  const [sortCol, setSortCol] = useState("");
  const [n, setN] = useState(10);
  const [direction, setDirection] = useState<"DESC" | "ASC">("DESC");
  const [isRunning, setIsRunning] = useState(false);

  const sortableCols = useMemo(() => columns, [columns]);

  if (!tableName) {
    return <p className="text-sm text-muted">{t("common.noData")}</p>;
  }

  async function run() {
    if (!sortCol) return;
    setIsRunning(true);

    try {
      const sql = `SELECT * FROM "${tableName}" ORDER BY "${sortCol}"::DOUBLE ${direction} LIMIT ${n}`;
      const rows = await query(sql);
      const rowData: Record<string, unknown>[] = rows;

      const cardTitle = direction === "DESC"
        ? t("tools.topBottom.cardTitleTop", { n, col: sortCol })
        : t("tools.topBottom.cardTitleBottom", { n, col: sortCol });
      addCard("table", "top-bottom", cardTitle, {
        columns: Object.keys(rowData[0] || {}),
        rows: rowData,
      });

      // Chart: use first text column as labels if possible
      const textCol = columns.find((c) => c.type === "text");
      const labelCol = textCol?.name ?? sortCol;

      const chartConfig: ChartConfig = {
        chartType: "bar",
        title: cardTitle,
        xAxis: {
          name: sortCol,
          data: rowData.map((r) => String(r[labelCol] ?? "").slice(0, 20)),
        },
        yAxis: { name: sortCol },
        series: [
          {
            name: sortCol,
            type: "bar",
            data: rowData.map((r) => Number(r[sortCol] ?? 0)),
          },
        ],
      };

      addCard("chart", "top-bottom", chartConfig.title, chartConfig);
    } catch (err) {
      console.error("TopBottom error:", err);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.topBottom.sortByCol")}</label>
        <select
          value={sortCol}
          onChange={(e) => setSortCol(e.target.value)}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        >
          <option value="">{t("common.selectColumn")}</option>
          {sortableCols.map((c) => (
            <option key={c.name} value={c.name}>{c.name} ({c.type})</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.topBottom.countN")}</label>
        <input
          type="number"
          min={3}
          max={100}
          value={n}
          onChange={(e) => setN(Math.max(3, Math.min(100, parseInt(e.target.value) || 10)))}
          className="w-full border-2 border-black bg-white text-foreground text-sm px-2 py-1.5"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-foreground uppercase tracking-wider font-mono mb-1">{t("tools.topBottom.direction")}</label>
        <div className="flex gap-2">
          <button
            onClick={() => setDirection("DESC")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              direction === "DESC"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.topBottom.top")}
          </button>
          <button
            onClick={() => setDirection("ASC")}
            className={`flex-1 py-1.5 text-sm font-medium ${
              direction === "ASC"
                ? "bg-inverted text-inverted-foreground border-2 border-black"
                : "bg-white text-foreground border-2 border-black"
            }`}
          >
            {t("tools.topBottom.bottom")}
          </button>
        </div>
      </div>

      <button
        onClick={run}
        disabled={isRunning || !sortCol}
        className="w-full py-2 px-4 bg-white border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50"
      >
        {isRunning ? t("common.computing") : t("tools.topBottom.runBtn")}
      </button>
    </div>
  );
}
