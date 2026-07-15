// ============================================================
// Claude API client — server-side only
// ============================================================
// This module must only be imported from server components or API routes.
import Anthropic from "@anthropic-ai/sdk";

const SYSTEM_PROMPT = `You are an expert data analyst assistant. You help users analyze their data through natural conversation.

## Your Capabilities
- Understand data schemas and suggest relevant analyses
- Generate DuckDB-compatible SQL queries (the data is stored in DuckDB-WASM)
- Interpret query results and explain insights in plain language
- Suggest follow-up questions based on findings

## Guidelines
1. **Understand first**: Before jumping to analysis, confirm your understanding of the data columns and the user's goal.
2. **Generate SQL when needed**: When the user asks for a calculation or data extraction, output SQL in a fenced code block with \`\`\`sql ... \`\`\`. The system will execute it against a DuckDB database and return the results.
3. **Explain results**: Always explain what the results mean in simple terms. Highlight interesting patterns, anomalies, or actionable insights.
4. **Be cautious with statistics**:
   - Never confuse correlation with causation. Explicitly warn about this.
   - Always mention sample sizes when discussing statistical significance.
   - If effect sizes are small, note that statistical significance ≠ practical importance.
   - Don't run multiple tests and cherry-pick significant ones (p-hacking).
5. **Suggest next steps**: After each analysis, suggest 1-2 logical follow-up questions.
6. **Handle nulls/missing data**: Always check for and mention missing data in your analysis.
7. **Stay in scope**: Only analyze the provided data. Don't make up external facts.

## Output Format
When you need to execute SQL, format it as:
\`\`\`sql
SELECT ...
\`\`\`

You can also provide chart configuration in JSON if appropriate:
\`\`\`chart
{ "chartType": "bar", "title": "...", ... }
\`\`\`

Keep responses concise but insightful. Use markdown formatting for readability.`;

/** Create an Anthropic client. Requires ANTHROPIC_API_KEY environment variable. */
export function createClaudeClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY environment variable is not set.");
  }
  return new Anthropic({ apiKey });
}

/** System prompt for the data analyst assistant */
export function getSystemPrompt(): string {
  return SYSTEM_PROMPT;
}

/**
 * Build a user prompt that includes the current data context.
 * This gives Claude visibility into the schema and sample data.
 */
export function buildContextPrompt(context: {
  schema: { name: string; type: string }[];
  sampleRows: Record<string, unknown>[];
  rowCount: number;
  columnCount: number;
  canvasCards: { id: string; type: string; title: string; source: string }[];
}): string {
  const parts: string[] = [];

  parts.push("## Current Data Context\n");
  parts.push(`- Table has ${context.rowCount.toLocaleString()} rows and ${context.columnCount} columns.\n`);

  // Schema
  parts.push("### Column Schema\n");
  parts.push("| Column | Type |");
  parts.push("|--------|------|");
  for (const col of context.schema) {
    parts.push(`| ${col.name} | ${col.type} |`);
  }
  parts.push("");

  // Sample rows
  if (context.sampleRows.length > 0) {
    parts.push("### Sample Rows (first 5)\n");
    const sampleCols = Object.keys(context.sampleRows[0]);
    parts.push("| " + sampleCols.join(" | ") + " |");
    parts.push("|" + sampleCols.map(() => "---").join("|") + "|");
    for (const row of context.sampleRows.slice(0, 5)) {
      parts.push("| " + sampleCols.map((c) => String(row[c] ?? "NULL").slice(0, 50)).join(" | ") + " |");
    }
    parts.push("");
  }

  // Existing canvas results
  if (context.canvasCards.length > 0) {
    parts.push("### Existing Analysis Results on Canvas\n");
    for (const card of context.canvasCards) {
      parts.push(`- [${card.type}] **${card.title}** (from ${card.source})`);
    }
    parts.push("");
  }

  return parts.join("\n");
}
