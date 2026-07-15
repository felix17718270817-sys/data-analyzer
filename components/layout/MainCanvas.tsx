"use client";

// ============================================================
// MainCanvas — card grid displaying analysis results
// ============================================================
import { useCanvas } from "@/context/CanvasContext";
import { useData } from "@/context/DataContext";
import { useLocale } from "@/context/LocaleContext";
import ChartCard from "@/components/canvas/ChartCard";
import TableCard from "@/components/canvas/TableCard";
import TextCard from "@/components/canvas/TextCard";
import { ArrowTrendingUpIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import type { ChartConfig } from "@/lib/types";

export default function MainCanvas() {
  const { cards, clearAll } = useCanvas();
  const { tableName } = useData();
  const { t } = useLocale();

  if (!tableName) {
    return (
      <main className="flex-1 flex items-center justify-center bg-background p-8">
        <div className="text-center max-w-md">
          <ArrowTrendingUpIcon className="h-16 w-16 text-muted mx-auto mb-4" />
          <h2 className="text-xl font-bold font-mono text-foreground mb-2">
            {t("layout.mainCanvas.welcomeTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("layout.mainCanvas.welcomeDesc")}
          </p>
        </div>
      </main>
    );
  }

  if (cards.length === 0) {
    return (
      <main className="flex-1 flex items-center justify-center bg-background p-8">
        <div className="text-center max-w-md">
          <MagnifyingGlassIcon className="h-14 w-14 text-muted mx-auto mb-4" />
          <h2 className="text-lg font-bold font-mono text-foreground mb-2">
            {t("layout.mainCanvas.readyTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("layout.mainCanvas.readyDesc")}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto bg-background p-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-muted font-mono">
          {t("layout.mainCanvas.results", { count: cards.length })}
        </span>
        <button
          onClick={clearAll}
          className="text-xs text-muted hover:text-danger font-mono font-bold"
        >
          {t("layout.mainCanvas.clearAll")}
        </button>
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cards.map((card) => {
          switch (card.type) {
            case "chart":
              return (
                <ChartCard
                  key={card.id}
                  cardId={card.id}
                  title={card.title}
                  source={card.source}
                  config={card.data as ChartConfig}
                />
              );
            case "table":
              return (
                <TableCard
                  key={card.id}
                  cardId={card.id}
                  title={card.title}
                  source={card.source}
                  data={card.data as { columns: string[]; rows: Record<string, unknown>[] }}
                />
              );
            case "text":
              return (
                <TextCard
                  key={card.id}
                  cardId={card.id}
                  title={card.title}
                  source={card.source}
                  content={card.data as string}
                />
              );
            default:
              return null;
          }
        })}
      </div>
    </main>
  );
}
