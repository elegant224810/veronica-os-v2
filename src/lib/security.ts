import type {
  ActivityLogItem,
  ChatMessage,
  MemoryBucket,
  MemoryItem,
  ProviderId,
  QuestItem,
  ThemeAccent,
  VeronicaSettings,
} from "./types";
import { DEFAULT_SETTINGS } from "./default-data";

const SECRET_PATTERNS: Array<{ regex: RegExp; label: string }> = [
  { regex: /AIza[0-9A-Za-z_-]{20,}/, label: "Google/Gemini API key" },
  { regex: /\bsk-or-[A-Za-z0-9_-]{16,}\b/, label: "OpenRouter API key" },
  { regex: /\bsk-[A-Za-z0-9_-]{16,}\b/, label: "OpenAI/API secret key" },
  { regex: /\bsk_[A-Za-z0-9]{16,}\b/, label: "ElevenLabs API key" },
  { regex: /\bgsk_[A-Za-z0-9]{16,}\b/, label: "Groq API key" },
  { regex: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/, label: "GitHub token" },
  { regex: /\bya29\.[0-9A-Za-z_-]{20,}\b/, label: "Google OAuth token" },
  { regex: /\bBearer\s+[A-Za-z0-9._-]{16,}/i, label: "Bearer token" },
  {
    regex: /\b(password|passcode|pin|otp|client_secret|private_key|api[_-]?key)\s*[:=]\s*\S+/i,
    label: "Credential or password",
  },
  {
    regex: /\b(?:\d[ -]*?){13,16}\b/,
    label: "Payment card or sensitive numeric identifier",
  },
];

export function containsSensitiveSecret(text: string): {
  sensitive: boolean;
  reason?: string;
} {
  for (const p of SECRET_PATTERNS) {
    if (p.regex.test(text)) {
      return {
        sensitive: true,
        reason: `Blocked storing ${p.label} in Memory Vault. Keep secrets in Royal Settings or .env only.`,
      };
    }
  }
  return { sensitive: false };
}

export function scrubSecretsFromError(message: string): string {
  return message
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, "[REDACTED_KEY]")
    .replace(/\b(sk-or-|sk-|sk_|gsk_|gh[pousr]_)[A-Za-z0-9_-]{8,}/g, "[REDACTED_KEY]")
    .replace(/([?&]key=)[^&\s]+/gi, "$1[REDACTED]")
    .slice(0, 140);
}

const VALID_THEMES = new Set<ThemeAccent>([
  "royal-amethyst",
  "crimson-nova",
  "astral-cyan",
]);

const VALID_PROVIDERS = new Set<ProviderId>([
  "auto",
  "gemini",
  "openai",
  "groq",
  "openrouter",
  "core",
]);

function safeString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== "string") return fallback;
  return val.trim().slice(0, maxLen);
}

export function sanitizeSettings(
  input: unknown,
  fallback: VeronicaSettings = DEFAULT_SETTINGS
): VeronicaSettings {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ...fallback };
  }
  const obj = input as Record<string, unknown>;
  const theme = VALID_THEMES.has(obj.theme as ThemeAccent)
    ? (obj.theme as ThemeAccent)
    : fallback.theme;
  const provider = VALID_PROVIDERS.has(obj.provider as ProviderId)
    ? (obj.provider as ProviderId)
    : fallback.provider;

  const pitch =
    typeof obj.voicePitch === "number" && Number.isFinite(obj.voicePitch)
      ? Math.min(2, Math.max(0.5, obj.voicePitch))
      : fallback.voicePitch;
  const rate =
    typeof obj.voiceRate === "number" && Number.isFinite(obj.voiceRate)
      ? Math.min(2, Math.max(0.5, obj.voiceRate))
      : fallback.voiceRate;

  return {
    userName: safeString(obj.userName, fallback.userName, 40) || "JOY",
    theme,
    provider,
    geminiKey: safeString(obj.geminiKey, fallback.geminiKey, 200),
    geminiModel: safeString(obj.geminiModel, fallback.geminiModel, 80) || DEFAULT_SETTINGS.geminiModel,
    openaiKey: safeString(obj.openaiKey, fallback.openaiKey, 200),
    openaiModel: safeString(obj.openaiModel, fallback.openaiModel, 80) || DEFAULT_SETTINGS.openaiModel,
    groqKey: safeString(obj.groqKey, fallback.groqKey, 200),
    groqModel: safeString(obj.groqModel, fallback.groqModel, 80) || DEFAULT_SETTINGS.groqModel,
    openrouterKey: safeString(obj.openrouterKey, fallback.openrouterKey, 200),
    openrouterModel:
      safeString(obj.openrouterModel, fallback.openrouterModel, 100) ||
      DEFAULT_SETTINGS.openrouterModel,
    elevenLabsKey: safeString(obj.elevenLabsKey, fallback.elevenLabsKey, 200),
    elevenLabsVoiceId: safeString(
      obj.elevenLabsVoiceId,
      fallback.elevenLabsVoiceId,
      80
    ),
    autoSpeak:
      typeof obj.autoSpeak === "boolean" ? obj.autoSpeak : fallback.autoSpeak,
    voicePitch: pitch,
    voiceRate: rate,
    webSearchEnabled:
      typeof obj.webSearchEnabled === "boolean"
        ? obj.webSearchEnabled
        : fallback.webSearchEnabled,
  };
}

