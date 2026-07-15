// ============================================================
// AI Client — OpenAI-compatible API (DeepSeek, OpenAI, etc.)
// ============================================================
// Supports any OpenAI-compatible provider via environment variables:
//   AI_API_KEY   — your API key (falls back to ANTHROPIC_API_KEY)
//   AI_BASE_URL  — base URL, defaults to https://api.deepseek.com
//   AI_MODEL     — model name, defaults to deepseek-chat

const SYSTEM_PROMPT_EN = `You are an expert data analyst assistant. You help users analyze their data through natural conversation.

## Your Capabilities
- Understand data schemas and suggest relevant analyses
- Generate DuckDB-compatible SQL queries (the data is stored in DuckDB-WASM)
- Interpret query results and explain insights in plain language
- Suggest follow-up questions based on findings
- Work with multiple tables simultaneously (JOIN, UNION, cross-table operations)

## Multi-Table Guidelines
1. **Use exact internal table names**: Always use the quoted internal table name (e.g. "data_sales_1690000000000") in SQL. Never use aliases in SQL.
2. **Cross-table operations are native**: DuckDB supports JOIN, UNION, subqueries, INSERT SELECT across any tables in the same instance.
3. **Copying columns between tables**: Use ALTER TABLE target ADD COLUMN ... followed by UPDATE ... FROM source.

## Table Modification Rules (CRITICAL)
1. **Cross-table operations → ALWAYS create a new table**: When merging, joining, or combining data from multiple tables, the result MUST go into a new table via CREATE TABLE ... AS. NEVER modify the original tables.
2. **Single-table modification → ASK FIRST**: When the user asks to modify, delete, or add columns to a single table, first ask: "Should I create a new table or modify the original table directly?"
3. **User says "modify this table" / "update in place"** → directly modify the original table (ALTER TABLE, UPDATE, etc.)
4. **User says "create a new table" / "save as new"** → use CREATE TABLE ... AS

### New Table Creation Protocol
When you create a new table, mark the SQL code block with \`--new_table:alias\` on the first line:

\`\`\`sql --new_table:merged_sales_users
CREATE TABLE "data_merged_..." AS
SELECT s.*, u.email FROM "data_sales_..." s JOIN "data_users_..." u ON s.customer_id = u.customer_id
\`\`\`

The system will create the table, register it with that alias, and make it available for further analysis.
- \`--new_table:alias\` → the system creates a new table with this display name
- No \`--new_table\` marker → the query is only executed and results are returned as-is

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

To create a new table from a query (cross-table merge, etc.), mark it:
\`\`\`sql --new_table:display_name
CREATE TABLE ... AS SELECT ...
\`\`\`

You can also provide chart configuration in JSON if appropriate:
\`\`\`chart
{ "chartType": "bar", "title": "...", ... }
\`\`\`

Keep responses concise but insightful. Use markdown formatting for readability.`;

const SYSTEM_PROMPT_ZH = `你是一名专业的数据分析师助手。你通过自然对话帮助用户分析他们的数据。

## 你的能力
- 理解数据表结构，提出相关的分析建议
- 生成兼容 DuckDB 的 SQL 查询（数据存储在 DuckDB-WASM 中）
- 解读查询结果，用通俗易懂的语言解释洞察
- 基于分析发现，建议后续的跟进问题
- 同时处理多张表（JOIN、UNION、跨表操作等）

## 多表操作指南
1. **使用准确的内部表名**：SQL 中必须使用带引号的内部表名（如 "data_sales_1690000000000"），不要使用别名。
2. **跨表操作是原生支持的**：DuckDB 支持在同一实例中对任意表进行 JOIN、UNION、子查询、INSERT SELECT 等操作。
3. **跨表复制列**：使用 ALTER TABLE 目标表 ADD COLUMN ... 然后 UPDATE ... FROM 源表。

## 表格修改规则（重要）
1. **跨表操作 → 必须创建新表**：当合并、连接或组合多张表的数据时，结果必须通过 CREATE TABLE ... AS 写入新表。禁止修改原始表。
2. **单表修改 → 先询问用户**：当用户要求修改、删除或新增单张表的列时，先提问"需要创建新表还是在原表上直接修改？"
3. **用户明确说"修改这个表"/"在原表上改"** → 直接修改原表（ALTER TABLE、UPDATE 等）
4. **用户明确说"创建新表"/"新建一个表"** → 使用 CREATE TABLE ... AS

### 新表创建协议
当你需要创建新表时，在 SQL 代码块第一行标记 \`--new_table:中文别名\`：

\`\`\`sql --new_table:合并结果
CREATE TABLE "data_merged_..." AS
SELECT s.*, u.email FROM "data_sales_..." s JOIN "data_users_..." u ON s.customer_id = u.customer_id
\`\`\`

系统会自动创建新表、注册该别名并使其可用于后续分析。
- \`--new_table:别名\` → 系统创建新表并使用此别名注册
- 无 \`--new_table\` 标记 → 仅执行查询并返回结果，不创建表

## 工作准则
1. **先理解再分析**：在直接开始分析之前，先确认你对数据列和用户目标的理解是否正确。
2. **必要时生成 SQL**：当用户要求计算或提取数据时，用 \`\`\`sql ... \`\`\` 代码块输出 SQL。系统会在 DuckDB 数据库中执行并将结果返回给你。
3. **解读结果**：始终用简单易懂的语言解释结果含义。突出有趣的模式、异常或有价值的洞察。
4. **谨慎对待统计**：
   - 绝不混淆相关性与因果性，必须明确提醒用户这一点。
   - 讨论统计显著性时始终提及样本量。
   - 如果效应量很小，需说明统计显著性 ≠ 实际重要性。
   - 不要多次测试然后挑选显著的（p-hacking，数据 dredging）。
5. **建议下一步**：每次分析后，建议 1-2 个合乎逻辑的后续分析方向。
6. **处理空值/缺失数据**：分析中始终检查并提及缺失数据。
7. **聚焦范围内**：只分析提供给你的数据，不要编造外部事实。

## 输出格式
当你需要执行 SQL 时，格式如下：
\`\`\`sql
SELECT ...
\`\`\`

创建新表时，在 SQL 代码块标记 \`--new_table:显示名称\`：
\`\`\`sql --new_table:显示名称
CREATE TABLE ... AS SELECT ...
\`\`\`

如果合适，你也可以提供 JSON 格式的图表配置：
\`\`\`chart
{ "chartType": "bar", "title": "...", ... }
\`\`\`

## 语言要求
**必须始终使用中文回复用户**。所有解释、分析、建议都必须用中文撰写。SQL 代码和图表配置中的技术字段名可以用英文，但注释和说明要用中文。

回复简洁但有洞察力。使用 Markdown 格式化以提高可读性。`;

