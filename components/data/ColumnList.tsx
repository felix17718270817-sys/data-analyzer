"use client";

// ============================================================
// ColumnList — displays column metadata with type badges
// ============================================================
import { useData } from "@/context/DataContext";
import { useLocale } from "@/context/LocaleContext";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import type { ColumnMeta } from "@/lib/types";

const TYPE_COLORS: Record<ColumnMeta["type"], string> = {
  numeric: "bg-black text-white",
  text: "bg-black text-white",
  date: "bg-black text-white",
  boolean: "bg-black text-white",
  unknown: "bg-muted text-foreground",
};

function typeKey(t: ColumnMeta["type"]): string {
  const map: Record<ColumnMeta["type"], string> = {
    numeric: "data.columnList.typeNumeric",
    text: "data.columnList.typeText",
    date: "data.columnList.typeDate",
    boolean: "data.columnList.typeBoolean",
    unknown: "data.columnList.typeUnknown",
  };
  return map[t];
}

export default function ColumnList() {
  const { columns, rowCount, columnCount, tableName } = useData();
  const { t } = useLocale();

  if (!tableName) return null;

  return (
    <div className="flex flex-col flex-1 min-h-0 border-t-2 border-black">
      <div className="flex items-center justify-between px-3 pt-3 pb-2 shrink-0">
        <h3 className="text-xs font-bold font-mono bg-black text-white px-2 py-0.5 uppercase tracking-wider">
          {t("data.columnList.title")}
        </h3>
        <span className="text-xs text-muted-foreground font-mono">
          {t("data.columnList.dimension", { rows: rowCount.toLocaleString(), cols: String(columnCount) })}
        </span>
      </div>

      <div className="space-y-0.5 px-3 pb-3 overflow-y-auto flex-1 min-h-0">
        {columns.map((col) => (
          <div
            key={col.name}
            className="flex items-center justify-between px-2 py-1.5 hover:bg-accent/20"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`inline-flex items-center justify-center w-6 h-6 text-xs font-mono font-bold border-2 border-black ${TYPE_COLORS[col.type]}`}
                title={t(typeKey(col.type))}
              >
                {t(typeKey(col.type))}
              </span>
              <span className="text-sm text-foreground font-mono truncate">
                {col.name}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {col.nullRate !== undefined && col.nullRate > 0 && (
                <span title={t("data.columnList.nullTooltip", { pct: (col.nullRate * 100).toFixed(1) })}>
                  {col.nullRate > 0.5 ? (
                    <ExclamationTriangleIcon className="h-3.5 w-3.5 text-danger" />
                  ) : (
                    <span className="text-xs text-muted">·</span>
                  )}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {columns.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 pb-2 shrink-0">
          {(["numeric", "text", "date", "boolean"] as ColumnMeta["type"][]).map((type) => {
            const count = columns.filter((c) => c.type === type).length;
            if (count === 0) return null;
            return (
              <span key={type} className={`text-xs px-1.5 py-0.5 border-2 border-black font-mono ${TYPE_COLORS[type]}`}>
                {count} {t(typeKey(type))}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
