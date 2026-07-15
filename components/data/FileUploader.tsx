"use client";

// ============================================================
// FileUploader — drag-and-drop CSV upload with visual feedback
// ============================================================
import { useState, useCallback, useRef, type DragEvent, type ChangeEvent } from "react";
import { useData } from "@/context/DataContext";
import { useLocale } from "@/context/LocaleContext";

export default function FileUploader() {
  const { uploadFile, isLoading, error } = useData();
  const { t } = useLocale();
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      const files = Array.from(e.dataTransfer.files);
      const csvFile = files.find((f) => f.name.endsWith(".csv") || f.type === "text/csv");
      if (csvFile) {
        await uploadFile(csvFile);
      }
    },
    [uploadFile]
  );

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadFile(file);
    }
  };

  return (
    <div className="p-3">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`
          relative flex flex-col items-center justify-center
          border-2 border-dashed border-black
          p-6 text-center cursor-pointer
          ${isDragOver ? "bg-accent" : "bg-card hover:bg-accent/20"}
          ${isLoading ? "opacity-50 pointer-events-none" : ""}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />

        {isLoading ? (
          <div className="flex flex-col items-center gap-2">
            <svg className="h-8 w-8 text-foreground" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm font-bold font-mono">{t("data.fileUploader.processing")}</span>
          </div>
        ) : (
          <>
            <svg className="h-10 w-10 text-foreground mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-sm font-bold font-mono text-foreground">
              {t("data.fileUploader.dropHere")}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{t("data.fileUploader.orClick")}</p>
          </>
        )}
      </div>

      {error && (
        <div className="mt-2 bg-card border-2 border-danger p-2 text-sm text-danger font-mono font-bold">
          {error}
        </div>
      )}
    </div>
  );
}
