"use client";

// ============================================================
// CanvasContext — result cards on the main canvas
// ============================================================
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { CanvasCard, CardType, ChartConfig } from "@/lib/types";

interface CanvasContextValue {
  cards: CanvasCard[];
  addCard: (type: CardType, source: string, title: string, data: unknown) => void;
  removeCard: (id: string) => void;
  updateCard: (id: string, updates: Partial<CanvasCard>) => void;
  clearAll: () => void;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

let cardIdCounter = 0;
function nextId(): string {
  cardIdCounter++;
  return `card_${Date.now()}_${cardIdCounter}`;
}

export function CanvasProvider({ children }: { children: ReactNode }) {
  const [cards, setCards] = useState<CanvasCard[]>([]);

  const addCard = useCallback(
    (type: CardType, source: string, title: string, data: unknown) => {
      const card: CanvasCard = {
        id: nextId(),
        type,
        source,
        title,
        data,
        createdAt: new Date().toISOString(),
        position: cards.length,
      };
      setCards((prev) => [card, ...prev]);
      return card;
    },
    [cards.length]
  );

  const removeCard = useCallback((id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const updateCard = useCallback((id: string, updates: Partial<CanvasCard>) => {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  }, []);

  const clearAll = useCallback(() => {
    setCards([]);
  }, []);

  return (
    <CanvasContext.Provider value={{ cards, addCard, removeCard, updateCard, clearAll }}>
      {children}
    </CanvasContext.Provider>
  );
}

export function useCanvas(): CanvasContextValue {
  const ctx = useContext(CanvasContext);
  if (!ctx) throw new Error("useCanvas must be used within CanvasProvider");
  return ctx;
}