export function redactSecretsFromSettings(
  settings: VeronicaSettings
): VeronicaSettings {
  return {
    ...settings,
    geminiKey: "",
    openaiKey: "",
    groqKey: "",
    openrouterKey: "",
    elevenLabsKey: "",
  };
}

const VALID_BUCKETS = new Set<MemoryBucket>([
  "conversations",
  "notes",
  "ideas",
  "files",
  "reminders",
]);

export function sanitizeVaultImport(raw: unknown): {
  settings?: VeronicaSettings;
  messages?: ChatMessage[];
  memory?: MemoryItem[];
  quests?: QuestItem[];
  logs?: ActivityLogItem[];
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Backup JSON must be an object.");
  }
  const obj = raw as Record<string, unknown>;
  const out: ReturnType<typeof sanitizeVaultImport> = {};

  if (obj.settings && typeof obj.settings === "object") {
    out.settings = sanitizeSettings(obj.settings);
  }

  if (Array.isArray(obj.messages)) {
    out.messages = obj.messages
      .filter(
        (m): m is ChatMessage =>
          Boolean(m) &&
          typeof m === "object" &&
          typeof (m as ChatMessage).id === "string" &&
          ((m as ChatMessage).role === "user" ||
            (m as ChatMessage).role === "assistant") &&
          typeof (m as ChatMessage).text === "string"
      )
      .slice(-60)
      .map((m) => ({
        ...m,
        text: m.text.slice(0, 6000),
        timestamp:
          typeof m.timestamp === "string" && !Number.isNaN(Date.parse(m.timestamp))
            ? m.timestamp
            : new Date().toISOString(),
      }));
  }

  if (Array.isArray(obj.memory)) {
    out.memory = obj.memory
      .filter(
        (m): m is MemoryItem =>
          Boolean(m) &&
          typeof m === "object" &&
          typeof (m as MemoryItem).id === "string" &&
          VALID_BUCKETS.has((m as MemoryItem).bucket) &&
          typeof (m as MemoryItem).title === "string" &&
          typeof (m as MemoryItem).content === "string" &&
          !containsSensitiveSecret(
            `${(m as MemoryItem).title} ${(m as MemoryItem).content}`
          ).sensitive
      )
      .slice(0, 100);
  }

  if (Array.isArray(obj.quests)) {
    out.quests = obj.quests
      .filter(
        (q): q is QuestItem =>
          Boolean(q) &&
          typeof q === "object" &&
          typeof (q as QuestItem).id === "string" &&
          typeof (q as QuestItem).title === "string"
      )
      .slice(0, 100)
      .map((q) => ({
        id: q.id,
        title: q.title.slice(0, 160),
        category: q.category || "daily",
        xp: typeof q.xp === "number" && Number.isFinite(q.xp) ? q.xp : 50,
        completed: Boolean(q.completed),
        createdAt:
          typeof q.createdAt === "string" ? q.createdAt : new Date().toISOString(),
      }));
  }

  if (Array.isArray(obj.logs)) {
    out.logs = obj.logs
      .filter(
        (l): l is ActivityLogItem =>
          Boolean(l) &&
          typeof l === "object" &&
          typeof (l as ActivityLogItem).id === "string" &&
          typeof (l as ActivityLogItem).title === "string"
      )
      .slice(0, 80)
      .map((l) => ({
        id: l.id,
        category: l.category === "system" ? "system" : "tasks",
        title: l.title.slice(0, 140),
        detail: typeof l.detail === "string" ? l.detail.slice(0, 200) : "",
        timestamp:
          typeof l.timestamp === "string" && !Number.isNaN(Date.parse(l.timestamp))
            ? l.timestamp
            : new Date().toISOString(),
      }));
  }

  if (
    !out.settings &&
    !out.messages &&
    !out.memory &&
    !out.quests &&
    !out.logs
  ) {
    throw new Error("Backup file does not contain valid Veronica Vault sections.");
  }

  return out;
}
