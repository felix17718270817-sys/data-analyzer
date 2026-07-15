"use client";

// ============================================================
// LeftPanel — data source panel (upload + table list + columns)
// ============================================================
import FileUploader from "@/components/data/FileUploader";
import TableList from "@/components/data/TableList";
import ColumnList from "@/components/data/ColumnList";
import LocaleToggle from "@/components/common/LocaleToggle";
import { useData } from "@/context/DataContext";
import { useLocale } from "@/context/LocaleContext";
import { ChartBarIcon } from "@heroicons/react/24/outline";

export default function LeftPanel() {
  const { tables, activeTableName, isLoading } = useData();
  const { t } = useLocale();

  const activeTable = tables.find((t) => t.tableName === activeTableName);

  return (
    <aside className="w-64 shrink-0 border-r-2 border-black bg-card flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-3 py-3 border-b-2 border-black bg-black text-white">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold font-mono uppercase tracking-wider flex items-center gap-2">
            <ChartBarIcon className="h-4 w-4" />
            {t("layout.leftPanel.title")}
          </h2>
          <LocaleToggle />
        </div>
      </div>

      {/* Upload area */}
      <FileUploader />

      {/* Table list (multi-file management) */}
      <TableList />

      {/* Column list (only when data is loaded) */}
      <ColumnList />

      {/* Status bar at bottom */}
      {activeTable && (
        <div className="mt-auto p-3 border-t-2 border-black">
          <div className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 ${isLoading ? "bg-accent" : "bg-black"}`} />
            <span className="text-xs text-muted-foreground font-mono truncate">
              {t("layout.leftPanel.tableCount", { n: tables.length })} · {activeTable.alias}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}
