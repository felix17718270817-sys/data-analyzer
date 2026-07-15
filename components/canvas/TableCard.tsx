"use client";

// ============================================================
// TableCard — data table inside a ResultCard
// ============================================================
import ResultCard from "./ResultCard";
import { useLocale } from "@/context/LocaleContext";

interface TableCardProps {
  cardId: string;
  title: string;
  source: string;
  data: {
    columns: string[];
    rows: Record<string, unknown>[];
  };
}

export default function TableCard({ cardId, title, source, data }: TableCardProps) {
  const { t } = useLocale();
  if (!data.rows.length) {
    return (
      <ResultCard cardId={cardId} title={title} source={source}>
        <p className="text-sm text-muted-foreground text-center py-4 font-mono">{t("canvas.tableCard.noData")}</p>
      </ResultCard>
    );
  }

  const displayColumns = data.columns.slice(0, 8);
  const displayRows = data.rows.slice(0, 100);

  return (
    <ResultCard cardId={cardId} title={title} source={source}>
      <div className="overflow-auto max-h-80">
        <table className="w-full text-sm border-collapse">
          <thead className="sticky top-0 bg-black text-white">
            <tr>
              <th className="text-left px-3 py-2 text-xs font-bold font-mono uppercase border-b-2 border-black">#</th>
              {displayColumns.map((col) => (
                <th
                  key={col}
                  className="text-left px-3 py-2 text-xs font-bold font-mono uppercase border-b-2 border-black whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row, i) => (
              <tr key={i} className="hover:bg-accent/20 border-b border-black">
                <td className="px-3 py-1.5 text-xs text-muted-foreground font-mono">{i + 1}</td>
                {displayColumns.map((col) => (
                  <td key={col} className="px-3 py-1.5 text-xs text-foreground font-mono whitespace-nowrap max-w-[200px] truncate">
                    {formatCellValue(row[col])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {data.rows.length > 100 && (
          <p className="text-xs text-muted-foreground text-center mt-2 font-mono">
            {t("canvas.tableCard.showingRows", { count: data.rows.length.toLocaleString() })}
          </p>
        )}
      </div>
    </ResultCard>
  );
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "number") {
    if (Number.isInteger(val)) return val.toLocaleString();
    return val.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  }
  return String(val);
}
