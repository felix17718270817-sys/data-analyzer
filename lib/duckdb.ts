"use client";

// ============================================================
// DuckDB-WASM Client — browser-side SQL engine
// ============================================================
import * as duckdb from "@duckdb/duckdb-wasm";
import type { ColumnMeta, SampleRow } from "./types";

let db: duckdb.AsyncDuckDB | null = null;
let conn: duckdb.AsyncDuckDBConnection | null = null;

/** Initialize DuckDB-WASM (call once). Uses files from public/duckdb/. */
export async function initDuckDB(): Promise<void> {
  if (db) return;

  const bundles: duckdb.DuckDBBundles = {
    mvp: {
      mainModule: "/duckdb/duckdb-mvp.wasm",
      mainWorker: "/duckdb/duckdb-browser-mvp.worker.js",
    },
    eh: {
      mainModule: "/duckdb/duckdb-eh.wasm",
      mainWorker: "/duckdb/duckdb-browser-eh.worker.js",
    },
  };

  const bundle = await duckdb.selectBundle(bundles);
  const worker = new Worker(bundle.mainWorker!);
  const logger = new duckdb.ConsoleLogger();
  db = new duckdb.AsyncDuckDB(logger, worker);
  await db.instantiate(bundle.mainModule);
  conn = await db.connect();
}

function getConn(): duckdb.AsyncDuckDBConnection {
  if (!conn) throw new Error("DuckDB not initialized. Call initDuckDB() first.");
  return conn;
}

function getDB(): duckdb.AsyncDuckDB {
  if (!db) throw new Error("DuckDB not initialized. Call initDuckDB() first.");
  return db;
}

/** Register a CSV file and create a table. Returns table metadata. */
export async function registerCSV(
  fileName: string,
  csvContent: string
): Promise<{
  tableName: string;
  columns: ColumnMeta[];
  sampleRows: SampleRow[];
  rowCount: number;
  columnCount: number;
}> {
  const connection = getConn();
  const ddb = getDB();

  // Sanitize table name
  const baseName = fileName.replace(/\.csv$/i, "").replace(/[^a-zA-Z0-9_]/g, "_");
  const tableName = `data_${baseName}_${Date.now()}`;

  // Register the file in DuckDB's virtual file system
  await ddb.registerFileText(fileName, csvContent);

  // Use all_varchar=true for initial load to avoid CAST errors on mixed types
  await connection.query(
    `CREATE TABLE "${tableName}" AS SELECT * FROM read_csv_auto('${fileName}', header=true, all_varchar=true)`
  );

  // Row count
  const countResult = await connection.query(
    `SELECT count(*)::INTEGER AS cnt FROM "${tableName}"`
  );
  const rowCount = Number(countResult.getChild("cnt")?.get(0) ?? 0);

  // Column metadata via DESCRIBE
  const descResult = await connection.query(`DESCRIBE "${tableName}"`);
  const colNames: string[] = [];
  const colTypes: string[] = [];
  const nameChild = descResult.getChild("column_name");
  const typeChild = descResult.getChild("column_type");
  if (nameChild && typeChild) {
    for (let i = 0; i < descResult.numRows; i++) {
      colNames.push(String(nameChild.get(i) ?? ""));
      colTypes.push(String(typeChild.get(i) ?? ""));
    }
  }

  const columns: ColumnMeta[] = colNames.map((name, i) => ({
    name,
    type: inferRawType(colTypes[i]),
    nullable: true,
  }));

  // Sample rows
  const sampleResult = await connection.query(
    `SELECT * FROM "${tableName}" LIMIT 100`
  );
  const sampleRows = arrowToRows(sampleResult);

  // Per-column stats: null rate & distinct count
  for (const col of columns) {
    const safeName = `"${col.name}"`;
    const nResult = await connection.query(
      `SELECT count(*)::INTEGER AS total, count(${safeName})::INTEGER AS non_null FROM "${tableName}"`
    );
    const total = Number(nResult.getChild("total")?.get(0) ?? 1);
    const nonNull = Number(nResult.getChild("non_null")?.get(0) ?? 0);
    col.nullRate = (total - nonNull) / total;

    const dResult = await connection.query(
      `SELECT count(DISTINCT ${safeName})::INTEGER AS dc FROM "${tableName}"`
    );
    col.distinctCount = Number(dResult.getChild("dc")?.get(0) ?? 0);
  }

  // Refine column types by sampling actual data values
  const refinedColumns = refineColumnTypes(columns, sampleRows);

  // Clean up registered file
  await ddb.dropFile(fileName);

  return {
    tableName,
    columns: refinedColumns,
    sampleRows,
    rowCount,
    columnCount: refinedColumns.length,
  };
}

/** Register a file in DuckDB's virtual file system */
export async function registerFileText(fileName: string, content: string): Promise<void> {
  const ddb = getDB();
  await ddb.registerFileText(fileName, content);
}

/** Drop a file from DuckDB's virtual file system */
export async function dropFile(fileName: string): Promise<void> {
  const ddb = getDB();
  await ddb.dropFile(fileName);
}

/** Execute a SQL query and return rows as plain objects */
export async function query(sql: string): Promise<SampleRow[]> {
  const connection = getConn();
  const result = await connection.query(sql);
  return arrowToRows(result);
}

