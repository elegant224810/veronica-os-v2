"use client";

import React, { useState } from "react";
import { CheckCircle2, Cpu, FileText, Image as ImageIcon, Layers } from "lucide-react";
import { SubPageHeader } from "./CrystalUI";
import type { ActivityLogItem } from "@/lib/types";

interface LogsViewProps {
  logs: ActivityLogItem[];
  onBack: () => void;
  onClearLogs: () => void;
}

export function LogsView({ logs, onBack, onClearLogs }: LogsViewProps) {
  const [filter, setFilter] = useState<"all" | "tasks" | "system">("all");

  const visible = logs.filter((l) =>
    filter === "all" ? true : l.category === filter
  );

  const iconFor = (title: string, category: ActivityLogItem["category"]) => {
    if (category === "system") return <Layers className="h-4 w-4 text-cyan-300" />;
    if (/image|art|creation/i.test(title)) {
      return <ImageIcon className="h-4 w-4 text-fuchsia-300" />;
    }
    if (/task|quest/i.test(title)) {
      return <CheckCircle2 className="h-4 w-4 text-emerald-300" />;
    }
    if (/model|core/i.test(title)) {
      return <Cpu className="h-4 w-4 text-purple-300" />;
    }
    return <FileText className="h-4 w-4 text-purple-200" />;
  };

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader title="Activity Logs" onBack={onBack} onAction={onClearLogs} />

      {/* Sleeping Veronica Banner */}
      <div className="relative mx-3 overflow-hidden rounded-3xl border border-purple-400/50">
        <img
          src="/images/veronica-sleeping.jpg"
          alt="Veronica Resting Under Moon"
          className="h-36 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-transparent to-transparent" />
        <div className="absolute bottom-2.5 left-4 text-xs font-semibold text-purple-100">
          Timeline &amp; System Events ({logs.length})
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 px-3">
        {(["all", "tasks", "system"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`flex-1 rounded-full border py-2 text-xs font-bold capitalize transition ${
              filter === tab
                ? "border-fuchsia-400 bg-gradient-to-r from-purple-600/70 to-fuchsia-600/70 text-white shadow-[0_0_16px_rgba(217,70,239,0.45)]"
                : "border-purple-500/40 bg-[#120628] text-purple-200/80"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Log Timeline */}
      <div className="space-y-2.5 px-3">
        {visible.length === 0 ? (
          <div className="crystal-frame rounded-2xl p-5 text-center text-xs text-purple-200/75">
            No activity logs in this filter yet.
          </div>
        ) : (
          visible.map((log) => (
            <div
              key={log.id}
              className="crystal-frame flex items-center gap-3 rounded-2xl px-3.5 py-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-400/40 bg-[#160831]">
                {iconFor(log.title, log.category)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">
                  {log.title}
                </div>
                <div className="truncate text-xs text-purple-200/75">
                  {log.detail} ·{" "}
                  {new Date(log.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
