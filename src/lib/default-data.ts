import type {
  ActivityLogItem,
  ChatMessage,
  MemoryItem,
  QuestItem,
  VeronicaSettings,
} from "./types";

export const DEFAULT_SETTINGS: VeronicaSettings = {
  userName: "JOY",
  theme: "royal-amethyst",
  provider: "auto",
  geminiKey: "",
  geminiModel: "gemini-2.5-flash",
  openaiKey: "",
  openaiModel: "gpt-4o-mini",
  groqKey: "",
  groqModel: "llama-3.3-70b-versatile",
  openrouterKey: "",
  openrouterModel: "meta-llama/llama-3.3-70b-instruct:free",
  elevenLabsKey: "",
  elevenLabsVoiceId: "",
  autoSpeak: true,
  voicePitch: 1.08,
  voiceRate: 1.02,
  webSearchEnabled: true,
};

export function createInitialMessages(userName = "JOY"): ChatMessage[] {
  return [
    {
      id: "msg-welcome-1",
      role: "assistant",
      text: `I'm here, ${userName}! ✨ You can ask me anything — from ideas, creation, study, gaming, coding, or even just to talk~ ♡`,
      timestamp: new Date().toISOString(),
      providerUsed: "Veronica Core",
    },
  ];
}

export function createInitialMemory(): MemoryItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: "mem-1",
      bucket: "notes",
      title: "Preferred Style & Tone",
      content: "Keep responses sharp, playful, royal-violet themed, and actionable.",
      tags: ["profile"],
      pinned: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "mem-2",
      bucket: "ideas",
      title: "Crystal Citadel — BGMI WOW 4v4 Map",
      content:
        "Floating amethyst platforms with 48-degree jump pads, mid-map crystal power crate, and storm ring finale.",
      tags: ["bgmi", "wow"],
      pinned: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "mem-3",
      bucket: "reminders",
      title: "Test new WOW Map jump pad angles",
      content: "Check North/South spawn timing parity in 4v4 room.",
      tags: ["gaming"],
      completed: false,
      dueAt: "Today, 8:00 PM",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "mem-4",
      bucket: "files",
      title: "starter_bot.py",
      content: "Async Python bot command template saved in Memory Vault.",
      tags: ["python", "code"],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createInitialQuests(): QuestItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: "q-1",
      title: "Design 1 BGMI WOW Map Blueprint",
      category: "gaming",
      xp: 100,
      completed: false,
      createdAt: now,
    },
    {
      id: "q-2",
      title: "Configure your favorite AI Model in Royal Settings",
      category: "daily",
      xp: 50,
      completed: false,
      createdAt: now,
    },
    {
      id: "q-3",
      title: "Generate an Anime Crystal Art Prompt",
      category: "creation",
      xp: 75,
      completed: true,
      createdAt: now,
    },
  ];
}

export function createInitialLogs(): ActivityLogItem[] {
  const now = Date.now();
  return [
    {
      id: "log-1",
      category: "tasks",
      title: "Discussed WOW map idea",
      detail: "Crystal Nexus 4v4 arena concept logged",
      timestamp: new Date(now - 20 * 60_000).toISOString(),
    },
    {
      id: "log-2",
      category: "tasks",
      title: "Generated Image (Anime)",
      detail: "Royal Amethyst Veronica portrait ready",
      timestamp: new Date(now - 95 * 60_000).toISOString(),
    },
    {
      id: "log-3",
      category: "tasks",
      title: "Created Task: Map Design",
      detail: "Quest added to Quests tracker (+100 XP)",
      timestamp: new Date(now - 140 * 60_000).toISOString(),
    },
    {
      id: "log-4",
      category: "system",
      title: "Synced Memory Vault",
      detail: "All notes, ideas, files, and reminders healthy",
      timestamp: new Date(now - 220 * 60_000).toISOString(),
    },
  ];
}
