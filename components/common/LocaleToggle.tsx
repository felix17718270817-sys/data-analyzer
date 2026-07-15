"use client";

// ============================================================
// LocaleToggle — brutalist ZH / EN toggle button pair
// ============================================================
import { useLocale } from "@/context/LocaleContext";

export default function LocaleToggle() {
  const { locale, setLocale } = useLocale();

  return (
    <div className="flex gap-0.5">
      {(["zh", "en"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLocale(l)}
          className={`text-xs px-1.5 py-0.5 font-mono font-bold border-2 ${
            locale === l
              ? "bg-accent text-black border-accent"
              : "bg-black text-white border-white hover:border-accent"
          }`}
        >
          {l === "zh" ? "中" : "EN"}
        </button>
      ))}
    </div>
  );
}
