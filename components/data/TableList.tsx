"use client";

// ============================================================
// TableList — display and manage loaded tables
// ============================================================
import { useState, useCallback } from "react";
import { useData } from "@/context/DataContext";
import { useLocale } from "@/context/LocaleContext";
import { PencilIcon, XMarkIcon, CheckIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { exportTableToCSV } from "@/lib/duckdb";

export default function TableList() {
  const { tables, activeTableName, setActiveTable, removeTable, renameTable } = useData();
  const { t } = useLocale();

  const [editingTable, setEditingTable] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const handleDownload = useCallback(async (tableName: string, alias: string) => {
    setDownloading(tableName);
    try {
      const csv = await exportTableToCSV(tableName);
      const BOM = "﻿";
      const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${alias}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("CSV export failed:", err);
    } finally {
      setDownloading(null);
    }
  }, []);

  const startEdit = useCallback((tableName: string, currentAlias: string) => {
    setEditingTable(tableName);
    setEditValue(currentAlias);
  }, []);

  const confirmEdit = useCallback(() => {
    if (!editingTable || !editValue.trim()) {
      setEditingTable(null);
      return;
    }
    renameTable(editingTable, editValue.trim());
    setEditingTable(null);
  }, [editingTable, editValue, renameTable]);

  if (tables.length === 0) return null;

  return (
    <div className="border-b-2 border-black">
      {/* Header */}
      <div className="px-3 py-2 bg-muted border-b border-black">
        <span className="text-xs font-bold font-mono uppercase text-foreground">
          {t("data.tableList.title")}
        </span>
        <span className="text-xs text-muted-foreground font-mono ml-2">
          ({tables.length})
        </span>
      </div>

      {/* Table rows */}
      <div className="divide-y divide-black/10">
        {tables.map((ds) => {
          const isActive = ds.tableName === activeTableName;

          return (
            <div
              key={ds.tableName}
              onClick={() => setActiveTable(ds.tableName)}
              className={`flex items-center gap-2 px-3 py-2 cursor-pointer group ${
                isActive ? "bg-accent/30" : "hover:bg-accent/10"
              }`}
            >
              {/* Active indicator */}
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  isActive ? "bg-green-500" : "bg-gray-300"
                }`}
              />

              {/* Alias + row count */}
              <div className="flex-1 min-w-0">
                {editingTable === ds.tableName ? (
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") confirmEdit();
                        if (e.key === "Escape") setEditingTable(null);
                      }}
                      className="w-full text-xs font-mono font-bold border border-black px-1 py-0.5"
                      autoFocus
                    />
                    <button onClick={confirmEdit} className="shrink-0">
                      <CheckIcon className="h-3 w-3 text-green-600" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="text-xs font-mono font-bold text-foreground truncate block">
                      {ds.alias}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {ds.rowCount.toLocaleString()} {t("data.tableList.rows")}
                    </span>
                  </>
                )}
              </div>

              {/* Actions */}
              {!editingTable && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startEdit(ds.tableName, ds.alias);
                    }}
                    className="p-0.5 hover:bg-black/10 rounded"
                    title={t("data.tableList.rename")}
                  >
                    <PencilIcon className="h-3 w-3 text-muted-foreground" />
                  </button>

                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      await handleDownload(ds.tableName, ds.alias);
                    }}
                    disabled={downloading === ds.tableName}
                    className="p-0.5 hover:bg-black/10 rounded disabled:opacity-50"
                    title={t("data.tableList.downloadCSV")}
                  >
                    <ArrowDownTrayIcon className="h-3 w-3 text-muted-foreground" />
                  </button>

                  {confirmRemove === ds.tableName ? (
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={async () => {
                          await removeTable(ds.tableName);
                          setConfirmRemove(null);
                        }}
                        className="text-[10px] px-1 py-0.5 bg-danger text-white font-mono font-bold"
                      >
                        {t("common.confirm")}
                      </button>
                      <button
                        onClick={() => setConfirmRemove(null)}
                        className="text-[10px] px-1 py-0.5 border border-black font-mono"
                      >
                        {t("common.cancel")}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmRemove(ds.tableName);
                      }}
                      className="p-0.5 hover:bg-danger/10 rounded"
                      title={t("data.tableList.remove")}
                    >
                      <XMarkIcon className="h-3 w-3 text-muted-foreground hover:text-danger" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
