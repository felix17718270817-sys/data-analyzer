"use client";

// ============================================================
// DataContext — global multi-table data source state
// ============================================================
import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from "react";
import type { DataState, Dataset, ColumnMeta, SampleRow } from "@/lib/types";
import { initDuckDB, registerCSV, dropTable, createTableFromSQL } from "@/lib/duckdb";

interface DataContextValue extends DataState {
  /** Upload a CSV file and register it with DuckDB (append, not replace) */
  uploadFile: (file: File, alias?: string) => Promise<void>;
  /** Remove a table by name, dropping it from DuckDB */
  removeTable: (tableName: string) => Promise<void>;
  /** Switch the active table */
  setActiveTable: (tableName: string) => void;
  /** Create a new table from SQL query result */
  createTable: (alias: string, sql: string) => Promise<void>;
  /** Rename a table's display alias */
  renameTable: (tableName: string, newAlias: string) => void;
  /** Clear all data (drops all tables) */
  clearData: () => Promise<void>;
  /** Whether DuckDB has been initialized */
  isDBReady: boolean;
  // ---- Computed getters from active table (backward compatibility) ----
  tableName: string | null;
  columns: ColumnMeta[];
  sampleRows: SampleRow[];
  rowCount: number;
  columnCount: number;
}

const initialState: DataState = {
  tables: [],
  activeTableName: null,
  isLoading: false,
  error: null,
};

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DataState>(initialState);
  const [isDBReady, setIsDBReady] = useState(false);

  // ---- Computed active table ----
  const activeTable = useMemo(
    () => state.tables.find((t) => t.tableName === state.activeTableName) ?? null,
    [state.tables, state.activeTableName]
  );

  const uploadFile = useCallback(async (file: File, alias?: string) => {
    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      // Initialize DuckDB on first upload
      await initDuckDB();
      setIsDBReady(true);

      const text = await file.text();
      const result = await registerCSV(file.name, text);

      const dataset: Dataset = {
        tableName: result.tableName,
        alias: alias || file.name.replace(/\.csv$/i, "").replace(/[^a-zA-Z0-9_一-鿿]/g, "_"),
        columns: result.columns,
        sampleRows: result.sampleRows,
        rowCount: result.rowCount,
        columnCount: result.columnCount,
      };

      setState((s) => ({
        ...s,
        tables: [...s.tables, dataset],
        activeTableName: result.tableName,
        isLoading: false,
        error: null,
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load file";
      setState((s) => ({ ...s, isLoading: false, error: message }));
    }
  }, []);

  const removeTable = useCallback(async (tableName: string) => {
    try {
      await dropTable(tableName);
    } catch {
      // Table may already be gone — continue
    }
    setState((s) => {
      const tables = s.tables.filter((t) => t.tableName !== tableName);
      const activeTableName = s.activeTableName === tableName
        ? (tables[0]?.tableName ?? null)
        : s.activeTableName;
      return { ...s, tables, activeTableName };
    });
  }, []);

  const setActiveTable = useCallback((tableName: string) => {
    setState((s) => ({ ...s, activeTableName: tableName }));
  }, []);

  const createTable = useCallback(async (alias: string, sql: string) => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      // Ensure DuckDB is initialized (user may chat before uploading any file)
      await initDuckDB();
      setIsDBReady(true);

      const result = await createTableFromSQL(alias, sql);
      const dataset: Dataset = {
        tableName: result.tableName,
        alias: result.alias,
        columns: result.columns,
        sampleRows: result.sampleRows,
        rowCount: result.rowCount,
        columnCount: result.columnCount,
      };
      setState((s) => ({
        ...s,
        tables: [...s.tables, dataset],
        activeTableName: result.tableName,
        isLoading: false,
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create table";
      setState((s) => ({ ...s, isLoading: false, error: message }));
    }
  }, []);

  const renameTable = useCallback((tableName: string, newAlias: string) => {
    setState((s) => ({
      ...s,
      tables: s.tables.map((t) =>
        t.tableName === tableName ? { ...t, alias: newAlias } : t
      ),
    }));
  }, []);

  const clearData = useCallback(async () => {
    // Drop all tables from DuckDB
    for (const t of state.tables) {
      try { await dropTable(t.tableName); } catch { /* ignore */ }
    }
    setState(initialState);
  }, [state.tables]);

  return (
    <DataContext.Provider
      value={{
        ...state,
        uploadFile,
        removeTable,
        setActiveTable,
        createTable,
        renameTable,
        clearData,
        isDBReady,
        // Computed getters from active table
        tableName: activeTable?.tableName ?? null,
        columns: activeTable?.columns ?? [],
        sampleRows: activeTable?.sampleRows ?? [],
        rowCount: activeTable?.rowCount ?? 0,
        columnCount: activeTable?.columnCount ?? 0,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
