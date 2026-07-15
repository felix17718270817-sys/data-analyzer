"use client";

// ============================================================
// ChatInput — text input + send button for chat
// ============================================================
import { useState, useRef, type KeyboardEvent } from "react";
import { useChat } from "@/context/ChatContext";
import { useLocale } from "@/context/LocaleContext";

interface ChatInputProps {
  onSend?: (text: string) => Promise<void>;
}

export default function ChatInput({ onSend }: ChatInputProps) {
  const { sendMessage, isStreaming } = useChat();
  const { t } = useLocale();
  const send = onSend ?? sendMessage;
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  async function handleSend() {
    const text = input.trim();
    if (!text || isStreaming) return;

    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";

    await send(text);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }

  return (
    <div className="flex items-end gap-2 px-4 py-3 border-t-2 border-black bg-card">
      <textarea
        ref={inputRef}
        value={input}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        placeholder={t("chat.input.placeholder")}
        rows={1}
        disabled={isStreaming}
        className="flex-1 resize-none border-2 border-black bg-white text-foreground text-sm px-3 py-2 font-mono placeholder:text-muted focus:outline-none focus:ring-0 focus:border-accent disabled:opacity-50"
      />
      <button
        onClick={handleSend}
        disabled={!input.trim() || isStreaming}
        className="shrink-0 px-4 py-2 bg-card border-2 border-black text-foreground text-sm font-bold font-mono hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isStreaming ? "..." : t("chat.input.send")}
      </button>
    </div>
  );
}