/** Export an entire table as a CSV string with headers */
export async function exportTableToCSV(tableName: string): Promise<string> {
  const connection = getConn();
  const result = await connection.query(`SELECT * FROM "${tableName}"`);

  const colNames = result.schema.fields.map((f) => f.name);
  const rows: string[][] = [];

  for (let i = 0; i < result.numRows; i++) {
    const row: string[] = [];
    for (const col of colNames) {
      const child = result.getChild(col);
      const val = child ? child.get(i) : null;
      if (val === null || val === undefined) {
        row.push("");
      } else {
        row.push(String(val));
      }
    }
    rows.push(row);
  }

  const csvContent = [colNames, ...rows]
    .map((r) =>
      r
        .map((cell) => {
          const str = String(cell);
          if (str.includes(",") || str.includes('"') || str.includes("\n")) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        })
        .join(",")
    )
    .join("\n");

  return csvContent;
}

/** Execute SQL and return the raw Arrow table */
export async function queryArrow(sql: string) {
  const connection = getConn();
  return connection.query(sql);
}

/** Close DuckDB */
export async function closeDuckDB(): Promise<void> {
  if (conn) {
    await conn.close();
    conn = null;
  }
  if (db) {
    await db.terminate();
    db = null;
  }
}

/** Drop a table from DuckDB by name */
export async function dropTable(tableName: string): Promise<void> {
  const connection = getConn();
  await connection.query(`DROP TABLE IF EXISTS "${tableName}"`);
}

/** Create a new table from a SQL query result and return its metadata */
export async function createTableFromSQL(
  alias: string,
  sql: string
): Promise<{
  tableName: string;
  alias: string;
  columns: ColumnMeta[];
  sampleRows: SampleRow[];
  rowCount: number;
  columnCount: number;
}> {
  const connection = getConn();

  // Generate unique internal table name
  const safeAlias = alias.replace(/[^a-zA-Z0-9_一-鿿]/g, "_");
  const tableName = `data_${safeAlias}_${Date.now()}`;

  await connection.query(`CREATE TABLE "${tableName}" AS ${sql}`);

  // Row count
  const countResult = await connection.query(
    `SELECT count(*)::INTEGER AS cnt FROM "${tableName}"`
  );
  const rowCount = Number(countResult.getChild("cnt")?.get(0) ?? 0);

  // Column metadata via DESCRIBE
  const descResult = await connection.query(`DESCRIBE "${tableName}"`);
  const colNames: string[] = [];
  const colTypes: string[] = [];
  const nameChild = descResult.getChild("column_name");
  const typeChild = descResult.getChild("column_type");
  if (nameChild && typeChild) {
    for (let i = 0; i < descResult.numRows; i++) {
      colNames.push(String(nameChild.get(i) ?? ""));
      colTypes.push(String(typeChild.get(i) ?? ""));
    }
  }

  const columns: ColumnMeta[] = colNames.map((name, i) => ({
    name,
    type: inferRawType(colTypes[i]),
    nullable: true,
  }));

  // Sample rows
  const sampleResult = await connection.query(
    `SELECT * FROM "${tableName}" LIMIT 100`
  );
  const sampleRows = arrowToRows(sampleResult);

  // Per-column stats
  for (const col of columns) {
    const safeName = `"${col.name}"`;
    const nResult = await connection.query(
      `SELECT count(*)::INTEGER AS total, count(${safeName})::INTEGER AS non_null FROM "${tableName}"`
    );
    const total = Number(nResult.getChild("total")?.get(0) ?? 1);
    const nonNull = Number(nResult.getChild("non_null")?.get(0) ?? 0);
    col.nullRate = (total - nonNull) / total;

    const dResult = await connection.query(
      `SELECT count(DISTINCT ${safeName})::INTEGER AS dc FROM "${tableName}"`
    );
    col.distinctCount = Number(dResult.getChild("dc")?.get(0) ?? 0);
  }

  const refinedColumns = refineColumnTypes(columns, sampleRows);

  return {
    tableName,
    alias,
    columns: refinedColumns,
    sampleRows,
    rowCount,
    columnCount: refinedColumns.length,
  };
}

// ---- Helpers ----

function inferRawType(rawType: string): ColumnMeta["type"] {
  const t = rawType.toLowerCase();
  if (/(int|float|double|decimal|numeric|real|hugeint|smallint|tinyint|bigint|ubigint|u?integer)/.test(t))
    return "numeric";
  if (/(date|time|timestamp|interval)/.test(t)) return "date";
  if (/(bool)/.test(t)) return "boolean";
  return "text";
}

function refineColumnTypes(columns: ColumnMeta[], sampleRows: SampleRow[]): ColumnMeta[] {
  return columns.map((col) => {
    if (col.type !== "text") return col;

    const values = sampleRows.map((r) => r[col.name]).filter((v) => v !== null && v !== undefined && String(v).trim() !== "");
    if (values.length === 0) return col;

    let numeric = 0;
    let date = 0;
    let bool = 0;
    for (const v of values) {
      const s = String(v).trim();
      if (/^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s)) numeric++;
      if (/^\d{4}-\d{2}-\d{2}/.test(s) || /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(s)) date++;
      if (/^(true|false|yes|no|0|1)$/i.test(s)) bool++;
    }
    const total = values.length;
    if (numeric / total > 0.8) return { ...col, type: "numeric" };
    if (date / total > 0.8) return { ...col, type: "date" };
    if (bool / total > 0.8) return { ...col, type: "boolean" };
    return col;
  });
}

function arrowToRows(table: {
  numRows: number;
  schema: { fields: { name: string }[] };
  getChild(name: string): { get(index: number): unknown } | null;
}): SampleRow[] {
  const rows: SampleRow[] = [];
  const colNames = table.schema.fields.map((f) => f.name);

  for (let i = 0; i < table.numRows; i++) {
    const row: SampleRow = {};
    for (const col of colNames) {
      const child = table.getChild(col);
      if (child) {
        const val = child.get(i);
        row[col] = typeof val === "bigint" ? Number(val) : val;
      } else {
        row[col] = null;
      }
    }
    rows.push(row);
  }
  return rows;
}