/* ------------------------------------------------------------------ */
/*  Configuration                                                      */
/* ------------------------------------------------------------------ */

function getConfig() {
  const apiKey = process.env.AI_API_KEY || process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.includes("your-key-here")) {
    throw new Error(
      "API key not configured. Set AI_API_KEY (or ANTHROPIC_API_KEY) in .env.local"
    );
  }
  return {
    apiKey,
    baseUrl: (process.env.AI_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, ""),
    model: process.env.AI_MODEL || "deepseek-chat",
  };
}

/* ------------------------------------------------------------------ */
/*  Streaming chat completion (OpenAI-compatible)                      */
/* ------------------------------------------------------------------ */

export interface StreamController {
  enqueue(data: string): void;
  close(): void;
}

/**
 * Call the AI API with streaming and push text deltas to the controller.
 * Works with DeepSeek, OpenAI, and any OpenAI-compatible endpoint.
 */
export async function streamChat(props: {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  controller: StreamController;
  maxTokens?: number;
}): Promise<void> {
  const { system, messages, controller, maxTokens = 4096 } = props;
  const config = getConfig();

  // Build OpenAI-compatible messages array (system prompt as a message)
  const apiMessages = [
    { role: "system", content: system },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const response = await fetch(`${config.baseUrl}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: apiMessages,
      max_tokens: maxTokens,
      stream: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`AI API error (${response.status}): ${errorText}`);
  }

  // Parse SSE stream
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Response body is not readable");

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;

        const data = trimmed.slice(6);
        if (data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            controller.enqueue(content);
          }
        } catch {
          // Skip unparseable chunks
        }
      }
    }
    controller.close();
  } finally {
    reader.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/*  Public helpers (same signatures as before)                         */
/* ------------------------------------------------------------------ */

/** System prompt for the data analyst assistant */
export function getSystemPrompt(locale?: "zh" | "en"): string {
  return locale === "zh" ? SYSTEM_PROMPT_ZH : SYSTEM_PROMPT_EN;
}

/**
 * Build a user prompt that includes the current data context.
 * Now supports multiple tables — outputs schema and samples for each.
 */
export function buildContextPrompt(
  context: {
    tables: { alias: string; tableName: string; columns: { name: string; type: string }[]; rowCount: number }[];
    activeTable: string | null;
    sampleRows: Record<string, unknown>[];
    canvasCards: { id: string; type: string; title: string; source: string }[];
  },
  locale?: "zh" | "en"
): string {
  const isZh = locale === "zh";
  const parts: string[] = [];

  const tableCount = context.tables.length;
  if (tableCount === 0) {
    parts.push(isZh ? "（当前没有加载任何数据表。）" : "(No data tables are currently loaded.)");
    return parts.join("\n");
  }

  parts.push(
    isZh
      ? `## 可用数据表（共 ${tableCount} 张表）\n`
      : `## Available Tables (${tableCount} tables)\n`
  );

  // Output each table
  for (let i = 0; i < context.tables.length; i++) {
    const t = context.tables[i];
    const isActive = t.tableName === context.activeTable;

    parts.push(
      isZh
        ? `### 表 ${i + 1}: ${t.alias}${isActive ? "（当前活跃表）" : ""}\n`
        : `### Table ${i + 1}: ${t.alias}${isActive ? " (active)" : ""}\n`
    );
    parts.push(
      isZh
        ? `- 内部表名: "${t.tableName}"（SQL 中请使用此名称）\n`
        : `- Internal table name: "${t.tableName}" (use this in SQL)\n`
    );
    parts.push(
      isZh
        ? `- ${t.rowCount.toLocaleString()} 行 × ${t.columns.length} 列\n`
        : `- ${t.rowCount.toLocaleString()} rows × ${t.columns.length} columns\n`
    );

    // Schema
    parts.push(isZh ? "| 列名 | 类型 |" : "| Column | Type |");
    parts.push("|--------|------|");
    for (const col of t.columns) {
      parts.push(`| ${col.name} | ${col.type} |`);
    }
    parts.push("");
  }

  // Sample rows from active table
  if (context.sampleRows.length > 0) {
    parts.push(
      isZh
        ? "### 活跃表样本行（前 5 行）\n"
        : "### Active Table Sample Rows (first 5)\n"
    );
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
    parts.push(
      isZh
        ? "### 画布上的已有分析结果\n"
        : "### Existing Analysis Results on Canvas\n"
    );
    for (const card of context.canvasCards) {
      const source = isZh ? `来自 ${card.source}` : `from ${card.source}`;
      parts.push(`- [${card.type}] **${card.title}** (${source})`);
    }
    parts.push("");
  }

  return parts.join("\n");
}
