"use client";

import React, { useState } from "react";
import {
  ChevronRight,
  Cloud,
  Cpu,
  Info,
  Lock,
  Palette,
  Volume2,
} from "lucide-react";
import { SubPageHeader } from "./CrystalUI";
import type {
  ProviderId,
  ServerIntegrationStatus,
  ThemeAccent,
  VeronicaSettings,
} from "@/lib/types";

type SettingsSection =
  | "appearance"
  | "models"
  | "voice"
  | "privacy"
  | "backup"
  | "about"
  | null;

interface SettingsViewProps {
  settings: VeronicaSettings;
  serverStatus: ServerIntegrationStatus | null;
  onUpdateSettings: (patch: Partial<VeronicaSettings>) => void;
  onExportBackup: (includeSecrets: boolean) => void;
  onImportBackup: (file: File) => Promise<void>;
  onResetAllData: () => void;
  onBack: () => void;
}

export function SettingsView({
  settings,
  serverStatus,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onResetAllData,
  onBack,
}: SettingsViewProps) {
  const [section, setSection] = useState<SettingsSection>(null);
  const [backupNotice, setBackupNotice] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [includeSecretsInBackup, setIncludeSecretsInBackup] = useState(false);
  const [testState, setTestState] = useState<{
    busy: boolean;
    message?: string;
    error?: boolean;
  }>({ busy: false });

  const handleTestBrain = async () => {
    setTestState({ busy: true });
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "Say hi in one short sentence.",
          history: [],
          memory: [],
          quests: [],
          settings,
        }),
      });
      const data = (await res.json()) as {
        providerUsed?: string;
        reply?: string;
        notice?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Test failed");
      setTestState({
        busy: false,
        message: data.notice
          ? `${data.providerUsed}: ${data.notice}`
          : `Connected cleanly via ${data.providerUsed}`,
        error: Boolean(data.notice),
      });
    } catch (err) {
      setTestState({
        busy: false,
        message: err instanceof Error ? err.message : "Test failed",
        error: true,
      });
    }
  };

  const rows: Array<{
    id: Exclude<SettingsSection, null>;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "appearance",
      label: "Appearance & Theme",
      icon: <Palette className="h-4 w-4 text-fuchsia-300" />,
    },
    {
      id: "models",
      label: "AI Model & Integration",
      icon: <Cpu className="h-4 w-4 text-cyan-300" />,
    },
    {
      id: "voice",
      label: "Voice & Language",
      icon: <Volume2 className="h-4 w-4 text-purple-300" />,
    },
    {
      id: "privacy",
      label: "Data & Privacy",
      icon: <Lock className="h-4 w-4 text-emerald-300" />,
    },
    {
      id: "backup",
      label: "Backup & Sync",
      icon: <Cloud className="h-4 w-4 text-sky-300" />,
    },
    {
      id: "about",
      label: "About Veronica",
      icon: <Info className="h-4 w-4 text-purple-200" />,
    },
  ];

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader
        title="Royal Settings"
        onBack={() => (section ? setSection(null) : onBack())}
      />

      {/* Veronica Headphones Banner */}
      <div className="relative mx-3 overflow-hidden rounded-3xl border border-purple-400/50">
        <img
          src="/images/veronica-headphones.jpg"
          alt="Veronica Royal Settings"
          className="h-36 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-transparent to-transparent" />
        <div className="absolute bottom-2.5 left-4 text-xs font-semibold text-purple-100">
          {section ? rows.find((r) => r.id === section)?.label : "Customize Veronica OS"}
        </div>
      </div>

      {!section ? (
        <div className="space-y-2.5 px-3">
          {rows.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSection(r.id)}
              className="crystal-tile flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-400/40 bg-[#14072c]">
                  {r.icon}
                </div>
                <span className="text-sm font-semibold text-white">
                  {r.label}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-purple-300" />
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3 px-3 text-xs">
          {section === "appearance" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4">
              <label className="block space-y-1">
                <span className="font-semibold text-purple-200">
                  Your Display Name (Greeting)
                </span>
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) =>
                    onUpdateSettings({ userName: e.target.value })
                  }
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>

              <div className="space-y-1.5">
                <span className="font-semibold text-purple-200">
                  Crystal Theme Aura
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ["royal-amethyst", "Amethyst"],
                      ["crimson-nova", "Crimson"],
                      ["astral-cyan", "Astral"],
                    ] as Array<[ThemeAccent, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: id })}
                      className={`rounded-xl border py-2 font-bold ${
                        settings.theme === id
                          ? "border-white bg-purple-600/50 text-white"
                          : "border-purple-500/40 text-purple-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === "models" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4">
              <div className="space-y-1">
                <span className="font-semibold text-purple-200">
                  Active Brain Mode
                </span>
                <select
                  value={settings.provider}
                  onChange={(e) =>
                    onUpdateSettings({ provider: e.target.value as ProviderId })
                  }
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                >
                  <option value="auto">
                    Auto (Gemini → OpenAI → Groq → OpenRouter → Core)
                  </option>
                  <option value="gemini">Google Gemini</option>
                  <option value="openai">OpenAI</option>
                  <option value="groq">Groq (Llama 3.3 70B)</option>
                  <option value="openrouter">OpenRouter</option>
                  <option value="core">Veronica Core (Zero-Key Offline)</option>
                </select>
              </div>

              <div className="rounded-xl border border-purple-500/30 bg-[#0c041e] p-3 text-[11px] text-purple-200">
                Server env detected — Gemini:{" "}
                {serverStatus?.geminiConfigured ? "YES" : "NO"} · OpenAI:{" "}
                {serverStatus?.openaiConfigured ? "YES" : "NO"} · Groq:{" "}
                {serverStatus?.groqConfigured ? "YES" : "NO"}
              </div>

              <label className="block space-y-1">
                <span className="text-purple-200">Gemini API Key (optional BYOK)</span>
                <input
                  type="password"
                  value={settings.geminiKey}
                  onChange={(e) =>
                    onUpdateSettings({ geminiKey: e.target.value })
                  }
                  placeholder="AIza..."
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-purple-200">OpenAI API Key (optional)</span>
                <input
                  type="password"
                  value={settings.openaiKey}
                  onChange={(e) =>
                    onUpdateSettings({ openaiKey: e.target.value })
                  }
                  placeholder="sk-..."
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-purple-200">Groq API Key (optional)</span>
                <input
                  type="password"
                  value={settings.groqKey}
                  onChange={(e) =>
                    onUpdateSettings({ groqKey: e.target.value })
                  }
                  placeholder="gsk_..."
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-purple-200">OpenRouter API Key (optional)</span>
                <input
                  type="password"
                  value={settings.openrouterKey}
                  onChange={(e) =>
                    onUpdateSettings({ openrouterKey: e.target.value })
                  }
                  placeholder="sk-or-..."
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>

              <div className="flex items-center justify-between gap-2 border-t border-purple-500/30 pt-3">
                <span className="text-[11px] text-purple-300/80">
                  Keys auto-save locally on your device
                </span>
                <button
                  type="button"
                  disabled={testState.busy}
                  onClick={() => void handleTestBrain()}
                  className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3 py-2 font-bold text-white disabled:opacity-50"
                >
                  {testState.busy ? "Testing..." : "Test Brain"}
                </button>
              </div>
              {testState.message && (
                <p
                  className={`rounded-xl bg-[#070212] p-2.5 text-[11px] ${
                    testState.error ? "text-amber-300" : "text-emerald-300"
                  }`}
                >
                  {testState.message}
                </p>
              )}
            </div>
          )}

          {section === "voice" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">
                  Auto-Speak Veronica Replies
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ autoSpeak: !settings.autoSpeak })
                  }
                  className={`rounded-full px-3 py-1 font-bold ${
                    settings.autoSpeak
                      ? "bg-emerald-500/25 text-emerald-200"
                      : "bg-purple-950 text-purple-300"
                  }`}
                >
                  {settings.autoSpeak ? "ON" : "OFF"}
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-purple-200">
                  ElevenLabs API Key (optional; uses Browser Voice if blank)
                </span>
                <input
                  type="password"
                  value={settings.elevenLabsKey}
                  onChange={(e) =>
                    onUpdateSettings({ elevenLabsKey: e.target.value })
                  }
                  placeholder="sk_..."
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-purple-200">ElevenLabs Voice ID</span>
                <input
                  type="text"
                  value={settings.elevenLabsVoiceId}
                  onChange={(e) =>
                    onUpdateSettings({ elevenLabsVoiceId: e.target.value })
                  }
                  placeholder="Voice ID"
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 text-white"
                />
              </label>
            </div>
          )}

          {section === "privacy" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-white">
                    Live Wikipedia Knowledge Lookup
                  </div>
                  <div className="text-[11px] text-purple-200/75">
                    Fetch real factual answers automatically when online
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      webSearchEnabled: !settings.webSearchEnabled,
                    })
                  }
                  className={`rounded-full px-3 py-1 font-bold ${
                    settings.webSearchEnabled
                      ? "bg-emerald-500/25 text-emerald-200"
                      : "bg-purple-950 text-purple-300"
                  }`}
                >
                  {settings.webSearchEnabled ? "ON" : "OFF"}
                </button>
              </div>

              <button
                type="button"
                onClick={onResetAllData}
                className="w-full rounded-xl border border-rose-500/60 bg-rose-950/40 py-2.5 font-bold text-rose-200 hover:bg-rose-900/50"
              >
                Reset Local Veronica Memory &amp; Chats
              </button>
            </div>
          )}

          {section === "backup" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4">
              <label className="flex items-center gap-2 text-[11px] text-purple-200">
                <input
                  type="checkbox"
                  checked={includeSecretsInBackup}
                  onChange={(e) => setIncludeSecretsInBackup(e.target.checked)}
                  className="accent-purple-500"
                />
                <span>
                  Include API keys in export (off by default for safety)
                </span>
              </label>

              <button
                type="button"
                onClick={() => {
                  onExportBackup(includeSecretsInBackup);
                  setBackupNotice({
                    text: includeSecretsInBackup
                      ? "Full backup downloaded (contains API keys — keep private)."
                      : "Safe backup downloaded (API keys redacted).",
                  });
                }}
                className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 py-2.5 font-bold text-white"
              >
                Download Veronica Vault Backup (.json)
              </button>
              <label className="block cursor-pointer rounded-xl border border-purple-400/50 bg-[#0b041c] py-2.5 text-center font-semibold text-purple-100 hover:bg-purple-950/60">
                <span>Restore Backup from .json</span>
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      await onImportBackup(file);
                      setBackupNotice({ text: "Backup restored cleanly!" });
                    } catch (err) {
                      setBackupNotice({
                        text:
                          err instanceof Error
                            ? err.message
                            : "Invalid backup file.",
                        error: true,
                      });
                    }
                  }}
                />
              </label>
              {backupNotice && (
                <p
                  className={`text-center ${
                    backupNotice.error ? "text-rose-300" : "text-emerald-300"
                  }`}
                >
                  {backupNotice.text}
                </p>
              )}
            </div>
          )}

          {section === "about" && (
            <div className="crystal-frame space-y-2 rounded-2xl p-4 text-purple-100">
              <h2 className="text-sm font-bold text-white">Veronica OS v2.0</h2>
              <p>
                Personal Royal-Amethyst AI companion built for JOY — featuring
                multi-model routing, Memory Vault, Skills (BGMI WOW Map Lab,
                Coding Assist, Study &amp; Learning, AI Creation), Tool Nexus,
                Quests, and Voice.
              </p>
              <p className="text-purple-300">
                Public GitHub:{" "}
                <a
                  href="https://github.com/elegant224810/veronica-os-v2"
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  elegant224810/veronica-os-v2
                </a>
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSection(null)}
            className="crystal-tile w-full rounded-xl py-2.5 font-semibold text-purple-100"
          >
            Back to Royal Settings
          </button>
        </div>
      )}
    </div>
  );
}
