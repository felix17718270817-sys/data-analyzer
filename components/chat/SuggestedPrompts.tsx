"use client";

// ============================================================
// SuggestedPrompts — AI-suggested follow-up questions
// based on the current data context
// ============================================================
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { useMemo } from "react";

interface SuggestedPromptsProps {
  onSelect: (prompt: string) => void;
}

export default function SuggestedPrompts({ onSelect }: SuggestedPromptsProps) {
  const { columns } = useData();
  const { cards } = useCanvas();
  const { t } = useLocale();

  const suggestions = useMemo(() => {
    const prompts: string[] = [];
    const numericCols = columns.filter((c) => c.type === "numeric");
    const textCols = columns.filter((c) => c.type === "text");
    const dateCols = columns.filter((c) => c.type === "date");

    if (columns.length === 0) return [];

    prompts.push(t("chat.suggested.overview"));

    if (numericCols.length > 0) {
      const n = numericCols[0].name;
      prompts.push(t("chat.suggested.distribution", { col: n }));
      if (numericCols.length >= 2) {
        prompts.push(t("chat.suggested.correlation", { col1: numericCols[0].name, col2: numericCols[1].name }));
      }
    }

    if (textCols.length > 0 && numericCols.length > 0) {
      prompts.push(t("chat.suggested.compare", { numCol: numericCols[0].name, catCol: textCols[0].name }));
    }

    if (dateCols.length > 0 && numericCols.length > 0) {
      prompts.push(t("chat.suggested.trend", { col: numericCols[0].name, dateCol: dateCols[0].name }));
    }

    const highNull = columns.find((c) => (c.nullRate ?? 0) > 0.1);
    if (highNull) {
      prompts.push(t("chat.suggested.missingValues", { col: highNull.name, pct: String(((highNull.nullRate ?? 0) * 100).toFixed(0)) }));
    }

    return prompts.slice(0, 4);
  }, [columns, t]);

  if (suggestions.length === 0) return null;

  return (
    <div className="px-4 py-2 border-t-2 border-black bg-background">
      <p className="text-xs text-muted-foreground mb-1.5 font-mono font-bold">{t("chat.suggested.label")}</p>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((prompt, i) => (
          <button
            key={i}
            onClick={() => onSelect(prompt)}
            className="text-xs px-2 py-1 bg-card border-2 border-black text-foreground hover:bg-accent font-mono"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
