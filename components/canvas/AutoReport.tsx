"use client";

// ============================================================
// AutoReport — modal overlay that generates a data quality
// report after CSV upload via streaming AI
// ============================================================
import { useState, useEffect, useRef } from "react";
import { useData } from "@/context/DataContext";
import { useCanvas } from "@/context/CanvasContext";
import { useLocale } from "@/context/LocaleContext";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

type ReportState = "prompt" | "generating" | "done" | "skipped" | "error";

export default function AutoReport() {
  const { tables, tableName, columns, sampleRows, rowCount, columnCount } = useData();
  const { addCard } = useCanvas();
  const { t, locale } = useLocale();
  const [state, setState] = useState<ReportState>("prompt");
  const [reportText, setReportText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const contentRef = useRef<HTMLDivElement>(null);
  // Track which tables have already been offered an auto-report prompt.
  // New uploads (or AI-created tables) trigger a fresh prompt, but
  // switching between existing tables in the left panel does not.
  const shownTablesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const newTable = tables.find((t) => !shownTablesRef.current.has(t.tableName));
    if (newTable) {
      shownTablesRef.current.add(newTable.tableName);
      setState("prompt");
      setReportText("");
      setErrorMsg("");
    }
  }, [tables]);

  // Auto-scroll content
  useEffect(() => {
    if (contentRef.current && state === "generating") {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [reportText, state]);

  async function generateReport() {
    setState("generating");
    setReportText("");
    setErrorMsg("");

    try {
      const columnStats: Record<string, { nullRate: number; distinctCount: number }> = {};
      for (const col of columns) {
        columnStats[col.name] = {
          nullRate: col.nullRate ?? 0,
          distinctCount: col.distinctCount ?? 0,
        };
      }

      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schema: columns.map((c) => ({ name: c.name, type: c.type })),
          sampleRows,
          rowCount,
          columnCount,
          columnStats,
          locale,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
        throw new Error(errData.error || `HTTP ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();
      let fullText = "";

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
                fullText += parsed.content;
              } else if (parsed.type === "error") {
                throw new Error(parsed.content);
              }
            } catch (e) {
              if (e instanceof SyntaxError) continue;
              throw e;
            }
          }
        }

        setReportText(fullText);
      }

      setState("done");
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("autoReport.errorFallback");
      setErrorMsg(msg);
      setState("error");
    }
  }

  function keepReport() {
    if (reportText) {
      addCard("text", "auto-report", t("autoReport.reportTitle"), reportText);
    }
    setState("skipped");
  }

  function skip() {
    setState("skipped");
  }

  // Don't show if no table or already handled
  if (!tableName || state === "skipped") return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-card border-2 border-black brutal-shadow w-full max-w-2xl max-h-[80vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-black bg-black text-white">
          <h2 className="text-lg font-bold font-mono uppercase tracking-wider">
            {t("autoReport.title")}
          </h2>
          {state === "prompt" && (
            <button onClick={skip} className="text-sm text-white hover:text-accent font-mono">
              {t("autoReport.skipBtn")}
            </button>
          )}
        </div>

        {/* Content */}
        <div ref={contentRef} className="flex-1 overflow-y-auto px-5 py-4">
          {state === "prompt" && (
            <div className="text-center py-8">
              <h3 className="text-lg font-bold font-mono text-foreground mb-2">
                {t("autoReport.promptTitle")}
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                {t("autoReport.promptDesc", { rowCount: rowCount.toLocaleString() })}
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={generateReport}
                  className="px-5 py-2.5 bg-card border-2 border-black brutal-shadow text-foreground text-sm font-bold font-mono hover:bg-accent"
                >
                  {t("autoReport.generateBtn")}
                </button>
                <button
                  onClick={skip}
                  className="px-5 py-2.5 bg-card border-2 border-black text-foreground text-sm font-bold font-mono hover:bg-accent"
                >
                  {t("autoReport.skipBtn")}
                </button>
              </div>
            </div>
          )}

          {state === "generating" && (
            <div>
              <div className="flex items-center gap-2 mb-4 text-sm font-bold font-mono">
                <svg className="h-4 w-4 text-foreground" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {t("autoReport.analyzing")}
              </div>
              <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed font-sans">
                {reportText || t("autoReport.waiting")}
              </div>
            </div>
          )}

          {state === "done" && (
            <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed font-sans">
              {reportText}
            </div>
          )}

          {state === "error" && (
            <div className="text-center py-8">
              <ExclamationTriangleIcon className="h-12 w-12 text-danger mx-auto mb-3" />
              <h3 className="text-lg font-bold font-mono text-danger mb-2">{t("autoReport.errorTitle")}</h3>
              <p className="text-sm text-muted-foreground mb-1">{errorMsg}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        {state === "done" && (
          <div className="flex justify-end gap-3 px-5 py-4 border-t-2 border-black">
            <button
              onClick={skip}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-danger font-mono font-bold"
            >
              {t("autoReport.discard")}
            </button>
            <button
              onClick={keepReport}
              className="px-5 py-2 bg-accent border-2 border-black text-accent-foreground text-sm font-bold font-mono hover:bg-black hover:text-white brutal-shadow"
            >
              {t("autoReport.keepReport")}
            </button>
          </div>
        )}

        {state === "error" && (
          <div className="flex justify-end gap-3 px-5 py-4 border-t-2 border-black">
            <button
              onClick={skip}
              className="px-4 py-2 text-sm text-muted-foreground hover:text-danger font-mono font-bold"
            >
              {t("autoReport.close")}
            </button>
            <button
              onClick={generateReport}
              className="px-5 py-2 bg-accent border-2 border-black text-accent-foreground text-sm font-bold font-mono hover:bg-black hover:text-white brutal-shadow"
            >
              {t("autoReport.retry")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
