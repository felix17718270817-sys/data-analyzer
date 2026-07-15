"use client";

// ============================================================
// ResultCard — generic card wrapper for canvas items
// ============================================================
import { type ReactNode } from "react";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";

interface ResultCardProps {
  cardId: string;
  title: string;
  source: string;
  children: ReactNode;
  /** Optional insight text to show below the main content */
  insight?: string;
}

export default function ResultCard({ cardId, title, source, children, insight }: ResultCardProps) {
  const { removeCard } = useCanvas();
  const { t } = useLocale();

  return (
    <div className="bg-card border-2 border-black brutal-shadow">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b-2 border-black bg-black text-white">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-bold font-mono uppercase tracking-wider truncate">{title}</span>
          <span className="text-xs text-foreground bg-card px-1.5 py-0.5 font-mono">{source}</span>
        </div>
        <button
          onClick={() => removeCard(cardId)}
          className="text-white hover:text-danger p-1"
          title={t("common.removeCard")}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-4">{children}</div>

      {/* Insight */}
      {insight && (
        <div className="px-4 pb-3">
          <p className="text-xs text-muted-foreground">{insight}</p>
        </div>
      )}
    </div>
  );
}
