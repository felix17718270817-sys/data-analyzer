// ============================================================
// Chat API — streaming AI proxy (OpenAI-compatible)
// POST /api/chat
// ============================================================
import { NextRequest } from "next/server";
import { streamChat, getSystemPrompt, buildContextPrompt } from "@/lib/ai";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, context, locale } = body as {
      messages: { role: "user" | "assistant"; content: string }[];
      context?: {
        tables: { alias: string; tableName: string; columns: { name: string; type: string }[]; rowCount: number }[];
        activeTable: string | null;
        sampleRows: Record<string, unknown>[];
        canvasCards: { id: string; type: string; title: string; source: string }[];
      };
      locale?: "zh" | "en";
    };

    const isZh = locale === "zh";

    if (!messages || !Array.isArray(messages)) {
      return Response.json(
        { error: isZh ? "缺少消息数组（messages）" : "messages array is required" },
        { status: 400 }
      );
    }

    // Build system prompt with data context (if provided)
    const contextInfo = context ? buildContextPrompt(context, locale) : "";
    const systemPrompt = getSystemPrompt(locale) + (contextInfo ? "\n\n" + contextInfo : "");

    // Filter and normalize messages
    const aiMessages = messages
      .filter((m) => m.content?.trim())
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    if (aiMessages.length === 0) {
      return Response.json(
        { error: isZh ? "没有有效的消息内容" : "No valid messages" },
        { status: 400 }
      );
    }

    // Create SSE streaming response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(webStreamController) {
        try {
          await streamChat({
            system: systemPrompt,
            messages: aiMessages,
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
          console.error("Chat stream error:", err);
          const errorData = JSON.stringify({
            type: "error",
            content: err instanceof Error
              ? err.message
              : isZh
                ? "数据流传输错误"
                : "Stream error",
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
    console.error("Chat API error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return Response.json({ error: message }, { status: 500 });
  }
}
