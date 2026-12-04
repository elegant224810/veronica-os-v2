"use client";

import React, { useState } from "react";
import {
  Bell,
  BookOpen,
  Box,
  Check,
  Cloud,
  Folder,
  Headphones,
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  Paintbrush,
  ScanLine,
  ScrollText,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CrystalRingGauge, VoiceWaveBars } from "./CrystalUI";
import type { VeronicaView } from "@/lib/types";

interface HomeDashboardProps {
  userName: string;
  activeProviderLabel: string;
  memoryCount: number;
  openQuestCount: number;
  listening: boolean;
  speaking: boolean;
  onToggleMic: () => void;
  onSendPrompt: (text: string) => void;
  onNavigate: (view: VeronicaView) => void;
  onQuickAttachFile: () => void;
  onOpenNotifications: () => void;
}

export function HomeDashboard({
  userName,
  activeProviderLabel,
  memoryCount,
  openQuestCount,
  listening,
  speaking,
  onToggleMic,
  onSendPrompt,
  onNavigate,
  onQuickAttachFile,
  onOpenNotifications,
}: HomeDashboardProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = prompt.trim();
    if (!clean) return;
    setPrompt("");
    onSendPrompt(clean);
  };

  const tiles: Array<{
    view: VeronicaView;
    label: string;
    icon: React.ReactNode;
    badgeDot?: boolean;
  }> = [
    { view: "chat", label: "AI Chat", icon: <MessageSquare className="h-5 w-5" /> },
    { view: "memory", label: "Memory", icon: <BookOpen className="h-5 w-5" /> },
    { view: "skills", label: "Skills", icon: <Sparkles className="h-5 w-5" /> },
    { view: "tools", label: "Tools", icon: <Box className="h-5 w-5" /> },
    {
      view: "quests",
      label: "Quests",
      icon: <ScrollText className="h-5 w-5" />,
      badgeDot: openQuestCount > 0,
    },
    { view: "files", label: "Files", icon: <Folder className="h-5 w-5" /> },
    {
      view: "creation",
      label: "Creation",
      icon: <Paintbrush className="h-5 w-5" />,
    },
    {
      view: "chat",
      label: "Assist",
      icon: <Headphones className="h-5 w-5" />,
    },
  ];

  return (
    <div className="space-y-4 px-3 pb-4 pt-2">
      {/* Top Crown Bar */}
      <header className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          aria-label="Open Royal Settings"
          className="crystal-tile flex h-10 w-10 items-center justify-center rounded-full text-purple-100"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5">
            <span className="h-1.5 w-1.5 rotate-45 bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
            <h1 className="bg-gradient-to-r from-white via-purple-100 to-fuchsia-200 bg-clip-text text-xl font-extrabold tracking-[0.22em] text-transparent">
              VERONICA
            </h1>
            <span className="h-1.5 w-1.5 rotate-45 bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
          </div>
          <p className="text-[10px] font-semibold tracking-[0.22em] text-purple-200/80">
            YOUR PERSONAL AI ASSISTANT
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Open Quests and Notifications"
          className="crystal-tile relative flex h-10 w-10 items-center justify-center rounded-full text-purple-100"
        >
          <Bell className="h-5 w-5" />
          {openQuestCount > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
          )}
        </button>
      </header>

      {/* Hero Artwork Card + Floating Bubble + Voice Bar */}
      <section className="crystal-frame relative overflow-hidden rounded-3xl">
        <div className="relative h-72 w-full sm:h-80">
          <img
            src="/images/hero-veronica.jpg"
            alt="Veronica AI Companion"
            className="h-full w-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090414] via-transparent to-[#090414]/35" />

          {/* Floating Speech Bubble */}
          <div className="animate-float-soft absolute left-3 top-3 max-w-[152px] rounded-2xl rounded-br-sm border border-purple-300/55 bg-[#1a0b38]/88 px-3 py-2 text-xs shadow-[0_0_24px_rgba(168,85,247,0.45)] backdrop-blur-md sm:max-w-[185px] sm:px-3.5 sm:py-2.5">
            <p className="font-medium leading-snug text-purple-50">
              Welcome back, <span className="font-bold text-white">{userName}</span> ♡
            </p>
            <p className="mt-0.5 text-[11px] text-purple-200">
              {listening ? "Listening..." : "How can I assist you today?"}
            </p>
          </div>
        </div>

        {/* Center Voice Waveform + Mic Orb */}
        <div className="-mt-6 flex items-center justify-center gap-3 px-4 pb-3">
          <VoiceWaveBars active={listening || speaking} />

          <button
            type="button"
            onClick={onToggleMic}
            aria-label={listening ? "Stop voice input" : "Speak to Veronica"}
            className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 text-white transition ${
              listening
                ? "scale-105 border-cyan-300 bg-gradient-to-br from-fuchsia-500 to-cyan-500 shadow-[0_0_32px_rgba(56,189,248,0.85)]"
                : "border-purple-300/80 bg-gradient-to-br from-purple-600 via-fuchsia-600 to-indigo-700 shadow-[0_0_26px_rgba(168,85,247,0.75)] hover:scale-105"
            }`}
          >
            {listening ? (
              <MicOff className="h-6 w-6 animate-pulse" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </button>

          <VoiceWaveBars active={listening || speaking} />
        </div>

        {/* Ask Veronica Anything Bar */}
        <form onSubmit={handleSubmit} className="px-3 pb-3.5">
          <div className="flex items-center gap-2 rounded-2xl border border-purple-400/50 bg-[#120729]/90 px-3 py-2 shadow-[0_0_18px_rgba(139,92,246,0.28)]">
            <button
              type="button"
              onClick={onQuickAttachFile}
              aria-label="Scan or attach file"
              className="rounded-lg p-1.5 text-purple-200/80 hover:bg-purple-500/20 hover:text-white"
            >
              <ScanLine className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask Veronica anything..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-purple-200/60 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send to Veronica"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white shadow-[0_0_14px_rgba(217,70,239,0.5)] hover:brightness-110"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>

      {/* 8 Crystal Action Tiles */}
      <section className="grid grid-cols-4 gap-2.5">
        {tiles.map((tile) => (
          <button
            key={tile.label}
            type="button"
            onClick={() => onNavigate(tile.view)}
            className="crystal-tile relative flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center"
          >
            {tile.badgeDot && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
            )}
            <div className="text-purple-100 drop-shadow-[0_0_10px_rgba(192,132,252,0.7)]">
              {tile.icon}
            </div>
            <span className="text-[11px] font-semibold text-purple-50">
              {tile.label}
            </span>
          </button>
        ))}
      </section>

      {/* System Overview Panel */}
      <section className="crystal-frame rounded-3xl px-4 py-4">
        <div className="mb-3 flex items-center justify-center gap-2 text-center">
          <span className="text-purple-300">✦</span>
          <h2 className="text-sm font-bold tracking-wider text-white">
            System Overview
          </h2>
          <span className="text-purple-300">✦</span>
        </div>

        <div className="flex items-center justify-around gap-2">
          <CrystalRingGauge
            labelTop="AI Core"
            labelBottom="Online"
            accent="emerald"
            icon={<Check className="h-4 w-4 text-emerald-300" />}
          />
          <CrystalRingGauge
            labelTop="Memory"
            labelBottom="Synced"
            accent="cyan"
            icon={<Cloud className="h-4 w-4 text-cyan-300" />}
          />
          <CrystalRingGauge
            labelTop="System"
            labelBottom="Stable"
            accent="fuchsia"
            icon={<ShieldCheck className="h-4 w-4 text-fuchsia-300" />}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-purple-200/80">
          <span className="rounded-full border border-purple-500/40 bg-purple-950/60 px-2.5 py-0.5">
            Brain: {activeProviderLabel}
          </span>
          <span className="rounded-full border border-purple-500/40 bg-purple-950/60 px-2.5 py-0.5">
            Vault: {memoryCount} items
          </span>
          <span className="rounded-full border border-purple-500/40 bg-purple-950/60 px-2.5 py-0.5">
            Quests: {openQuestCount} active
          </span>
        </div>
      </section>
    </div>
  );
}
