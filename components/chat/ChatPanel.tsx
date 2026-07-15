"use client";

// ============================================================
// ChatPanel — collapsible, resizable bottom chat panel
// Drag the top edge to resize; max height leaves room for
// the "数据源" / "分析工具" header bars at the top.
// ============================================================
import { useState, useCallback, useEffect, useRef } from "react";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import SuggestedPrompts from "./SuggestedPrompts";
import { useChat } from "@/context/ChatContext";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { ChatBubbleLeftIcon, ChevronUpIcon } from "@heroicons/react/24/outline";

/** Height when collapsed (toggle bar only) */
const MIN_HEIGHT = 48;
/** Default height when first expanded */
const DEFAULT_EXPANDED = 320;
/** Minimum px to leave at the top so the "数据源" / "分析工具" black headers stay visible */
const TOP_RESERVE = 50;

export default function ChatPanel() {
  const { t } = useLocale();
  const [panelHeight, setPanelHeight] = useState(MIN_HEIGHT);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ startY: 0, startHeight: 0 });

  const { sendMessage } = useChat();
  const { tables, activeTableName, sampleRows } = useData();
  const { cards } = useCanvas();

  const isExpanded = panelHeight > MIN_HEIGHT;

  /** Max height: viewport minus room for the side-panel headers */
  const getMaxHeight = useCallback(() => window.innerHeight - TOP_RESERVE, []);

  // Re-clamp height on window resize
  useEffect(() => {
    const onResize = () => {
      const max = getMaxHeight();
      setPanelHeight((h) => (h > max ? max : h));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [getMaxHeight]);

  // ---- Drag-to-resize handlers ----
  const onDragStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);
      dragRef.current = { startY: e.clientY, startHeight: panelHeight };
    },
    [panelHeight]
  );

  useEffect(() => {
    if (!isDragging) return;

    const onMove = (e: MouseEvent) => {
      // Dragging upward → larger delta → taller panel
      const delta = dragRef.current.startY - e.clientY;
      const raw = dragRef.current.startHeight + delta;
      const max = getMaxHeight();
      setPanelHeight(Math.max(MIN_HEIGHT, Math.min(raw, max)));
    };

    const onUp = () => setIsDragging(false);

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [isDragging, getMaxHeight]);

  // ---- Toggle expand / collapse ----
  const toggle = useCallback(() => {
    if (isExpanded) {
      setPanelHeight(MIN_HEIGHT);
    } else {
      const max = getMaxHeight();
      setPanelHeight(Math.min(DEFAULT_EXPANDED, max));
    }
  }, [isExpanded, getMaxHeight]);

  // ---- Send with full context ----
  const sendWithContext = useCallback(
    (text: string) => {
      return sendMessage(text, {
        tables: tables.map((t) => ({
          alias: t.alias,
          tableName: t.tableName,
          columns: t.columns.map((c) => ({ name: c.name, type: c.type })),
          rowCount: t.rowCount,
        })),
        activeTable: activeTableName,
        sampleRows,
        canvasCards: cards.map((c) => ({ id: c.id, type: c.type, title: c.title, source: c.source })),
      });
    },
    [sendMessage, tables, activeTableName, sampleRows, cards]
  );

  if (tables.length === 0) return null;

  return (
    <div
      style={{ height: panelHeight }}
      className={`border-t-2 border-black bg-card flex flex-col ${isDragging ? "select-none" : ""}`}
    >
      {/* Drag handle — thin grab area on the top edge */}
      <div
        onMouseDown={onDragStart}
        className="group/drag h-1.5 shrink-0 cursor-ns-resize hover:bg-accent/50 transition-colors flex items-center justify-center"
        title="Drag to resize"
      >
        <div className="w-10 h-1 rounded-full bg-gray-300 group-hover/drag:bg-black transition-colors" />
      </div>

      {/* Toggle bar */}
      <button
        onClick={toggle}
        className="w-full shrink-0 flex items-center justify-between px-4 py-2 hover:bg-accent font-mono"
      >
        <div className="flex items-center gap-2">
          <ChatBubbleLeftIcon className="h-4 w-4" />
          <span className="text-sm font-bold text-foreground uppercase tracking-wider">
            {t("chat.panel.title")}
          </span>
          {!isExpanded && (
            <span className="text-xs text-muted-foreground">{t("chat.panel.collapsedHint")}</span>
          )}
        </div>
        <ChevronUpIcon
          className={`h-4 w-4 text-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`}
        />
      </button>

      {/* Expanded content — fills remaining space */}
      {isExpanded && (
        <div className="flex flex-col flex-1 min-h-0">
          <ChatMessages />
          <SuggestedPrompts onSelect={(p) => sendWithContext(p)} />
          <ChatInput onSend={sendWithContext} />
        </div>
      )}
    </div>
  );
}
