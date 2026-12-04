"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Code2,
  Gamepad2,
  Paintbrush,
  Send,
  Sparkles,
} from "lucide-react";
import { SubPageHeader } from "./CrystalUI";

interface SkillsViewProps {
  onBack: () => void;
  onRunSkillPrompt: (prompt: string, skillHint: string) => void;
}

type SkillId = "creation" | "wow" | "coding" | "study";

const SKILLS: Array<{
  id: SkillId;
  title: string;
  subtitle: string;
  placeholder: string;
  starter: string;
  icon: React.ReactNode;
}> = [
  {
    id: "creation",
    title: "AI Creation",
    subtitle: "(Images • Text • Ideas)",
    placeholder: "Describe image, story, or content idea...",
    starter: "Anime crystal temple wallpaper prompt with purple aurora",
    icon: <Paintbrush className="h-5 w-5 text-fuchsia-300" />,
  },
  {
    id: "wow",
    title: "WOW Map Lab",
    subtitle: "(BGMI Map Creation)",
    placeholder: "Enter map theme, players (e.g. 4v4), or twist...",
    starter: "Create a 4v4 Floating Amethyst Arena with jump pads",
    icon: <Gamepad2 className="h-5 w-5 text-cyan-300" />,
  },
  {
    id: "coding",
    title: "Coding Assist",
    subtitle: "(HTML • Python • Bots)",
    placeholder: "What script, UI component, or bot do you need?",
    starter: "Build an async Python Discord/Telegram helper bot",
    icon: <Code2 className="h-5 w-5 text-purple-300" />,
  },
  {
    id: "study",
    title: "Study & Learning",
    subtitle: "(Explain • Summarize • Practice)",
    placeholder: "Topic to explain or generate a practice quiz on...",
    starter: "Explain quantum entanglement simply and quiz me",
    icon: <BookOpen className="h-5 w-5 text-emerald-300" />,
  },
];

export function SkillsView({ onBack, onRunSkillPrompt }: SkillsViewProps) {
  const [activeSkill, setActiveSkill] = useState<SkillId | null>(null);
  const [input, setInput] = useState("");

  const activeMeta = SKILLS.find((s) => s.id === activeSkill) ?? null;

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMeta) return;
    const prompt = input.trim() || activeMeta.starter;
    onRunSkillPrompt(prompt, activeMeta.id);
  };

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader
        title="Veronica Skills"
        onBack={() => (activeSkill ? setActiveSkill(null) : onBack())}
      />

      {/* Veronica Skills Crystal Orb Banner */}
      <div className="relative mx-3 overflow-hidden rounded-3xl border border-purple-400/50">
        <img
          src="/images/hero-veronica.jpg"
          alt="Veronica Skills"
          className="h-36 w-full object-cover object-[50%_26%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-transparent to-transparent" />
        <div className="absolute bottom-2.5 left-4 flex items-center gap-2 text-xs font-semibold text-purple-100">
          <Sparkles className="h-4 w-4 text-fuchsia-300" />
          <span>
            {activeMeta ? activeMeta.title : "Choose a specialized Veronica mode"}
          </span>
        </div>
      </div>

      {!activeMeta ? (
        <div className="space-y-2.5 px-3">
          {SKILLS.map((skill) => (
            <button
              key={skill.id}
              type="button"
              onClick={() => {
                setActiveSkill(skill.id);
                setInput(skill.starter);
              }}
              className="crystal-tile flex w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-left"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-400/40 bg-[#14072c]">
                {skill.icon}
              </div>
              <div>
                <div className="text-sm font-bold text-white">{skill.title}</div>
                <div className="text-xs text-purple-200/80">{skill.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={handleLaunch}
          className="crystal-frame mx-3 space-y-3 rounded-2xl p-4"
        >
          <div className="flex items-center gap-2.5">
            {activeMeta.icon}
            <div>
              <h2 className="text-sm font-bold text-white">
                {activeMeta.title}
              </h2>
              <p className="text-xs text-purple-200/75">
                {activeMeta.subtitle}
              </p>
            </div>
          </div>

          <textarea
            rows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={activeMeta.placeholder}
            className="w-full rounded-xl border border-purple-400/50 bg-[#0b041c] p-3 text-sm text-white placeholder:text-purple-300/50 focus:border-fuchsia-400 focus:outline-none"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveSkill(null)}
              className="crystal-tile rounded-xl px-4 py-2.5 text-xs font-semibold text-purple-100"
            >
              Back
            </button>
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(217,70,239,0.45)]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Run with Veronica</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
