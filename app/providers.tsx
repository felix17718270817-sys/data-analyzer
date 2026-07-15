"use client";

// ============================================================
// Providers — wraps all context providers for the app
// ============================================================
import { LocaleProvider } from "@/context/LocaleContext";
import { DataProvider } from "@/context/DataContext";
import { CanvasProvider } from "@/context/CanvasContext";
import { ChatProvider } from "@/context/ChatContext";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <DataProvider>
        <CanvasProvider>
          <ChatProvider>{children}</ChatProvider>
        </CanvasProvider>
      </DataProvider>
    </LocaleProvider>
  );
}
