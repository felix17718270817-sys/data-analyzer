"use client";

// ============================================================
// RightPanel — tool palette (Tier 1 basic + Tier 2 advanced + Tier 3 business)
// ============================================================
import { useState, useMemo, type ReactNode } from "react";
import { useLocale } from "@/context/LocaleContext";
import StatSummary from "@/components/tools/StatSummary";
import GroupAggregate from "@/components/tools/GroupAggregate";
import TopBottom from "@/components/tools/TopBottom";
import PeriodCompare from "@/components/tools/PeriodCompare";
import Proportion from "@/components/tools/Proportion";
import CorrelationMatrix from "@/components/tools/CorrelationMatrix";
import Histogram from "@/components/tools/Histogram";
import BoxPlot from "@/components/tools/BoxPlot";
import ScatterFit from "@/components/tools/ScatterFit";
import TimeSeries from "@/components/tools/TimeSeries";
import AnomalyDetection from "@/components/tools/AnomalyDetection";
import RFM from "@/components/tools/RFM";
import CohortRetention from "@/components/tools/CohortRetention";
import Funnel from "@/components/tools/Funnel";
import TimeDecomposition from "@/components/tools/TimeDecomposition";
import {
  ChartBarIcon,
  CalendarIcon,
  TrophyIcon,
  ClipboardDocumentListIcon,
  LinkIcon,
  CubeIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
  ArrowPathIcon,
  ArrowDownIcon,
  CalculatorIcon,
  BeakerIcon,
  XMarkIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import type { BasicTool } from "@/lib/types";

interface ToolDef {
  id: BasicTool | string;
  label: string;
  description: string;
  icon: ReactNode;
}

function ToolButton({ tool, isActive, onClick }: { tool: ToolDef; isActive: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-2 text-sm border-2 border-black ${
        isActive
          ? "bg-accent text-accent-foreground"
          : "bg-card text-foreground hover:bg-accent hover:text-accent-foreground"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="shrink-0">{tool.icon}</span>
        <span className="font-bold font-mono text-xs uppercase tracking-wider">{tool.label}</span>
      </div>
      {!isActive && (
        <p className="text-xs mt-1 ml-7 opacity-70 font-sans normal-case tracking-normal">{tool.description}</p>
      )}
    </button>
  );
}

/** Maps tool ID → component, so each category section can inline-expand */
function renderTool(id: string) {
  switch (id) {
    case "stat-summary": return <StatSummary />;
    case "group-aggregate": return <GroupAggregate />;
    case "top-bottom": return <TopBottom />;
    case "period-compare": return <PeriodCompare />;
    case "proportion": return <Proportion />;
    case "correlation": return <CorrelationMatrix />;
    case "histogram": return <Histogram />;
    case "boxplot": return <BoxPlot />;
    case "scatter-fit": return <ScatterFit />;
    case "timeseries": return <TimeSeries />;
    case "anomaly": return <AnomalyDetection />;
    case "rfm": return <RFM />;
    case "cohort-retention": return <CohortRetention />;
    case "funnel": return <Funnel />;
    case "pareto": return <Proportion />;
    case "time-decomposition": return <TimeDecomposition />;
    default: return null;
  }
}

export default function RightPanel() {
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const { t } = useLocale();

  const basicTools = useMemo<ToolDef[]>(() => [
    { id: "stat-summary", label: t("tools.statSummary.label"), description: t("tools.statSummary.desc"), icon: <ChartBarIcon className="h-5 w-5" /> },
    { id: "period-compare", label: t("tools.periodCompare.label"), description: t("tools.periodCompare.desc"), icon: <CalendarIcon className="h-5 w-5" /> },
    { id: "top-bottom", label: t("tools.topBottom.label"), description: t("tools.topBottom.desc"), icon: <TrophyIcon className="h-5 w-5" /> },
    { id: "proportion", label: t("tools.proportion.label"), description: t("tools.proportion.desc"), icon: <CalculatorIcon className="h-5 w-5" /> },
    { id: "group-aggregate", label: t("tools.groupAggregate.label"), description: t("tools.groupAggregate.desc"), icon: <ClipboardDocumentListIcon className="h-5 w-5" /> },
  ], [t]);

  const advancedTools = useMemo<ToolDef[]>(() => [
    { id: "correlation", label: t("tools.correlation.label"), description: t("tools.correlation.desc"), icon: <LinkIcon className="h-5 w-5" /> },
    { id: "histogram", label: t("tools.histogram.label"), description: t("tools.histogram.desc"), icon: <ChartBarIcon className="h-5 w-5" /> },
    { id: "boxplot", label: t("tools.boxplot.label"), description: t("tools.boxplot.desc"), icon: <CubeIcon className="h-5 w-5" /> },
    { id: "scatter-fit", label: t("tools.scatterFit.label"), description: t("tools.scatterFit.desc"), icon: <ArrowTrendingUpIcon className="h-5 w-5" /> },
    { id: "timeseries", label: t("tools.timeSeries.label"), description: t("tools.timeSeries.desc"), icon: <ArrowTrendingDownIcon className="h-5 w-5" /> },
    { id: "anomaly", label: t("tools.anomaly.label"), description: t("tools.anomaly.desc"), icon: <MagnifyingGlassIcon className="h-5 w-5" /> },
  ], [t]);

  const businessTemplates = useMemo<ToolDef[]>(() => [
    { id: "rfm", label: t("tools.rfm.label"), description: t("tools.rfm.desc"), icon: <UserGroupIcon className="h-5 w-5" /> },
    { id: "cohort-retention", label: t("tools.cohortRetention.label"), description: t("tools.cohortRetention.desc"), icon: <ArrowPathIcon className="h-5 w-5" /> },
    { id: "funnel", label: t("tools.funnel.label"), description: t("tools.funnel.desc"), icon: <ArrowDownIcon className="h-5 w-5" /> },
    { id: "pareto", label: t("tools.proportion.label"), description: t("tools.proportion.desc"), icon: <CalculatorIcon className="h-5 w-5" /> },
    { id: "time-decomposition", label: t("tools.timeDecomposition.label"), description: t("tools.timeDecomposition.desc"), icon: <BeakerIcon className="h-5 w-5" /> },
  ], [t]);

  return (
    <aside className="w-72 shrink-0 border-l-2 border-black bg-card flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="px-3 py-3 border-b-2 border-black bg-black text-white">
        <h2 className="text-sm font-bold font-mono uppercase tracking-wider flex items-center gap-2">
          <WrenchScrewdriverIcon className="h-4 w-4" />
          {t("layout.rightPanel.title")}
        </h2>
      </div>

      {/* Basic tools */}
      <div className="border-b-2 border-black">
        <div className="p-3 pb-0">
          <h3 className="text-xs font-bold font-mono bg-black text-white px-2 py-1 -mx-1 mb-3 uppercase tracking-wider">
            {t("tools.categories.basic")}
          </h3>
        </div>
        <div>
          {basicTools.map((tool) => (
            <div key={tool.id}>
              <ToolButton
                tool={tool}
                isActive={activeTool === tool.id}
                onClick={() => setActiveTool(activeTool === tool.id ? null : tool.id)}
              />
              {activeTool === tool.id && (
                <div className="px-3 py-3 bg-background border-b-2 border-black">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold font-mono uppercase tracking-wider">{tool.label}</span>
                    <button
                      onClick={() => setActiveTool(null)}
                      className="text-muted hover:text-danger font-bold text-xs flex items-center gap-1"
                    >
                      <XMarkIcon className="h-3 w-3" />
                      {t("common.close")}
                    </button>
                  </div>
                  {renderTool(tool.id)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Advanced tools */}
      <div className="border-b-2 border-black">
        <div className="p-3 pb-0">
          <h3 className="text-xs font-bold font-mono bg-black text-white px-2 py-1 -mx-1 mb-3 uppercase tracking-wider">
            {t("tools.categories.advanced")}
          </h3>
        </div>
        <div>
          {advancedTools.map((tool) => (
            <div key={tool.id}>
              <ToolButton
                tool={tool}
                isActive={activeTool === tool.id}
                onClick={() => setActiveTool(activeTool === tool.id ? null : tool.id)}
              />
              {activeTool === tool.id && (
                <div className="px-3 py-3 bg-background border-b-2 border-black">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold font-mono uppercase tracking-wider">{tool.label}</span>
                    <button
                      onClick={() => setActiveTool(null)}
                      className="text-muted hover:text-danger font-bold text-xs flex items-center gap-1"
                    >
                      <XMarkIcon className="h-3 w-3" />
                      {t("common.close")}
                    </button>
                  </div>
                  {renderTool(tool.id)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Business templates */}
      <div>
        <div className="p-3 pb-0">
          <h3 className="text-xs font-bold font-mono bg-black text-white px-2 py-1 -mx-1 mb-3 uppercase tracking-wider">
            {t("tools.categories.business")}
          </h3>
        </div>
        <div>
          {businessTemplates.map((tool) => (
            <div key={tool.id}>
              <ToolButton
                tool={tool}
                isActive={activeTool === tool.id}
                onClick={() => setActiveTool(activeTool === tool.id ? null : tool.id)}
              />
              {activeTool === tool.id && (
                <div className="px-3 py-3 bg-background border-b-2 border-black">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold font-mono uppercase tracking-wider">{tool.label}</span>
                    <button
                      onClick={() => setActiveTool(null)}
                      className="text-muted hover:text-danger font-bold text-xs flex items-center gap-1"
                    >
                      <XMarkIcon className="h-3 w-3" />
                      {t("common.close")}
                    </button>
                  </div>
                  {renderTool(tool.id)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
