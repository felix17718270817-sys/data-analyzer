"use client";

// ============================================================
// ChartEditor — full-screen modal for editing chart
// type, size, template, title, and axis names
// ============================================================
import { useState, useEffect, useRef, useCallback } from "react";
import * as echarts from "echarts";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { ChartConfig } from "@/lib/types";

// ── Theme definitions ──────────────────────────────────────

const BRUTALIST_THEME = {
  color: ["#0a0a0a", "#f5c400", "#ef4444", "#808080", "#000000"],
  backgroundColor: "#ffffff",
  textStyle: { fontFamily: "var(--font-space-mono), monospace", color: "#0a0a0a" },
  title: { textStyle: { fontSize: 14, fontWeight: "bold" as const, color: "#0a0a0a" } },
  legend: { textStyle: { fontSize: 11, fontFamily: "var(--font-space-mono), monospace", color: "#0a0a0a" } },
  tooltip: { backgroundColor: "#0a0a0a", borderColor: "#f5c400", borderWidth: 2, textStyle: { color: "#ffffff", fontSize: 12 } },
  categoryAxis: { axisLine: { lineStyle: { color: "#0a0a0a", width: 2 } }, axisTick: { lineStyle: { color: "#0a0a0a", width: 2 } }, axisLabel: { color: "#0a0a0a", fontSize: 10, fontFamily: "monospace" }, splitLine: { show: false } },
  valueAxis: { axisLine: { lineStyle: { color: "#0a0a0a", width: 2 } }, axisTick: { lineStyle: { color: "#0a0a0a", width: 2 } }, axisLabel: { color: "#0a0a0a", fontSize: 10, fontFamily: "monospace" }, splitLine: { lineStyle: { color: "#d4d4d4", type: "dashed" as const } } },
  grid: { top: 50, right: 20, bottom: 45, left: 60, borderColor: "#0a0a0a", borderWidth: 1 },
};

const DARK_THEME = {
  color: ["#e0e0e0", "#f5c400", "#ff6b6b", "#a0a0a0", "#ffffff"],
  backgroundColor: "#1a1a2e",
  textStyle: { fontFamily: "var(--font-space-mono), monospace", color: "#e0e0e0" },
  title: { textStyle: { fontSize: 14, fontWeight: "bold" as const, color: "#e0e0e0" } },
  legend: { textStyle: { fontSize: 11, fontFamily: "var(--font-space-mono), monospace", color: "#e0e0e0" } },
  tooltip: { backgroundColor: "#e0e0e0", borderColor: "#f5c400", borderWidth: 2, textStyle: { color: "#1a1a2e", fontSize: 12 } },
  categoryAxis: { axisLine: { lineStyle: { color: "#e0e0e0", width: 2 } }, axisTick: { lineStyle: { color: "#e0e0e0", width: 2 } }, axisLabel: { color: "#e0e0e0", fontSize: 10, fontFamily: "monospace" }, splitLine: { show: false } },
  valueAxis: { axisLine: { lineStyle: { color: "#e0e0e0", width: 2 } }, axisTick: { lineStyle: { color: "#e0e0e0", width: 2 } }, axisLabel: { color: "#e0e0e0", fontSize: 10, fontFamily: "monospace" }, splitLine: { lineStyle: { color: "#333355", type: "dashed" as const } } },
  grid: { top: 50, right: 20, bottom: 45, left: 60, borderColor: "#e0e0e0", borderWidth: 1 },
};

const LIGHT_THEME = {
  color: ["#5470c6", "#91cc75", "#fac858", "#ee6666", "#73c0de"],
  backgroundColor: "#fafafa",
  textStyle: { fontFamily: "var(--font-space-mono), monospace", color: "#333333" },
  title: { textStyle: { fontSize: 14, fontWeight: "bold" as const, color: "#333333" } },
  legend: { textStyle: { fontSize: 11, fontFamily: "var(--font-space-mono), monospace", color: "#333333" } },
  tooltip: { backgroundColor: "#ffffff", borderColor: "#5470c6", borderWidth: 2, textStyle: { color: "#333333", fontSize: 12 } },
  categoryAxis: { axisLine: { lineStyle: { color: "#999999", width: 1 } }, axisTick: { lineStyle: { color: "#999999", width: 1 } }, axisLabel: { color: "#666666", fontSize: 10, fontFamily: "monospace" }, splitLine: { show: false } },
  valueAxis: { axisLine: { lineStyle: { color: "#999999", width: 1 } }, axisTick: { lineStyle: { color: "#999999", width: 1 } }, axisLabel: { color: "#666666", fontSize: 10, fontFamily: "monospace" }, splitLine: { lineStyle: { color: "#e8e8e8", type: "dashed" as const } } },
  grid: { top: 50, right: 20, bottom: 45, left: 60, borderColor: "#e0e0e0", borderWidth: 1 },
};

