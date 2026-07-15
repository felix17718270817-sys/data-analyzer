// ============================================================
// Auto Report API — generates data quality report on upload
// POST /api/report
// ============================================================
import { NextRequest } from "next/server";
import { streamChat } from "@/lib/ai";

const REPORT_SYSTEM_PROMPT_EN = `You are a data quality analyst. Your job is to generate a comprehensive data quality report for a newly uploaded CSV dataset.

## Report Structure

Generate the following sections in order:

### 1. Dataset Overview
- Number of rows and columns
- Brief summary of what the dataset appears to contain
- Overall data quality assessment (Excellent / Good / Needs Attention / Poor)

### 2. Column Analysis
For EACH column, provide:
- Column name
- Detected data type (numeric, text, date, boolean)
- Null rate and assessment (OK if <5%, Warning if 5-20%, Critical if >20%)
- Distinct count vs total rows
- For numeric columns: any notable skewness, outliers, or unusual distributions
- For text columns: cardinality assessment (high/low cardinality)
- Flag 🚩 columns that deserve special attention ("stories worth telling")

### 3. Data Quality Issues
- Missing data patterns (columns with high null rates, any patterns in missingness)
- Potential data type mismatches
- Duplicate row estimate
- Any suspicious values (e.g., negative ages, future dates)

### 4. Recommended Next Steps
- 3-5 specific, actionable analysis suggestions based on the actual column content
- For each suggestion, explain WHY it would be valuable
- Prioritize: start with the most interesting/revealing analyses

## Tone
- Professional but conversational
- Use emoji sparingly for section markers
- Be honest about data quality — don't sugarcoat issues
- If the data looks clean, say so and explain why

Format your response in Markdown. Use tables where appropriate for column-level details.`;

const REPORT_SYSTEM_PROMPT_ZH = `你是一名数据质量分析师。你的任务是为新上传的 CSV 数据集生成一份全面的数据质量报告。

## 报告结构

按以下顺序生成各部分：

### 1. 数据集概览
- 行数和列数
- 对数据集内容的简要概述
- 整体数据质量评估（优秀 / 良好 / 需关注 / 较差）

### 2. 列分析
对每一列，提供：
- 列名
- 检测到的数据类型（数值、文本、日期、布尔）
- 空值率及评估（<5% 正常，5-20% 警告，>20% 严重）
- 唯一值数量 vs 总行数
- 数值列：是否有明显的偏斜、异常值或不寻常的分布
- 文本列：基数评估（高/低基数）
- 用 🚩 标记值得特别关注的列（"有故事可讲"的列）

### 3. 数据质量问题
- 缺失数据模式（高空值率的列，缺失规律）
- 潜在的数据类型不匹配
- 重复行估算
- 任何可疑值（如负数年龄、未来日期等）

### 4. 后续分析建议
- 基于实际列内容，给出 3-5 条具体、可操作的分析建议
- 对每条建议，解释为什么值得做
- 按优先级排序：从最有趣/最有洞察力的分析开始

## 语气
- 专业但亲切自然
- 适度使用 emoji 作为段落标记
- 诚实面对数据质量 — 不要粉饰问题
- 如果数据确实干净，直接说明并解释原因

使用 Markdown 格式输出。在列级详情处适当使用表格。`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { schema, sampleRows, rowCount, columnCount, columnStats, locale } = body as {
      schema: { name: string; type: string }[];
      sampleRows: Record<string, unknown>[];
      rowCount: number;
      columnCount: number;
      columnStats: Record<string, { nullRate: number; distinctCount: number }>;
      locale?: "zh" | "en";
    };

    const isZh = locale === "zh";
    const systemPrompt = isZh ? REPORT_SYSTEM_PROMPT_ZH : REPORT_SYSTEM_PROMPT_EN;

    if (!schema || !Array.isArray(schema) || schema.length === 0) {
      return Response.json(
        { error: isZh ? "缺少数据结构（Schema）信息" : "Schema is required" },
        { status: 400 }
      );
    }

    // Build data summary
    const dataSummary = buildDataSummary(schema, sampleRows, rowCount, columnCount, columnStats, isZh);

    // Create SSE streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(webStreamController) {
        try {
          await streamChat({
            system: systemPrompt,
            messages: [
              {
                role: "user",
                content: isZh
                  ? `请为以下数据集生成数据质量报告：\n\n${dataSummary}`
                  : `Please generate a data quality report for the following dataset:\n\n${dataSummary}`,
              },
            ],
            controller: {
              enqueue(text: string) {
                const data = JSON.stringify({ type: "text", content: text });
                webStreamController.enqueue(encoder.encode(`data: ${data}\n\n`));
              },
              close() {
                try {
                  webStreamController.enqueue(encoder.encode("data: [DONE]\n\n"));
                  webStreamController.close();
                } catch {
                  // Controller may already be closed — ignore
                }
              },
            },
          });
        } catch (err) {
          console.error("Report stream error:", err);
          const errorData = JSON.stringify({
            type: "error",
            content: err instanceof Error
              ? err.message
              : isZh
                ? "报告生成失败"
                : "Report generation failed",
          });
          webStreamController.enqueue(encoder.encode(`data: ${errorData}\n\n`));
          webStreamController.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("Report API error:", err);
    // Note: at this level we don't know the locale since body parsing may have failed.
    // Use a generic technical message; the frontend will translate.
    const message = err instanceof Error ? err.message : "Internal server error";
    return Response.json({ error: message }, { status: 500 });
  }
}

function buildDataSummary(
  schema: { name: string; type: string }[],
  sampleRows: Record<string, unknown>[],
  rowCount: number,
  columnCount: number,
  columnStats: Record<string, { nullRate: number; distinctCount: number }>,
  isZh: boolean
): string {
  const lines: string[] = [];

  lines.push(isZh ? `## 数据集摘要\n` : `## Dataset Summary\n`);
  lines.push(
    isZh
      ? `- ${rowCount.toLocaleString()} 行 × ${columnCount} 列\n`
      : `- ${rowCount.toLocaleString()} rows × ${columnCount} columns\n`
  );

  lines.push(isZh ? `### 列结构\n` : `### Column Schema\n`);
  if (isZh) {
    lines.push(`| # | 列名 | 类型 | 空值率 | 唯一值数 |`);
  } else {
    lines.push(`| # | Column | Type | Null Rate | Distinct Values |`);
  }
  lines.push(`|---|--------|------|-----------|-----------------|`);
  schema.forEach((col, i) => {
    const stats = columnStats[col.name] || { nullRate: 0, distinctCount: 0 };
    const nullPct = (stats.nullRate * 100).toFixed(1) + "%";
    lines.push(`| ${i + 1} | ${col.name} | ${col.type} | ${nullPct} | ${stats.distinctCount.toLocaleString()} |`);
  });

  if (isZh) {
    lines.push(`\n### 样本行（共 ${rowCount.toLocaleString()} 行，显示前 10 行）\n`);
  } else {
    lines.push(`\n### Sample Rows (first 10 of ${rowCount.toLocaleString()})\n`);
  }
  if (sampleRows.length > 0) {
    const sampleCols = Object.keys(sampleRows[0]);
    const displayCols = sampleCols.slice(0, 8);
    lines.push(`| ${displayCols.join(" | ")} |`);
    lines.push(`|${displayCols.map(() => "---").join("|")}|`);
    for (const row of sampleRows.slice(0, 10)) {
      lines.push(
        `| ${displayCols.map((c) => String(row[c] ?? "NULL").slice(0, 40).replace(/\|/g, "\\|")).join(" | ")} |`
      );
    }
  }

  return lines.join("\n");
}
