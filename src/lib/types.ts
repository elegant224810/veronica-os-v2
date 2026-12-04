export type VeronicaView =
  | "home"
  | "chat"
  | "memory"
  | "skills"
  | "tools"
  | "quests"
  | "files"
  | "creation"
  | "models"
  | "logs"
  | "settings";

export type ProviderId =
  | "auto"
  | "gemini"
  | "openai"
  | "groq"
  | "openrouter"
  | "core";

export type ThemeAccent = "royal-amethyst" | "crimson-nova" | "astral-cyan";

export type MemoryBucket =
  | "conversations"
  | "notes"
  | "ideas"
  | "files"
  | "reminders";

export interface MemoryItem {
  id: string;
  bucket: MemoryBucket;
  title: string;
  content: string;
  tags: string[];
  pinned?: boolean;
  completed?: boolean;
  dueAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestItem {
  id: string;
  title: string;
  category: "gaming" | "creation" | "coding" | "study" | "daily";
  xp: number;
  completed: boolean;
  createdAt: string;
}

export interface ActivityLogItem {
  id: string;
  category: "tasks" | "system";
  title: string;
  detail: string;
  timestamp: string;
}

export interface ChatArtifact {
  kind: "code" | "wow_map" | "study_quiz" | "image_prompt" | "web_fact" | "stock";
  title: string;
  subtitle?: string;
  body: string;
  language?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp: string;
  providerUsed?: string;
  skillBadge?: string;
  artifacts?: ChatArtifact[];
}

export interface VeronicaSettings {
  userName: string;
  theme: ThemeAccent;
  provider: ProviderId;
  geminiKey: string;
  geminiModel: string;
  openaiKey: string;
  openaiModel: string;
  groqKey: string;
  groqModel: string;
  openrouterKey: string;
  openrouterModel: string;
  elevenLabsKey: string;
  elevenLabsVoiceId: string;
  autoSpeak: boolean;
  voicePitch: number;
  voiceRate: number;
  webSearchEnabled: boolean;
}

export interface VeronicaStateMutations {
  memoryAdds?: Array<{
    bucket: MemoryBucket;
    title: string;
    content: string;
    tags?: string[];
    dueAt?: string;
  }>;
  questAdds?: Array<{
    title: string;
    category: QuestItem["category"];
    xp: number;
  }>;
  logAdds?: Array<{
    category: "tasks" | "system";
    title: string;
    detail: string;
  }>;
}

export interface ServerIntegrationStatus {
  geminiConfigured: boolean;
  openaiConfigured: boolean;
  groqConfigured: boolean;
  openrouterConfigured: boolean;
  elevenLabsConfigured: boolean;
}