const VINTAGE_THEME = {
  color: ["#d87a80", "#f6c89f", "#a3d2ca", "#5e8b7e", "#c9b1bd"],
  backgroundColor: "#fef8f0",
  textStyle: { fontFamily: "var(--font-space-mono), monospace", color: "#5c4033" },
  title: { textStyle: { fontSize: 14, fontWeight: "bold" as const, color: "#5c4033" } },
  legend: { textStyle: { fontSize: 11, fontFamily: "var(--font-space-mono), monospace", color: "#5c4033" } },
  tooltip: { backgroundColor: "#5c4033", borderColor: "#d87a80", borderWidth: 2, textStyle: { color: "#fef8f0", fontSize: 12 } },
  categoryAxis: { axisLine: { lineStyle: { color: "#8b7355", width: 2 } }, axisTick: { lineStyle: { color: "#8b7355", width: 2 } }, axisLabel: { color: "#5c4033", fontSize: 10, fontFamily: "monospace" }, splitLine: { show: false } },
  valueAxis: { axisLine: { lineStyle: { color: "#8b7355", width: 2 } }, axisTick: { lineStyle: { color: "#8b7355", width: 2 } }, axisLabel: { color: "#5c4033", fontSize: 10, fontFamily: "monospace" }, splitLine: { lineStyle: { color: "#e8d5c0", type: "dashed" as const } } },
  grid: { top: 50, right: 20, bottom: 45, left: 60, borderColor: "#8b7355", borderWidth: 1 },
};

// Register themes once
let themesRegistered = false;
function ensureThemes() {
  if (themesRegistered) return;
  echarts.registerTheme("brutalist", BRUTALIST_THEME);
  echarts.registerTheme("dark", DARK_THEME);
  echarts.registerTheme("light", LIGHT_THEME);
  echarts.registerTheme("vintage", VINTAGE_THEME);
  themesRegistered = true;
}

// ── Types ──────────────────────────────────────────────────

interface ChartEditorProps {
  cardId: string;
  config: ChartConfig;
  onClose: () => void;
}

type ChartType = "bar" | "line" | "scatter" | "pie";

const CHART_TYPES: { key: ChartType; labelKey: string }[] = [
  { key: "bar", labelKey: "Bar" },
  { key: "line", labelKey: "Line" },
  { key: "scatter", labelKey: "Scatter" },
  { key: "pie", labelKey: "Pie" },
];

const SIZE_PRESETS = [
  { labelKey: "chart.editor.sizeSmall", w: 400, h: 300 },
  { labelKey: "chart.editor.sizeMedium", w: 600, h: 400 },
  { labelKey: "chart.editor.sizeLarge", w: 800, h: 500 },
];

const TEMPLATES = [
  { key: "brutalist", labelKey: "chart.editor.templateBrutalist" },
  { key: "dark", labelKey: "chart.editor.templateDark" },
  { key: "light", labelKey: "chart.editor.templateLight" },
  { key: "vintage", labelKey: "chart.editor.templateVintage" },
];

// ── Component ──────────────────────────────────────────────

