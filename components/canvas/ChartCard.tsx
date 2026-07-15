"use client";

// ============================================================
// ChartCard — ECharts-rendered chart inside a ResultCard
// with copy-to-clipboard, download-table, and full
// chart-editor modal
// ============================================================
import { useEffect, useRef, useState, useCallback } from "react";
import * as echarts from "echarts";
import ResultCard from "./ResultCard";
import ChartEditor from "./ChartEditor";
import { useLocale } from "@/context/LocaleContext";
import {
  ClipboardDocumentIcon,
  PencilSquareIcon,
  ArrowDownTrayIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";
import type { ChartConfig } from "@/lib/types";

// Brutalist ECharts theme (default)
const BRUTALIST_THEME = {
  color: ["#0a0a0a", "#f5c400", "#ef4444", "#808080", "#000000"],
  backgroundColor: "#ffffff",
  textStyle: {
    fontFamily: "var(--font-space-mono), monospace",
    color: "#0a0a0a",
  },
  title: {
    textStyle: { fontSize: 14, fontWeight: "bold" as const, color: "#0a0a0a" },
  },
  legend: {
    textStyle: { fontSize: 11, fontFamily: "var(--font-space-mono), monospace", color: "#0a0a0a" },
  },
  tooltip: {
    backgroundColor: "#0a0a0a",
    borderColor: "#f5c400",
    borderWidth: 2,
    textStyle: { color: "#ffffff", fontSize: 12 },
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#0a0a0a", width: 2 } },
    axisTick: { lineStyle: { color: "#0a0a0a", width: 2 } },
    axisLabel: { color: "#0a0a0a", fontSize: 10, fontFamily: "monospace" },
    splitLine: { show: false },
  },
  valueAxis: {
    axisLine: { lineStyle: { color: "#0a0a0a", width: 2 } },
    axisTick: { lineStyle: { color: "#0a0a0a", width: 2 } },
    axisLabel: { color: "#0a0a0a", fontSize: 10, fontFamily: "monospace" },
    splitLine: { lineStyle: { color: "#d4d4d4", type: "dashed" as const } },
  },
  grid: {
    top: 50,
    right: 20,
    bottom: 45,
    left: 60,
    borderColor: "#0a0a0a",
    borderWidth: 1,
  },
};

// Register default theme once
let registered = false;
function ensureTheme() {
  if (!registered) {
    echarts.registerTheme("brutalist", BRUTALIST_THEME);
    registered = true;
  }
}

interface ChartCardProps {
  cardId: string;
  title: string;
  source: string;
  config: ChartConfig;
}

export default function ChartCard({ cardId, title, source, config }: ChartCardProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const prevTemplateRef = useRef(config.template);
  const { t } = useLocale();

  // Copy state
  const [copied, setCopied] = useState(false);

  // ChartEditor modal
  const [showEditor, setShowEditor] = useState(false);

  useEffect(() => {
    ensureTheme();
  }, []);

  // Main chart effect — handles init, option update, resize, theme changes
  useEffect(() => {
    if (!chartRef.current) return;

    const theme = config.template || "brutalist";
    const themeChanged = prevTemplateRef.current !== config.template;
    prevTemplateRef.current = config.template;

    // (Re-)init when no instance or theme changed (theme can only be set at init)
    if (!instanceRef.current || themeChanged) {
      instanceRef.current?.dispose();
      instanceRef.current = echarts.init(chartRef.current, theme);
    }

    const option: echarts.EChartsOption = {
      title: {
        text: config.title,
        textStyle: { fontSize: 14, fontWeight: "bold", color: "#0a0a0a" },
        left: "center",
      },
      tooltip: { trigger: "axis" },
      legend: {
        data: config.series.map((s) => s.name),
        bottom: 0,
        textStyle: { fontSize: 11, fontFamily: "monospace" },
      },
      grid: { top: 40, right: 20, bottom: 40, left: 60 },
      xAxis: {
        type: "category",
        name: config.xAxis.name,
        data: config.xAxis.data,
        axisLabel: { rotate: config.xAxis.data.length > 8 ? 45 : 0, fontSize: 10 },
      },
      yAxis: {
        type: "value",
        name: config.yAxis.name,
      },
      series: config.series.map((s, i) => ({
        ...s,
        type: s.type as "bar" | "line" | "scatter" | "pie",
        smooth: i === 0 && config.chartType === "line",
      })),
    };

    instanceRef.current.setOption(option, true);

    // Re-measure after container dimensions change
    instanceRef.current.resize();

    // ResizeObserver — picks up aspect-ratio driven height changes
    const ro = new ResizeObserver(() => {
      instanceRef.current?.resize();
    });
    ro.observe(chartRef.current);

    const handleResize = () => instanceRef.current?.resize();
    window.addEventListener("resize", handleResize);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [config]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      instanceRef.current?.dispose();
      instanceRef.current = null;
    };
  }, []);

  // ── Copy chart as PNG to clipboard ─────────────────────

  const handleCopy = useCallback(async () => {
    if (!instanceRef.current) return;
    try {
      const dataUrl = instanceRef.current.getDataURL({
        type: "png",
        pixelRatio: 2,
        backgroundColor: "#ffffff",
      });
      const resp = await fetch(dataUrl);
      const blob = await resp.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy chart failed:", err);
    }
  }, []);

  // ── Download table as CSV ──────────────────────────────

  const handleDownloadTable = useCallback(() => {
    const headers = [config.xAxis.name || "Category", ...config.series.map((s) => s.name)];

    const maxRows = Math.max(
      config.xAxis.data.length,
      ...config.series.map((s) => s.data.length)
    );

    const rows: string[][] = [];
    for (let i = 0; i < maxRows; i++) {
      const row: string[] = [];
      row.push(config.xAxis.data[i] ?? "");
      for (const s of config.series) {
        const val = s.data[i];
        if (val === undefined || val === null) {
          row.push("");
        } else if (Array.isArray(val)) {
          row.push(val.join(";"));
        } else {
          row.push(String(val));
        }
      }
      rows.push(row);
    }

    // CSV escaping
    const csvContent = [headers, ...rows]
      .map((r) =>
        r
          .map((cell) => {
            const str = String(cell);
            if (str.includes(",") || str.includes('"') || str.includes("\n")) {
              return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
          })
          .join(",")
      )
      .join("\n");

    const BOM = "﻿";
    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${config.title || "chart-data"}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [config]);

  // ── Render ─────────────────────────────────────────────

  return (
    <ResultCard cardId={cardId} title={title} source={source} insight={config.insight}>
      {/* Toolbar */}
      <div className="flex items-center gap-1 mb-2 border-b border-black pb-2 flex-wrap">
        {/* Copy image */}
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 text-xs font-mono font-bold border border-black bg-white hover:bg-accent"
          title={t("chart.copyImage")}
        >
          {copied ? (
            <CheckIcon className="h-3.5 w-3.5 text-green-600" />
          ) : (
            <ClipboardDocumentIcon className="h-3.5 w-3.5" />
          )}
          {copied ? t("chart.copied") : t("chart.copyImage")}
        </button>

        {/* Download table */}
        <button
          onClick={handleDownloadTable}
          className="flex items-center gap-1 px-2 py-1 text-xs font-mono font-bold border border-black bg-white hover:bg-accent"
          title={t("chart.downloadTable")}
        >
          <ArrowDownTrayIcon className="h-3.5 w-3.5" />
          {t("chart.downloadTable")}
        </button>

        {/* Edit chart (full editor) */}
        <button
          onClick={() => setShowEditor(true)}
          className="flex items-center gap-1 px-2 py-1 text-xs font-mono font-bold border border-black bg-white hover:bg-accent"
          title={t("chart.editChart")}
        >
          <PencilSquareIcon className="h-3.5 w-3.5" />
          {t("chart.editChart")}
        </button>
      </div>

      {/* Chart — width always 100%, height from aspect-ratio */}
      <div
        ref={chartRef}
        className="border-2 border-black overflow-hidden"
        style={{
          width: "100%",
          aspectRatio: `${config.aspectRatio ?? 1.5} / 1`,
        }}
      />

      {/* ChartEditor modal */}
      {showEditor && (
        <ChartEditor
          cardId={cardId}
          config={config}
          onClose={() => setShowEditor(false)}
        />
      )}
    </ResultCard>
  );
}
