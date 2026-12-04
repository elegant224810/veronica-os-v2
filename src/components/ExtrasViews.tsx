"use client";

import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Download,
  FileUp,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { SubPageHeader } from "./CrystalUI";
import type {
  MemoryItem,
  ProviderId,
  QuestItem,
  VeronicaSettings,
} from "@/lib/types";

export function QuestsView({
  quests,
  onBack,
  onAddQuest,
  onToggleQuest,
  onDeleteQuest,
}: {
  quests: QuestItem[];
  onBack: () => void;
  onAddQuest: (title: string, category: QuestItem["category"]) => void;
  onToggleQuest: (id: string) => void;
  onDeleteQuest: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<QuestItem["category"]>("gaming");

  const earnedXp = quests
    .filter((q) => q.completed)
    .reduce((sum, q) => sum + q.xp, 0);

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader title="Quests & Missions" onBack={onBack} />

      <div className="crystal-frame mx-3 flex items-center justify-between rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 to-fuchsia-500/25 text-amber-300">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              Total Quest XP: {earnedXp}
            </div>
            <div className="text-xs text-purple-200/75">
              {quests.filter((q) => !q.completed).length} active missions
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          onAddQuest(title.trim(), category);
          setTitle("");
        }}
        className="crystal-frame mx-3 flex gap-2 rounded-2xl p-3"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New quest..."
          className="flex-1 rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-xs text-white"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as QuestItem["category"])}
          className="rounded-xl border border-purple-500/40 bg-[#0b041c] px-2 py-2 text-xs text-purple-100"
        >
          <option value="gaming">Gaming</option>
          <option value="creation">Creation</option>
          <option value="coding">Coding</option>
          <option value="study">Study</option>
          <option value="daily">Daily</option>
        </select>
        <button
          type="submit"
          aria-label="Add quest"
          className="rounded-xl bg-purple-600 px-3 py-2 text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      <div className="space-y-2 px-3">
        {quests.map((q) => (
          <div
            key={q.id}
            className="crystal-frame flex items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-xs"
          >
            <button
              type="button"
              onClick={() => onToggleQuest(q.id)}
              className="flex flex-1 items-center gap-2.5 text-left"
            >
              {q.completed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-purple-300" />
              )}
              <div>
                <div
                  className={`font-semibold text-white ${
                    q.completed ? "line-through opacity-55" : ""
                  }`}
                >
                  {q.title}
                </div>
                <div className="text-[10px] uppercase text-purple-300">
                  {q.category} · +{q.xp} XP
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onDeleteQuest(q.id)}
              aria-label={`Delete quest ${q.title}`}
              className="p-1 text-purple-300/70 hover:text-rose-300"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FilesView({
  files,
  onBack,
  onAddFile,
  onAnalyzeWithVeronica,
}: {
  files: MemoryItem[];
  onBack: () => void;
  onAddFile: (name: string, content: string) => void;
  onAnalyzeWithVeronica: (name: string, content: string) => void;
}) {
  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader title="Files & Analyzer" onBack={onBack} />

      <label className="crystal-tile mx-3 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl p-6 text-center">
        <FileUp className="h-7 w-7 text-cyan-300" />
        <span className="text-sm font-bold text-white">
          Upload Text, Code, JSON, or Markdown File
        </span>
        <span className="text-xs text-purple-200/75">
          Saved to Memory Vault &amp; ready for Veronica to explain or debug
        </span>
        <input
          type="file"
          accept=".txt,.md,.json,.py,.js,.ts,.tsx,.html,.css"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const txt = await f.text();
            onAddFile(f.name, txt.slice(0, 6000));
          }}
        />
      </label>

      <div className="space-y-2.5 px-3">
        {files.map((file) => (
          <div
            key={file.id}
            className="crystal-frame space-y-2 rounded-2xl p-3.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">{file.title}</span>
              <button
                type="button"
                onClick={() => onAnalyzeWithVeronica(file.title, file.content)}
                className="rounded-lg bg-purple-600 px-2.5 py-1 font-semibold text-white"
              >
                Ask Veronica
              </button>
            </div>
            <pre className="max-h-28 overflow-hidden whitespace-pre-wrap rounded-xl bg-[#070212] p-2 font-mono text-[11px] text-purple-200">
              {file.content}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ModelsView({
  activeProvider,
  onSelectProvider,
  onOpenRoyalSettings,
  onBack,
}: {
  activeProvider: ProviderId;
  onSelectProvider: (p: ProviderId) => void;
  onOpenRoyalSettings: () => void;
  onBack: () => void;
}) {
  const models: Array<{ id: ProviderId; name: string; desc: string }> = [
    {
      id: "auto",
      name: "Auto Router (Unstoppable)",
      desc: "Picks your best active key (Gemini → OpenAI → Groq → OpenRouter) with instant Core fallback.",
    },
    {
      id: "gemini",
      name: "Google Gemini 2.5 Flash",
      desc: "Fast multimodal reasoning, coding, and creator brainstorming.",
    },
    {
      id: "openai",
      name: "OpenAI GPT-4o Mini",
      desc: "Structured planning, sharp writing, and coding assistant.",
    },
    {
      id: "groq",
      name: "Groq Llama 3.3 70B",
      desc: "Ultra-low-latency open-weights inference.",
    },
    {
      id: "openrouter",
      name: "OpenRouter Multi-Model",
      desc: "Access free & frontier models via one OpenRouter key.",
    },
    {
      id: "core",
      name: "Veronica Core (Zero-Key)",
      desc: "100% offline/local skills: WOW Map Lab, Coding templates, Math, Study Quizzes & Memory.",
    },
  ];

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader title="AI Models" onBack={onBack} />
      <div className="space-y-2.5 px-3">
        {models.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelectProvider(m.id)}
            className={`crystal-tile flex w-full items-start gap-3 rounded-2xl p-4 text-left ${
              activeProvider === m.id
                ? "border-cyan-300 ring-1 ring-cyan-300/60"
                : ""
            }`}
          >
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-fuchsia-300" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">{m.name}</span>
                {activeProvider === m.id && (
                  <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-purple-200/75">{m.desc}</p>
            </div>
          </button>
        ))}

        <button
          type="button"
          onClick={onOpenRoyalSettings}
          className="w-full rounded-2xl bg-gradient-to-r from-purple-600 to-fuchsia-600 py-3 text-xs font-bold text-white"
        >
          Configure API Keys in Royal Settings
        </button>
      </div>
    </div>
  );
}

export function CreationStudioView({
  settings,
  onBack,
  onOpenSkills,
  onGeneratePromptInChat,
  onLogCreation,
}: {
  settings: VeronicaSettings;
  onBack: () => void;
  onOpenSkills: () => void;
  onGeneratePromptInChat: (title: string) => void;
  onLogCreation: (title: string) => void;
}) {
  const [cardTitle, setCardTitle] = useState(`${settings.userName || "JOY"} × VERONICA`);
  const [cardSubtitle, setCardSubtitle] = useState("Royal Amethyst AI Companion");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const exportCrystalCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 800, 450);
    grad.addColorStop(0, "#120628");
    grad.addColorStop(0.5, "#3b0d6b");
    grad.addColorStop(1, "#090414");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 450);

    ctx.strokeStyle = "#d946ef";
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 760, 410);

    ctx.fillStyle = "#f5f3ff";
    ctx.font = "bold 42px system-ui";
    ctx.fillText(cardTitle, 52, 200);

    ctx.fillStyle = "#67e8f9";
    ctx.font = "22px system-ui";
    ctx.fillText(cardSubtitle, 52, 250);

    const link = document.createElement("a");
    link.download = "veronica-crystal-card.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    onLogCreation(`Exported Banner (${cardTitle})`);
  };

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader title="Creation Studio" onBack={onBack} />
      <div className="crystal-frame mx-3 space-y-3 rounded-3xl p-4 text-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Sparkles className="h-4 w-4 text-fuchsia-300" />
          <span>Crystal Banner &amp; Prompt Forge</span>
        </div>

        <input
          type="text"
          value={cardTitle}
          onChange={(e) => setCardTitle(e.target.value)}
          className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
        />
        <input
          type="text"
          value={cardSubtitle}
          onChange={(e) => setCardSubtitle(e.target.value)}
          className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
        />

        <div className="rounded-2xl border border-fuchsia-400/50 bg-gradient-to-br from-[#1d083d] via-[#3b0d6b] to-[#0a0418] p-5">
          <div className="text-lg font-extrabold tracking-wide text-white">
            {cardTitle}
          </div>
          <div className="mt-1 text-xs text-cyan-200">{cardSubtitle}</div>
        </div>

        <canvas ref={canvasRef} width={800} height={450} className="hidden" />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCrystalCard}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 py-2.5 font-bold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PNG Card</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onGeneratePromptInChat(`Create anime art prompt for: ${cardTitle} - ${cardSubtitle}`)
            }
            className="crystal-tile rounded-xl px-3.5 py-2.5 font-semibold text-purple-100"
          >
            AI Prompt
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenSkills}
          className="crystal-tile w-full rounded-xl py-2.5 font-semibold text-purple-100"
        >
          Open Veronica Skills (WOW Map Lab • Coding • Study)
        </button>
      </div>
    </div>
  );
}
