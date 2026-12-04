"use client";

import React from "react";
import {
  Clock,
  Home,
  Layers,
  MessageSquare,
  Settings,
  Sparkles,
} from "lucide-react";
import type { VeronicaView } from "@/lib/types";

interface BottomDockProps {
  activeView: VeronicaView;
  onNavigate: (view: VeronicaView) => void;
  onCenterCrystalTap: () => void;
  listening: boolean;
}

export function BottomDock({
  activeView,
  onNavigate,
  onCenterCrystalTap,
  listening,
}: BottomDockProps) {
  const NavBtn = ({
    view,
    label,
    icon,
  }: {
    view: VeronicaView;
    label: string;
    icon: React.ReactNode;
  }) => {
    const active = activeView === view;
    return (
      <button
        type="button"
        onClick={() => onNavigate(view)}
        className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[9.5px] font-medium tracking-tight transition ${
          active
            ? "text-white drop-shadow-[0_0_8px_rgba(192,132,252,0.85)]"
            : "text-purple-200/70 hover:text-white"
        }`}
      >
        <div
          className={`rounded-xl p-1.5 transition ${
            active ? "bg-purple-500/30 text-fuchsia-200" : ""
          }`}
        >
          {icon}
        </div>
        <span>{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Veronica Navigation"
      className="crystal-frame sticky bottom-2 z-30 mx-2 mb-2 flex items-center justify-between rounded-2xl px-1.5 py-1"
    >
      <NavBtn view="home" label="Home" icon={<Home className="h-4 w-4" />} />
      <NavBtn
        view="chat"
        label="Chat"
        icon={<MessageSquare className="h-4 w-4" />}
      />
      <NavBtn
        view="models"
        label="Models"
        icon={<Layers className="h-4 w-4" />}
      />

      {/* Center Luminous Diamond Crystal Orb */}
      <div className="relative -mt-4 flex shrink-0 items-center justify-center px-1">
        <button
          type="button"
          onClick={onCenterCrystalTap}
          aria-label="Veronica Quick Voice / Skills"
          className={`flex h-12 w-12 rotate-45 items-center justify-center rounded-2xl border-2 border-fuchsia-300/80 bg-gradient-to-br from-fuchsia-500 via-purple-600 to-cyan-500 shadow-[0_0_28px_rgba(217,70,239,0.7)] transition hover:scale-105 ${
            listening ? "animate-pulse ring-4 ring-cyan-300/50" : ""
          }`}
        >
          <Sparkles className="h-5 w-5 -rotate-45 text-white" />
        </button>
      </div>

      <NavBtn
        view="creation"
        label="Creation"
        icon={<Sparkles className="h-4 w-4" />}
      />
      <NavBtn view="logs" label="Logs" icon={<Clock className="h-4 w-4" />} />
      <NavBtn
        view="settings"
        label="Settings"
        icon={<Settings className="h-4 w-4" />}
      />
    </nav>
  );
}
