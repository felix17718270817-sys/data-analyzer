"use client";

// ============================================================
// LocaleContext — locale state, localStorage persistence, t()
// ============================================================
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { zh } from "@/lib/locales/zh";
import { en } from "@/lib/locales/en";
import type { LocaleDict } from "@/lib/locales/types";

type Locale = "zh" | "en";

const DICTIONARIES: Record<Locale, LocaleDict> = { zh, en };
const STORAGE_KEY = "data-analyzer-locale";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function resolveLocale(): Locale {
  if (typeof window === "undefined") return "zh";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "zh" || stored === "en") return stored;
  } catch {
    // localStorage unavailable (e.g. private browsing in some browsers)
  }
  return "zh";
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("zh");

  // Hydrate from localStorage on mount
  useEffect(() => {
    setLocaleState(resolveLocale());
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore — just won't persist
    }
    document.documentElement.lang = l === "zh" ? "zh-CN" : "en";
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const dict = DICTIONARIES[locale];
      const value = dict[key];

      if (value === undefined) {
        console.warn(`[i18n] Missing key: "${key}" in locale "${locale}"`);
        return key;
      }

      if (params) {
        return value.replace(
          /\{\{(\w+)\}\}/g,
          (_, name: string) => String(params[name] ?? `{{${name}}}`)
        );
      }

      return value;
    },
    [locale]
  );

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
