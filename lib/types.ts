// ============================================================
// Shared TypeScript types for the AI Data Analyzer
// ============================================================

/** Column metadata extracted from uploaded data */
export interface ColumnMeta {
  name: string;
  type: 'numeric' | 'text' | 'date' | 'boolean' | 'unknown';
  nullable: boolean;
  /** Count of distinct values (null if not yet computed) */
  distinctCount?: number;
  /** Fraction of rows that are NULL (0-1) */
  nullRate?: number;
}

/** A single row of sample data */
export type SampleRow = Record<string, unknown>;

/** One loaded dataset (table) in DuckDB */
export interface Dataset {
  /** DuckDB internal table name, e.g. "data_sales_1690000000000" */
  tableName: string;
  /** User-facing display name, e.g. "sales" */
  alias: string;
  columns: ColumnMeta[];
  sampleRows: SampleRow[];
  rowCount: number;
  columnCount: number;
}

/** Data source state — supports multiple loaded tables */
export interface DataState {
  tables: Dataset[];
  activeTableName: string | null;
  isLoading: boolean;
  error: string | null;
}

/** The type of a result card on the canvas */
export type CardType = 'chart' | 'table' | 'text';

/** A single card on the canvas */
export interface CanvasCard {
  id: string;
  type: CardType;
  /** Which tool / source produced this card */
  source: string;
  /** The raw data backing this card (table rows, chart config, or markdown string) */
  data: unknown;
  /** User-visible title */
  title: string;
  /** ISO timestamp */
  createdAt: string;
  /** Position in the grid */
  position: number;
}

/** Configuration for an ECharts chart */
export interface ChartConfig {
  chartType: 'bar' | 'line' | 'scatter' | 'pie' | 'heatmap' | 'boxplot';
  title: string;
  xAxis: { name: string; data: string[] };
  yAxis: { name: string; data?: string[] };
  series: {
    name: string;
    type: string;
    data: (number | [number, number] | [number, number, number])[];
  }[];
  /** Optional markdown insight text to display below the chart */
  insight?: string;
  /** Aspect ratio (width/height) for responsive display. Card uses CSS aspect-ratio. */
  aspectRatio?: number;
  /** ECharts theme name. Defaults to "brutalist" if omitted. */
  template?: string;
}

/** A message in the chat conversation */
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  /** SQL code extracted from assistant response (if any) */
  sql?: string;
  /** Chart config embedded in the response (if any) */
  chartConfig?: ChartConfig;
  /** ISO timestamp */
  createdAt: string;
}

/** Context sent to Claude API for every chat request */
export interface ChatContext {
  tables: { alias: string; tableName: string; columns: { name: string; type: string }[]; rowCount: number }[];
  activeTable: string | null;
  sampleRows: SampleRow[];
  canvasCards: { id: string; type: string; title: string; source: string }[];
}

/** Available basic analysis tools */
export type BasicTool =
  | 'stat-summary'
  | 'period-compare'
  | 'top-bottom'
  | 'proportion'
  | 'group-aggregate';

/** Available advanced analysis tools (Tier 2) */
export type AdvancedTool =
  | 'correlation'
  | 'histogram'
  | 'boxplot'
  | 'scatter-fit'
  | 'timeseries'
  | 'iqr-outliers'
  | 'zscore-outliers';

/** Available business templates (Tier 3) */
export type BusinessTemplate =
  | 'rfm'
  | 'cohort-retention'
  | 'funnel'
  | 'pareto'
  | 'time-decomposition';
