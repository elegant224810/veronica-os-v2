"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { BottomDock } from "@/components/BottomDock";
import { ChatView } from "@/components/ChatView";
import {
  CreationStudioView,
  FilesView,
  ModelsView,
  QuestsView,
} from "@/components/ExtrasViews";
import { HomeDashboard } from "@/components/HomeDashboard";
import { LogsView } from "@/components/LogsView";
import { MemoryVaultView } from "@/components/MemoryVaultView";
import { SettingsView } from "@/components/SettingsView";
import { SkillsView } from "@/components/SkillsView";
import { ToolNexusView } from "@/components/ToolNexusView";
import {
  createInitialLogs,
  createInitialMemory,
  createInitialMessages,
  createInitialQuests,
  DEFAULT_SETTINGS,
} from "@/lib/default-data";
import {
  redactSecretsFromSettings,
  sanitizeSettings,
  sanitizeVaultImport,
} from "@/lib/security";
import type {
  ActivityLogItem,
  ChatArtifact,
  ChatMessage,
  MemoryBucket,
  MemoryItem,
  QuestItem,
  ServerIntegrationStatus,
  VeronicaSettings,
  VeronicaStateMutations,
  VeronicaView,
} from "@/lib/types";

const STORAGE_KEY = "veronica_os_vault_v1";

interface PersistedVault {
  settings: VeronicaSettings;
  messages: ChatMessage[];
  memory: MemoryItem[];
  quests: QuestItem[];
  logs: ActivityLogItem[];
}

interface SpeechRecognitionAlt {
  transcript: string;
}
interface SpeechRecognitionRes {
  isFinal: boolean;
  0?: SpeechRecognitionAlt;
}
interface SpeechRecognitionEvt {
  resultIndex: number;
  results: { length: number; [i: number]: SpeechRecognitionRes };
}
interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEvt) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecCtor = new () => SpeechRecLike;

