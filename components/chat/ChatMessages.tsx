"use client";

// ============================================================
// ChatMessages — renders chat message list with markdown,
// SQL blocks, and inline chart placeholders
// ============================================================
import { useChat } from "@/context/ChatContext";
import { useLocale } from "@/context/LocaleContext";
import { useRef, useEffect } from "react";

export default function ChatMessages() {
  const { messages, isStreaming } = useChat();
  const { t } = useLocale();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-center p-4">
        <p className="text-xs text-muted-foreground font-mono">
          {t("chat.messages.empty")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div
            className={`max-w-[85%] border-2 border-black px-3 py-2 text-sm ${
              msg.role === "user"
                ? "bg-black text-white"
                : "bg-card text-foreground"
            }`}
          >
            {/* Message content */}
            <div className="whitespace-pre-wrap break-words">
              {msg.content || (isStreaming && msg.role === "assistant" ? t("chat.messages.thinking") : "")}
            </div>

            {/* SQL block */}
            {msg.sql && (
              <details className="mt-2">
                <summary className="text-xs text-accent cursor-pointer font-mono font-bold">
                  {t("chat.messages.showSql")}
                </summary>
                <pre className="mt-1 p-2 bg-black text-accent text-xs overflow-x-auto border-2 border-black">
                  <code>{msg.sql}</code>
                </pre>
              </details>
            )}

            {/* Timestamp */}
            <div className={`text-xs mt-1 font-mono ${msg.role === "user" ? "text-muted" : "text-muted-foreground"}`}>
              {new Date(msg.createdAt).toLocaleTimeString()}
            </div>
          </div>
        </div>
      ))}

      {/* Streaming indicator */}
      {isStreaming && messages[messages.length - 1]?.role === "assistant" && !messages[messages.length - 1]?.content && (
        <div className="flex justify-start">
          <div className="bg-card border-2 border-black px-3 py-2">
            <span className="text-foreground font-mono font-bold text-sm">{t("chat.messages.streaming")}</span>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
