"use client";

import React from "react";
import { ArrowLeft, MoreHorizontal, Sparkles } from "lucide-react";

export function SubPageHeader({
  title,
  onBack,
  onAction,
}: {
  title: string;
  onBack: () => void;
  onAction?: () => void;
}) {
  return (
    <header className="flex items-center justify-between border-b border-purple-500/30 px-4 py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to Home"
        className="crystal-tile flex h-9 w-9 items-center justify-center rounded-xl text-purple-100"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-1.5">
        <Sparkles className="h-4 w-4 text-purple-300" />
        <h1 className="text-base font-bold tracking-wide text-white">
          {title}
        </h1>
      </div>

      <button
        type="button"
        onClick={onAction}
        aria-label="Options"
        className="crystal-tile flex h-9 w-9 items-center justify-center rounded-xl text-purple-200"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
    </header>
  );
}

export function VoiceWaveBars({ active }: { active: boolean }) {
  const heights = [30, 55, 85, 45, 95, 65, 40, 80, 50, 90, 60, 35];
  return (
    <div className="flex h-8 items-center gap-1" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-gradient-to-t from-purple-500 via-fuchsia-400 to-cyan-300 transition-all duration-200 ${
            active ? "eq-bar" : "opacity-55"
          }`}
          style={{
            height: `${active ? h : Math.max(22, Math.round(h * 0.48))}%`,
            animationDelay: `${i * 0.08}s`,
          }}
        />
      ))}
    </div>
  );
}

export function CrystalRingGauge({
  labelTop,
  labelBottom,
  accent,
  icon,
}: {
  labelTop: string;
  labelBottom: string;
  accent: "emerald" | "cyan" | "fuchsia";
  icon: React.ReactNode;
}) {
  const ringStyle =
    accent === "emerald"
      ? "border-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.4)] from-emerald-500/20 to-emerald-950/60"
      : accent === "cyan"
        ? "border-cyan-400/80 shadow-[0_0_24px_rgba(56,189,248,0.4)] from-cyan-500/20 to-indigo-950/60"
        : "border-fuchsia-400/80 shadow-[0_0_24px_rgba(232,121,249,0.4)] from-fuchsia-500/20 to-purple-950/60";

  return (
    <div
      className={`flex h-24 w-24 flex-col items-center justify-center rounded-full border-2 bg-gradient-to-b p-2 text-center sm:h-28 sm:w-28 ${ringStyle}`}
    >
      <span className="text-[11px] font-semibold leading-tight text-white">
        {labelTop}
      </span>
      <span className="text-[11px] font-semibold leading-tight text-purple-100">
        {labelBottom}
      </span>
      <div className="mt-1">{icon}</div>
    </div>
  );
}