export default function VeronicaApp() {
  const [view, setView] = useState<VeronicaView>("home");
  const [settings, setSettings] = useState<VeronicaSettings>(DEFAULT_SETTINGS);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    createInitialMessages(DEFAULT_SETTINGS.userName)
  );
  const [memory, setMemory] = useState<MemoryItem[]>(createInitialMemory);
  const [quests, setQuests] = useState<QuestItem[]>(createInitialQuests);
  const [logs, setLogs] = useState<ActivityLogItem[]>(createInitialLogs);
  const [serverStatus, setServerStatus] =
    useState<ServerIntegrationStatus | null>(null);

  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const hydratedRef = useRef(false);
  const recRef = useRef<SpeechRecLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedVault>;
        if (parsed.settings) {
          setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        }
        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }
        if (Array.isArray(parsed.memory)) setMemory(parsed.memory);
        if (Array.isArray(parsed.quests)) setQuests(parsed.quests);
        if (Array.isArray(parsed.logs)) setLogs(parsed.logs);
      }
    } catch {
      // ignore invalid storage
    }
    hydratedRef.current = true;

    fetch("/api/status")
      .then((r) => r.json())
      .then((s: ServerIntegrationStatus) => setServerStatus(s))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const payload: PersistedVault = {
        settings,
        messages: messages.slice(-60),
        memory,
        quests,
        logs: logs.slice(0, 80),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [settings, messages, memory, quests, logs]);

  const appendLog = useCallback(
    (category: "tasks" | "system", title: string, detail: string) => {
      setLogs((prev) => [
        {
          id: crypto.randomUUID(),
          category,
          title,
          detail,
          timestamp: new Date().toISOString(),
        },
        ...prev.slice(0, 79),
      ]);
    },
    []
  );

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  const speakBrowser = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const femalePref =
        voices.find(
          (v) =>
            /en/i.test(v.lang) &&
            /(female|samantha|victoria|karen|zira|aria|google us english)/i.test(
              v.name
            )
        ) || voices.find((v) => /^en/i.test(v.lang));
      if (femalePref) utter.voice = femalePref;
      utter.pitch = settings.voicePitch || 1.08;
      utter.rate = settings.voiceRate || 1.02;
      setSpeaking(true);
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utter);
    },
    [settings.voicePitch, settings.voiceRate]
  );

  const speakText = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      stopAudio();
      setSpeaking(true);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            apiKey: settings.elevenLabsKey,
            voiceId: settings.elevenLabsVoiceId,
          }),
        });
        const ct = res.headers.get("content-type") || "";
        if (!res.ok || ct.includes("application/json")) {
          speakBrowser(text);
          return;
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          setSpeaking(false);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          speakBrowser(text);
        };
        try {
          await audio.play();
        } catch {
          URL.revokeObjectURL(url);
          audioRef.current = null;
          speakBrowser(text);
        }
      } catch {
        speakBrowser(text);
      }
    },
    [
      settings.elevenLabsKey,
      settings.elevenLabsVoiceId,
      speakBrowser,
      stopAudio,
    ]
  );

  const applyMutations = useCallback(
    (mutations?: VeronicaStateMutations) => {
      if (!mutations) return;
      const now = new Date().toISOString();

      if (mutations.memoryAdds?.length) {
        setMemory((prev) => [
          ...mutations.memoryAdds!.map((m) => ({
            id: crypto.randomUUID(),
            bucket: m.bucket,
            title: m.title,
            content: m.content,
            tags: m.tags ?? [],
            dueAt: m.dueAt,
            createdAt: now,
            updatedAt: now,
          })),
          ...prev,
        ]);
      }

      if (mutations.questAdds?.length) {
        setQuests((prev) => [
          ...mutations.questAdds!.map((q) => ({
            id: crypto.randomUUID(),
            title: q.title,
            category: q.category,
            xp: q.xp,
            completed: false,
            createdAt: now,
          })),
          ...prev,
        ]);
      }

      if (mutations.logAdds?.length) {
        setLogs((prev) => [
          ...mutations.logAdds!.map((l) => ({
            id: crypto.randomUUID(),
            category: l.category,
            title: l.title,
            detail: l.detail,
            timestamp: now,
          })),
          ...prev.slice(0, 75),
        ]);
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (text: string, skillHint?: string) => {
      const clean = text.trim();
      if (!clean || thinking) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        text: clean,
        timestamp: new Date().toISOString(),
      };
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setView("chat");
      setThinking(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: clean,
            history: nextHistory.slice(-10).map((m) => ({
              role: m.role,
              text: m.text,
            })),
            memory,
            quests,
            settings,
            skillHint,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          providerUsed?: string;
          skillBadge?: string;
          artifacts?: ChatArtifact[];
          stateMutations?: VeronicaStateMutations;
          notice?: string;
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || "Brain request failed");
        }

        applyMutations(data.stateMutations);
        const replyText = data.reply || "Ready!";
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: replyText,
            timestamp: new Date().toISOString(),
            providerUsed: data.providerUsed,
            skillBadge: data.skillBadge,
            artifacts: data.artifacts,
          },
        ]);

        if (data.notice) {
          showToast(data.notice);
        }

        if (settings.autoSpeak) {
          void speakText(replyText);
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Could not reach Veronica Brain";
        showToast(msg);
      } finally {
        setThinking(false);
      }
    },
    [
      applyMutations,
      memory,
      messages,
      quests,
      settings,
      showToast,
      speakText,
      thinking,
    ]
  );

  const toggleVoiceMic = useCallback(() => {
    if (speaking) {
      stopAudio();
      return;
    }
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      showToast("Voice mic requires Chrome/Safari HTTPS or localhost.");
      return;
    }

    const rec = new Ctor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (e) => {
      let transcript = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const alt = e.results[i]?.[0]?.transcript;
        if (alt) transcript += ` ${alt}`;
      }
      setListening(false);
      if (transcript.trim()) {
        void sendMessage(transcript.trim());
      }
    };
    rec.onerror = () => {
      setListening(false);
      showToast("Mic permission blocked or unavailable — use HTTPS/Chrome or text bar.");
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }, [listening, sendMessage, showToast, speaking, stopAudio]);

  const activeProviderLabel =
    settings.provider === "core"
      ? "Core Engine"
      : settings.provider === "auto"
        ? settings.geminiKey || serverStatus?.geminiConfigured
          ? "Auto (Gemini)"
          : settings.openaiKey || serverStatus?.openaiConfigured
            ? "Auto (OpenAI)"
            : settings.groqKey || serverStatus?.groqConfigured
              ? "Auto (Groq)"
              : "Auto (Core)"
        : settings.provider.toUpperCase();

  return (
    <div
      data-theme={settings.theme}
      className="mx-auto flex min-h-dvh max-w-md flex-col bg-[#080314]/85 shadow-[0_0_60px_rgba(139,92,246,0.28)] sm:my-3 sm:min-h-[calc(100dvh-24px)] sm:rounded-[34px] sm:border sm:border-purple-400/40"
    >
      {toast && (
        <div className="crystal-frame fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full px-4 py-1.5 text-xs font-semibold text-white">
          {toast}
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {view === "home" && (
          <HomeDashboard
            userName={settings.userName || "JOY"}
            activeProviderLabel={activeProviderLabel}
            memoryCount={memory.length}
            openQuestCount={quests.filter((q) => !q.completed).length}
            listening={listening}
            speaking={speaking}
            onToggleMic={toggleVoiceMic}
            onSendPrompt={(txt) => void sendMessage(txt)}
            onNavigate={setView}
            onQuickAttachFile={() => setView("files")}
            onOpenNotifications={() => setView("quests")}
          />
        )}

        {view === "chat" && (
          <ChatView
            messages={messages}
            thinking={thinking}
            listening={listening}
            onBack={() => setView("home")}
            onSend={(txt) => sendMessage(txt)}
            onToggleMic={toggleVoiceMic}
            onClearChat={() => {
              setMessages(createInitialMessages(settings.userName || "JOY"));
              showToast("Chat reset cleanly");
            }}
            onSpeakText={(txt) => void speakText(txt)}
            onSaveArtifact={(artifact) => {
              const now = new Date().toISOString();
              const bucket: MemoryBucket =
                artifact.kind === "code"
                  ? "files"
                  : artifact.kind === "wow_map" || artifact.kind === "image_prompt"
                    ? "ideas"
                    : "notes";
              setMemory((prev) => [
                {
                  id: crypto.randomUUID(),
                  bucket,
                  title: artifact.title,
                  content: artifact.body,
                  tags: [artifact.kind],
                  createdAt: now,
                  updatedAt: now,
                },
                ...prev,
              ]);
              appendLog("tasks", `Saved ${artifact.title}`, `Stored in ${bucket}`);
              showToast(`Saved to Memory Vault (${bucket})`);
            }}
          />
        )}

        {view === "memory" && (
          <MemoryVaultView
            memory={memory}
            conversationsCount={messages.length}
            messages={messages}
            onBack={() => setView("home")}
            onAddItem={(item: {
              bucket: MemoryBucket;
              title: string;
              content: string;
              dueAt?: string;
            }) => {
              const now = new Date().toISOString();
              setMemory((prev) => [
                {
                  id: crypto.randomUUID(),
                  bucket: item.bucket,
                  title: item.title,
                  content: item.content,
                  tags: [item.bucket],
                  dueAt: item.dueAt,
                  createdAt: now,
                  updatedAt: now,
                },
                ...prev,
              ]);
              appendLog("system", "Synced Memory Vault", `Added ${item.title}`);
              showToast("Saved to Memory Vault");
            }}
            onDeleteItem={(id) =>
              setMemory((prev) => prev.filter((m) => m.id !== id))
            }
            onToggleReminder={(id) =>
              setMemory((prev) =>
                prev.map((m) =>
                  m.id === id ? { ...m, completed: !m.completed } : m
                )
              )
            }
          />
        )}

        {view === "skills" && (
          <SkillsView
            onBack={() => setView("home")}
            onRunSkillPrompt={(prompt, hint) => void sendMessage(prompt, hint)}
          />
        )}

        {view === "tools" && (
          <ToolNexusView
            onBack={() => setView("home")}
            onLogActivity={(title, detail) => appendLog("tasks", title, detail)}
            onOpenCreation={() => setView("creation")}
          />
        )}

        {view === "logs" && (
          <LogsView
            logs={logs}
            onBack={() => setView("home")}
            onClearLogs={() => {
              setLogs([]);
              showToast("Activity logs cleared");
            }}
          />
        )}

        {view === "settings" && (
          <SettingsView
            settings={settings}
            serverStatus={serverStatus}
            onUpdateSettings={(patch) =>
              setSettings((prev) => ({ ...prev, ...patch }))
            }
            onExportBackup={(includeSecrets) => {
              const exportedSettings = includeSecrets
                ? sanitizeSettings(settings)
                : redactSecretsFromSettings(sanitizeSettings(settings));
              const blob = new Blob(
                [
                  JSON.stringify(
                    {
                      settings: exportedSettings,
                      messages,
                      memory,
                      quests,
                      logs,
                    },
                    null,
                    2
                  ),
                ],
                { type: "application/json" }
              );
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "veronica-backup.json";
              a.click();
              URL.revokeObjectURL(url);
              appendLog(
                "system",
                "Backup Downloaded",
                includeSecrets ? "veronica-backup.json (with keys)" : "veronica-backup.json (safe)"
              );
            }}
            onImportBackup={async (file) => {
              const txt = await file.text();
              const raw = JSON.parse(txt) as unknown;
              const sanitized = sanitizeVaultImport(raw);
              if (sanitized.settings) setSettings(sanitized.settings);
              if (sanitized.messages) setMessages(sanitized.messages);
              if (sanitized.memory) setMemory(sanitized.memory);
              if (sanitized.quests) setQuests(sanitized.quests);
              if (sanitized.logs) setLogs(sanitized.logs);
              appendLog("system", "Backup Restored", file.name);
            }}
            onResetAllData={() => {
              setMessages(createInitialMessages(settings.userName || "JOY"));
              setMemory(createInitialMemory());
              setQuests(createInitialQuests());
              setLogs(createInitialLogs());
              localStorage.removeItem(STORAGE_KEY);
              showToast("Reset local Veronica vault");
            }}
            onBack={() => setView("home")}
          />
        )}

        {view === "quests" && (
          <QuestsView
            quests={quests}
            onBack={() => setView("home")}
            onAddQuest={(title, category) => {
              setQuests((prev) => [
                {
                  id: crypto.randomUUID(),
                  title,
                  category,
                  xp: 50,
                  completed: false,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
              appendLog("tasks", `Created Quest: ${title}`, "+50 XP");
            }}
            onToggleQuest={(id) =>
              setQuests((prev) =>
                prev.map((q) =>
                  q.id === id ? { ...q, completed: !q.completed } : q
                )
              )
            }
            onDeleteQuest={(id) =>
              setQuests((prev) => prev.filter((q) => q.id !== id))
            }
          />
        )}

        {view === "files" && (
          <FilesView
            files={memory.filter((m) => m.bucket === "files")}
            onBack={() => setView("home")}
            onAddFile={(name, content) => {
              const now = new Date().toISOString();
              setMemory((prev) => [
                {
                  id: crypto.randomUUID(),
                  bucket: "files",
                  title: name,
                  content,
                  tags: ["file"],
                  createdAt: now,
                  updatedAt: now,
                },
                ...prev,
              ]);
              appendLog("tasks", `Uploaded File: ${name}`, "Saved to Vault");
              showToast(`Saved ${name}`);
            }}
            onAnalyzeWithVeronica={(name, content) =>
              void sendMessage(
                `Explain and analyze my file "${name}":\n\n${content.slice(0, 1500)}`,
                "coding"
              )
            }
          />
        )}

        {view === "models" && (
          <ModelsView
            activeProvider={settings.provider}
            onSelectProvider={(p) => {
              setSettings((prev) => ({ ...prev, provider: p }));
              appendLog("system", "Switched AI Model", p.toUpperCase());
              showToast(`Active model: ${p.toUpperCase()}`);
            }}
            onOpenRoyalSettings={() => setView("settings")}
            onBack={() => setView("home")}
          />
        )}

        {view === "creation" && (
          <CreationStudioView
            settings={settings}
            onBack={() => setView("home")}
            onOpenSkills={() => setView("skills")}
            onGeneratePromptInChat={(prompt) =>
              void sendMessage(prompt, "creation")
            }
            onLogCreation={(title) =>
              appendLog("tasks", "Generated Image (Anime)", title)
            }
          />
        )}
      </div>

      <BottomDock
        activeView={view}
        onNavigate={setView}
        onCenterCrystalTap={toggleVoiceMic}
        listening={listening}
      />
    </div>
  );
}
