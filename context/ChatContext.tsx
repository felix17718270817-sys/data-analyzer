"use client";

// ============================================================
// ChatContext — conversation state + streaming
// ============================================================
import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";
import { useLocale } from "@/context/LocaleContext";
import { useData } from "@/context/DataContext";
import type { ChatMessage, ChatContext as ChatContextType } from "@/lib/types";

interface ChatContextValue {
  messages: ChatMessage[];
  isStreaming: boolean;
  sendMessage: (text: string, context?: ChatContextType) => Promise<void>;
  clearMessages: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

let msgIdCounter = 0;
function nextMsgId(): string {
  msgIdCounter++;
  return `msg_${Date.now()}_${msgIdCounter}`;
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const { locale, t } = useLocale();
  const { createTable } = useData();

  const sendMessage = useCallback(
    async (
      text: string,
      context?: ChatContextType
    ) => {
      // Add user message
      const userMsg: ChatMessage = {
        id: nextMsgId(),
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      // Create assistant placeholder
      const assistantId = nextMsgId();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              ...messages.map((m) => ({ role: m.role, content: m.content })),
              { role: "user", content: text },
            ],
            context: context ?? {
              tables: [],
              activeTable: null,
              sampleRows: [],
              canvasCards: [],
            },
            locale,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Chat API error: ${response.status}`);
        }

        // Stream the response
        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response stream");

        const decoder = new TextDecoder();
        let fullContent = "";
        let sqlCode: string | undefined;
        let chartConfigRaw: string | undefined;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const json = line.slice(6).trim();
              if (json === "[DONE]") continue;
              try {
                const parsed = JSON.parse(json);
                if (parsed.type === "text") {
                  fullContent += parsed.content;
                } else if (parsed.type === "sql") {
                  sqlCode = parsed.content;
                } else if (parsed.type === "chart") {
                  chartConfigRaw = parsed.content;
                }
              } catch {
                // Partial chunk, ignore
              }
            }
          }

          // Update the assistant message progressively
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: fullContent, sql: sqlCode }
                : m
            )
          );
        }

        // Final update
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: fullContent, sql: sqlCode }
              : m
          )
        );

        // Parse --new_table:alias SQL blocks from the response and create tables
        const newTableRegex = /```sql\s+--new_table:(\S+)\s*\n([\s\S]*?)```/g;
        let match;
        const createdTables: string[] = [];
        const failedTables: string[] = [];

        while ((match = newTableRegex.exec(fullContent)) !== null) {
          const alias = match[1];
          const sql = match[2].trim();
          try {
            await createTable(alias, sql);
            createdTables.push(alias);
          } catch (e) {
            const errMsg = e instanceof Error ? e.message : "Unknown error";
            failedTables.push(`${alias}: ${errMsg}`);
          }
        }

        // Append notification messages for created/failed tables
        if (createdTables.length > 0 || failedTables.length > 0) {
          const notificationId = nextMsgId();
          let notificationContent = "";
          if (createdTables.length > 0) {
            notificationContent += t("chat.messages.tableCreated", {
              aliases: createdTables.join(", "),
            });
          }
          if (failedTables.length > 0) {
            if (notificationContent) notificationContent += "\n";
            notificationContent += t("chat.messages.tableCreateFailed", {
              details: failedTables.join("; "),
            });
          }
          setMessages((prev) => [
            ...prev,
            {
              id: notificationId,
              role: "assistant",
              content: notificationContent,
              createdAt: new Date().toISOString(),
            },
          ]);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          // User cancelled
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: m.content || t("chat.messages.cancelled") } : m
            )
          );
        } else {
          const message = err instanceof Error ? err.message : "Chat error";
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: t("chat.messages.error", { message }) }
                : m
            )
          );
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [messages, t]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return (
    <ChatContext.Provider value={{ messages, isStreaming, sendMessage, clearMessages }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
