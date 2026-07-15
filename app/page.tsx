"use client";

// ============================================================
// Main Page — three-panel layout + bottom chat + auto report
// ============================================================
import LeftPanel from "@/components/layout/LeftPanel";
import MainCanvas from "@/components/layout/MainCanvas";
import RightPanel from "@/components/layout/RightPanel";
import ChatPanel from "@/components/chat/ChatPanel";
import AutoReport from "@/components/canvas/AutoReport";

export default function Home() {
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      {/* Top bar: three-panel layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Data source panel */}
        <LeftPanel />

        {/* Center: Canvas */}
        <MainCanvas />

        {/* Right: Tools panel */}
        <RightPanel />
      </div>

      {/* Bottom: Chat panel (collapsible) */}
      <ChatPanel />

      {/* Auto report overlay (appears after upload) */}
      <AutoReport />
    </div>
  );
}
