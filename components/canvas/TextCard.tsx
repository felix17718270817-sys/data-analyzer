"use client";

// ============================================================
// TextCard — markdown/text insight inside a ResultCard
// ============================================================
import ResultCard from "./ResultCard";

interface TextCardProps {
  cardId: string;
  title: string;
  source: string;
  content: string;
}

export default function TextCard({ cardId, title, source, content }: TextCardProps) {
  return (
    <ResultCard cardId={cardId} title={title} source={source}>
      <div className="text-sm text-foreground whitespace-pre-wrap leading-relaxed font-sans">
        {content}
      </div>
    </ResultCard>
  );
}