export default function ChartEditor({ cardId, config, onClose }: ChartEditorProps) {
  const { updateCard } = useCanvas();
  const { t } = useLocale();

  // Initialise state from current config
  const [chartType, setChartType] = useState<ChartType>(
    (config.chartType as ChartType) || "bar"
  );
  // Derive editor dimensions from saved aspect ratio (default 600×400 = 1.5)
  const savedRatio = config.aspectRatio ?? 1.5;
  const [chartWidth, setChartWidth] = useState(600);
  const [chartHeight, setChartHeight] = useState(Math.round(600 / savedRatio));
  const [template, setTemplate] = useState(config.template ?? "brutalist");
  const [editTitle, setEditTitle] = useState(config.title);
  const [editXName, setEditXName] = useState(config.xAxis.name);
  const [editYName, setEditYName] = useState(config.yAxis.name);

  // ECharts preview
  const previewRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const prevTemplateRef = useRef(template);

  // Ensure themes on mount
  useEffect(() => {
    ensureThemes();
  }, []);

  // Build ECharts option from current local state
  const buildOption = useCallback((): echarts.EChartsOption => {
    const baseGrid = { top: 40, right: 20, bottom: 40, left: 60 };

    if (chartType === "pie") {
      return {
        title: { text: editTitle, left: "center", textStyle: { fontSize: 14, fontWeight: "bold" } },
        tooltip: { trigger: "item" },
        legend: { data: config.xAxis.data, bottom: 0, textStyle: { fontSize: 11, fontFamily: "monospace" } },
        grid: baseGrid,
        series: config.series.map((s) => ({
          name: s.name,
          type: "pie" as const,
          data: config.xAxis.data.map((cat, i) => ({ name: cat, value: (s.data[i] as number) ?? 0 })),
          radius: ["25%", "60%"],
          center: ["50%", "50%"],
        })),
      };
    }

    return {
      title: { text: editTitle, left: "center", textStyle: { fontSize: 14, fontWeight: "bold" } },
      tooltip: { trigger: "axis" },
      legend: { data: config.series.map((s) => s.name), bottom: 0, textStyle: { fontSize: 11, fontFamily: "monospace" } },
      grid: baseGrid,
      xAxis: {
        type: "category",
        name: editXName,
        data: config.xAxis.data,
        axisLabel: { rotate: config.xAxis.data.length > 8 ? 45 : 0, fontSize: 10 },
      },
      yAxis: { type: "value", name: editYName },
      series: config.series.map((s, i) => ({
        ...s,
        type: chartType as "bar" | "line" | "scatter",
        smooth: i === 0 && chartType === "line",
      })),
    };
  }, [chartType, editTitle, editXName, editYName, config]);

  // Unified preview effect — init, option, resize, and template change
  useEffect(() => {
    if (!previewRef.current) return;

    const themeChanged = prevTemplateRef.current !== template;
    prevTemplateRef.current = template;

    // (Re-)init when no instance or theme changed (theme can only be set at init)
    if (!instanceRef.current || themeChanged) {
      instanceRef.current?.dispose();
      instanceRef.current = echarts.init(previewRef.current, template);
    }

    instanceRef.current.setOption(buildOption(), true);
    instanceRef.current.resize();
  }, [buildOption, template, chartWidth, chartHeight]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      instanceRef.current?.dispose();
      instanceRef.current = null;
    };
  }, []);

  // ── Drag-to-resize ─────────────────────────────────────

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = chartWidth;
      const startH = chartHeight;

      const onMouseMove = (ev: MouseEvent) => {
        setChartWidth(Math.max(200, startW + (ev.clientX - startX)));
        setChartHeight(Math.max(150, startH + (ev.clientY - startY)));
      };
      const onMouseUp = () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    },
    [chartWidth, chartHeight]
  );

  // ── Save ───────────────────────────────────────────────

  const handleSave = useCallback(() => {
    const aspectRatio = chartWidth / chartHeight;
    const newConfig: ChartConfig = {
      ...config,
      chartType: chartType as ChartConfig["chartType"],
      title: editTitle,
      xAxis: { ...config.xAxis, name: editXName },
      yAxis: { ...config.yAxis, name: editYName },
      aspectRatio,
      template,
      series: config.series.map((s) => ({
        ...s,
        type: chartType === "pie" ? "pie" : chartType,
      })),
    };
    updateCard(cardId, { data: newConfig, title: editTitle });
    onClose();
  }, [config, chartType, editTitle, editXName, editYName, chartWidth, chartHeight, template, cardId, updateCard, onClose]);

  // ── Render ─────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-card border-2 border-black brutal-shadow w-[92vw] h-[90vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-black bg-black text-white shrink-0">
          <h2 className="text-lg font-bold font-mono uppercase tracking-wider">
            {t("chart.editor.title")}
          </h2>
          <button onClick={onClose} className="text-white hover:text-accent font-mono text-sm flex items-center gap-1">
            <XMarkIcon className="h-4 w-4" />
            {t("common.close")}
          </button>
        </div>

        {/* Body: two-panel */}
        <div className="flex-1 flex overflow-hidden min-h-0">
          {/* LEFT — Live Preview */}
          <div className="flex-1 flex flex-col min-w-0 border-r-2 border-black bg-background">
            <div className="px-4 py-2 border-b-2 border-black bg-white">
              <h3 className="text-xs font-bold font-mono uppercase tracking-wider">
                {t("chart.editor.preview")}
              </h3>
            </div>
            <div className="flex-1 overflow-auto p-6 flex items-start justify-center">
              <div className="relative inline-block" style={{ width: chartWidth, height: chartHeight }}>
                <div
                  ref={previewRef}
                  className="w-full h-full border-2 border-black bg-white"
                />
                {/* Resize handle */}
                <div
                  className="absolute bottom-0 right-0 w-5 h-5 bg-black cursor-se-resize flex items-center justify-center"
                  onMouseDown={handleResizeStart}
                  title="Drag to resize"
                >
                  <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="currentColor">
                    <path d="M0 12 L12 0 L12 4 L4 12 Z M0 12 L12 0 L12 8 L8 12 Z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT — Controls */}
          <div className="w-80 shrink-0 overflow-y-auto bg-card">
            <div className="p-4 space-y-5">
              {/* Title */}
              <div>
                <label className="block text-xs font-bold font-mono uppercase mb-1">
                  {t("chart.modifyDataTitle")}
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full border-2 border-black px-2 py-1.5 text-sm font-mono"
                />
              </div>

              {/* X Axis name */}
              <div>
                <label className="block text-xs font-bold font-mono uppercase mb-1">
                  {t("chart.modifyDataXAxis")}
                </label>
                <input
                  type="text"
                  value={editXName}
                  onChange={(e) => setEditXName(e.target.value)}
                  className="w-full border-2 border-black px-2 py-1.5 text-sm font-mono"
                />
              </div>

              {/* Y Axis name */}
              {chartType !== "pie" && (
                <div>
                  <label className="block text-xs font-bold font-mono uppercase mb-1">
                    {t("chart.modifyDataYAxis")}
                  </label>
                  <input
                    type="text"
                    value={editYName}
                    onChange={(e) => setEditYName(e.target.value)}
                    className="w-full border-2 border-black px-2 py-1.5 text-sm font-mono"
                  />
                </div>
              )}

              {/* Chart Type */}
              <div>
                <label className="block text-xs font-bold font-mono uppercase mb-2">
                  {t("chart.editor.chartType")}
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {CHART_TYPES.map(({ key, labelKey }) => (
                    <button
                      key={key}
                      onClick={() => setChartType(key)}
                      className={`px-1 py-2 text-xs font-mono font-bold border-2 border-black ${
                        chartType === key
                          ? "bg-black text-white"
                          : "bg-white text-foreground hover:bg-accent"
                      }`}
                    >
                      {labelKey}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size */}
              <div>
                <label className="block text-xs font-bold font-mono uppercase mb-2">
                  {t("chart.editor.chartSize")}
                </label>
                {/* Presets */}
                <div className="grid grid-cols-3 gap-1 mb-2">
                  {SIZE_PRESETS.map(({ labelKey, w, h }) => (
                    <button
                      key={labelKey}
                      onClick={() => { setChartWidth(w); setChartHeight(h); }}
                      className={`px-1 py-1.5 text-xs font-mono font-bold border-2 border-black ${
                        chartWidth === w && chartHeight === h
                          ? "bg-black text-white"
                          : "bg-white text-foreground hover:bg-accent"
                      }`}
                    >
                      {t(labelKey)}
                      <span className="block text-[10px] opacity-70">{w}×{h}</span>
                    </button>
                  ))}
                </div>
                {/* Custom W×H */}
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="block text-[10px] font-mono uppercase mb-0.5">{t("chart.editor.width")}</label>
                    <input
                      type="number"
                      value={chartWidth}
                      onChange={(e) => setChartWidth(Math.max(100, Number(e.target.value) || 100))}
                      className="w-full border-2 border-black px-2 py-1 text-xs font-mono"
                      min={100}
                    />
                  </div>
                  <span className="text-xs font-bold mt-4">×</span>
                  <div className="flex-1">
                    <label className="block text-[10px] font-mono uppercase mb-0.5">{t("chart.editor.height")}</label>
                    <input
                      type="number"
                      value={chartHeight}
                      onChange={(e) => setChartHeight(Math.max(80, Number(e.target.value) || 80))}
                      className="w-full border-2 border-black px-2 py-1 text-xs font-mono"
                      min={80}
                    />
                  </div>
                </div>
              </div>

              {/* Template */}
              <div>
                <label className="block text-xs font-bold font-mono uppercase mb-2">
                  {t("chart.editor.template")}
                </label>
                <div className="space-y-1">
                  {TEMPLATES.map(({ key, labelKey }) => (
                    <button
                      key={key}
                      onClick={() => setTemplate(key)}
                      className={`w-full text-left px-3 py-2 text-xs font-mono font-bold border-2 border-black ${
                        template === key
                          ? "bg-black text-white"
                          : "bg-white text-foreground hover:bg-accent"
                      }`}
                    >
                      {t(labelKey)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-5 py-4 border-t-2 border-black shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-danger font-mono font-bold"
          >
            {t("common.cancel")}
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 bg-accent border-2 border-black text-accent-foreground text-sm font-bold font-mono hover:bg-black hover:text-white brutal-shadow"
          >
            {t("chart.editor.apply")}
          </button>
        </div>
      </div>
    </div>
  );
}
