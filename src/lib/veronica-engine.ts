import { evaluateMathExpression, extractMathCandidate } from "./math-eval";
import {
  containsSensitiveSecret,
  sanitizeSettings,
  scrubSecretsFromError,
} from "./security";
import {
  buildCodingSnippet,
  buildImagePrompt,
  buildStudyGuide,
  buildWowMapBlueprint,
} from "./skills-tools";
import type {
  ChatArtifact,
  ChatMessage,
  MemoryItem,
  ProviderId,
  QuestItem,
  VeronicaSettings,
  VeronicaStateMutations,
} from "./types";

export interface RunVeronicaInput {
  message: string;
  history: Array<Pick<ChatMessage, "role" | "text">>;
  memory: MemoryItem[];
  quests: QuestItem[];
  settings: Partial<VeronicaSettings>;
  skillHint?: string;
}

export interface RunVeronicaOutput {
  reply: string;
  providerUsed: string;
  skillBadge?: string;
  artifacts: ChatArtifact[];
  stateMutations: VeronicaStateMutations;
  notice?: string;
}

const STOCK_ALIASES: Record<string, string> = {
  NVIDIA: "NVDA",
  APPLE: "AAPL",
  TESLA: "TSLA",
  GOOGLE: "GOOGL",
  MICROSOFT: "MSFT",
  RELIANCE: "RELIANCE.NS",
  TCS: "TCS.NS",
  INFOSYS: "INFY.NS",
};

function resolveKeys(settings: VeronicaSettings) {
  return {
    geminiKey: (settings.geminiKey || process.env.GEMINI_KEY || process.env.GEMINI_API_KEY || "").trim(),
    geminiModel: (settings.geminiModel || process.env.GEMINI_MODEL || "gemini-2.5-flash").trim(),
    openaiKey: (settings.openaiKey || process.env.OPENAI_API_KEY || "").trim(),
    openaiModel: (settings.openaiModel || process.env.OPENAI_MODEL || "gpt-4o-mini").trim(),
    groqKey: (settings.groqKey || process.env.GROQ_API_KEY || "").trim(),
    groqModel: (settings.groqModel || process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim(),
    openrouterKey: (settings.openrouterKey || process.env.OPENROUTER_API_KEY || "").trim(),
    openrouterModel: (
      settings.openrouterModel ||
      process.env.OPENROUTER_MODEL ||
      "meta-llama/llama-3.3-70b-instruct:free"
    ).trim(),
  };
}

async function fetchWikipediaSummary(query: string): Promise<ChatArtifact | null> {
  try {
    const cleaned = query
      .replace(/^(who is|who was|what is|what are|tell me about|define|explain|search|lookup)\s+/i, "")
      .replace(/[?!.]+$/g, "")
      .trim();
    if (!cleaned || cleaned.length > 80) return null;

    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      cleaned
    )}&limit=1&namespace=0&format=json`;
    const sr = await fetch(searchUrl, { signal: AbortSignal.timeout(4500) });
    if (!sr.ok) return null;
    const sdata = (await sr.json()) as [string, string[]];
    const title = sdata?.[1]?.[0];
    if (!title) return null;

    const sumRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!sumRes.ok) return null;
    const summary = (await sumRes.json()) as {
      title?: string;
      description?: string;
      extract?: string;
    };
    if (!summary.extract) return null;

    return {
      kind: "web_fact",
      title: summary.title || title,
      subtitle: summary.description || "Wikipedia Live Knowledge",
      body: summary.extract.slice(0, 650),
    };
  } catch {
    return null;
  }
}

async function fetchLiveStockQuote(rawText: string): Promise<ChatArtifact | null> {
  const lower = rawText.toLowerCase();
  let symbol = "";
  for (const [alias, ticker] of Object.entries(STOCK_ALIASES)) {
    if (lower.includes(alias.toLowerCase()) || lower.includes(ticker.toLowerCase())) {
      symbol = ticker;
      break;
    }
  }
  if (!symbol) {
    const token = rawText.match(/\b([A-Z]{2,6}(?:\.[A-Z]{2})?)\b/)?.[1];
    if (token && !["BGMI", "WOW", "HTML", "CSS", "JSON", "API", "AI"].includes(token)) {
      symbol = token;
    }
  }
  if (!symbol) return null;

  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`,
      {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; VeronicaOS/2.0)" },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            symbol?: string;
            shortName?: string;
            currency?: string;
            regularMarketPrice?: number;
            chartPreviousClose?: number;
          };
        }>;
      };
    };
    const meta = data.chart?.result?.[0]?.meta;
    if (!meta || typeof meta.regularMarketPrice !== "number") return null;
    const price = meta.regularMarketPrice;
    const prev = meta.chartPreviousClose ?? price;
    const pct = prev > 0 ? ((price - prev) / prev) * 100 : 0;
    return {
      kind: "stock",
      title: `${meta.shortName || symbol} (${meta.symbol || symbol})`,
      subtitle: "Live Market Snapshot (Informational Only)",
      body: `Price: ${price.toFixed(2)} ${meta.currency || "USD"} (${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%)\nNote: Informational only — not financial advice.`,
    };
  } catch {
    return null;
  }
}

function detectIntentAndTools(
  message: string,
  memory: MemoryItem[],
  quests: QuestItem[],
  userName: string,
  skillHint?: string
): {
  skillBadge?: string;
  artifacts: ChatArtifact[];
  mutations: VeronicaStateMutations;
  directCoreReply?: string;
} {
  const stripped = message
    .trim()
    .replace(/^(?:hey\s+)?veronica[,:\s]+/i, "")
    .trim();
  const lower = stripped.toLowerCase();
  const artifacts: ChatArtifact[] = [];
  const mutations: VeronicaStateMutations = {};
  let skillBadge = skillHint;
  let directCoreReply: string | undefined;

  const rememberMatch = stripped.match(
    /^(?:remember(?:\s+that)?|save\s+note|note\s+this|yaad\s+rakhna)[:\s]+(.+)/i
  );
  const ideaMatch = stripped.match(/^(?:save\s+idea|idea)[:\s]+(.+)/i);
  const questMatch = stripped.match(
    /^(?:add\s+quest|new\s+quest|create\s+task|add\s+task)[:\s]+(.+)/i
  );
  const remindMatch = stripped.match(
    /^(?:remind\s+me(?:\s+to)?|set\s+reminder)[:\s]+(.+)/i
  );

  const memCandidate =
    rememberMatch?.[1] || ideaMatch?.[1] || questMatch?.[1] || remindMatch?.[1];
  if (memCandidate) {
    const val = memCandidate.trim();
    const secretCheck = containsSensitiveSecret(val);
    if (secretCheck.sensitive) {
      directCoreReply = secretCheck.reason;
    } else if (rememberMatch) {
      mutations.memoryAdds = [
        { bucket: "notes", title: val.slice(0, 48), content: val, tags: ["memory"] },
      ];
      mutations.logAdds = [
        { category: "tasks", title: "Saved Personal Note", detail: val.slice(0, 80) },
      ];
      directCoreReply = `Saved to your Memory Vault under Personal Notes: "${val}"`;
    } else if (ideaMatch) {
      mutations.memoryAdds = [
        { bucket: "ideas", title: val.slice(0, 48), content: val, tags: ["idea"] },
      ];
      mutations.logAdds = [
        { category: "tasks", title: "Logged Idea & Plan", detail: val.slice(0, 80) },
      ];
      directCoreReply = `Stored in Ideas & Plans: "${val}"`;
    } else if (questMatch) {
      mutations.questAdds = [{ title: val.slice(0, 140), category: "daily", xp: 50 }];
      mutations.logAdds = [
        { category: "tasks", title: `Created Quest: ${val.slice(0, 40)}`, detail: "+50 XP" },
      ];
      directCoreReply = `Quest added (+50 XP): "${val}"`;
    } else if (remindMatch) {
      mutations.memoryAdds = [
        { bucket: "reminders", title: val.slice(0, 48), content: val, tags: ["reminder"] },
      ];
      mutations.logAdds = [
        { category: "tasks", title: "Added Reminder", detail: val.slice(0, 80) },
      ];
      directCoreReply = `Reminder saved in Memory Vault: "${val}"`;
    }
  }

  // Safe arithmetic evaluation
  const mathExpr = extractMathCandidate(stripped);
  if (mathExpr) {
    const val = evaluateMathExpression(mathExpr);
    if (val !== null) {
      skillBadge = skillBadge || "Utility Math";
      artifacts.push({
        kind: "web_fact",
        title: `Calculated: ${mathExpr}`,
        subtitle: "Instant Precision Result",
        body: `Result = ${val}`,
      });
    }
  }

  // Respect explicit skillHint first, then coding/study/creation before generic bgmi keyword
  const isCodingIntent =
    skillHint === "coding" ||
    /\b(html|css|python|javascript|typescript|react|code|script|bot|function|debug)\b/i.test(lower);
  const isWowIntent =
    skillHint === "wow" ||
    /\b(wow map|wow mode|tdm map|parkour map|1v1 arena)\b/i.test(lower) ||
    (/\bbgmi\b/i.test(lower) && !isCodingIntent);
  const isStudyIntent =
    skillHint === "study" ||
    /\b(study|quiz|flashcard|summarize|teach me)\b/i.test(lower);
  const isCreationIntent =
    skillHint === "creation" ||
    /\b(image prompt|anime art|generate image|wallpaper|thumbnail|story idea)\b/i.test(lower);

  if (isWowIntent) {
    skillBadge = "WOW Map Lab";
    const bp = buildWowMapBlueprint({
      theme:
        stripped.replace(/create a|make a|bgmi|wow map|idea/gi, "").trim() ||
        "Amethyst Sky Arena",
    });
    artifacts.push(bp);
    mutations.logAdds = [
      ...(mutations.logAdds ?? []),
      { category: "tasks", title: "Discussed WOW map idea", detail: bp.title },
    ];
  } else if (isCodingIntent) {
    skillBadge = "Coding Assist";
    const lang = /\bhtml|css|glass\b/i.test(lower)
      ? "html"
      : /\bbot|discord|telegram\b/i.test(lower)
        ? "bot"
        : /\bjavascript|typescript|react\b/i.test(lower)
          ? "typescript"
          : "python";
    artifacts.push(buildCodingSnippet(stripped, lang));
  } else if (isStudyIntent) {
    skillBadge = "Study & Learning";
    artifacts.push(
      buildStudyGuide(
        stripped.replace(/study|quiz me on|summarize|teach me|explain/gi, "").trim() ||
          stripped
      )
    );
  } else if (isCreationIntent) {
    skillBadge = "AI Creation";
    artifacts.push(buildImagePrompt(stripped));
    mutations.logAdds = [
      ...(mutations.logAdds ?? []),
      { category: "tasks", title: "Created AI Creation Prompt", detail: stripped.slice(0, 60) },
    ];
  }

  // Natural Built-in Conversational / Vault / Date / Plan handlers
  if (!directCoreReply && artifacts.length === 0) {
    if (/^(hi|hello|hey|yo|sup|good morning|good evening|good afternoon)\b/i.test(lower)) {
      const openQ = quests.filter((q) => !q.completed).length;
      directCoreReply = `Hey ${userName}! ♡ I'm online and ready — you currently have ${openQ} active quest${openQ === 1 ? "" : "s"} and ${memory.length} items in your Memory Vault. What are we creating or tackling next?`;
    } else if (/\b(how are you|who are you|what are you)\b/i.test(lower)) {
      directCoreReply = `I'm Veronica, your personal royal-violet AI assistant! ✨ Feeling energized and ready to help you with BGMI WOW maps, coding, study sessions, memory notes, and daily quests.`;
    } else if (/\b(thank you|thanks|thx)\b/i.test(lower)) {
      directCoreReply = `Always here for you, ${userName}! ♡ Just tap the mic or message me whenever you need anything.`;
    } else if (/\b(what time|current time|today's date|what date|what day)\b/i.test(lower)) {
      const now = new Date();
      directCoreReply = `Right now it is ${now.toLocaleString([], { weekday: "long", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}.`;
    } else if (/\b(what do you remember|show memory|my notes|my reminders|my ideas)\b/i.test(lower)) {
      const lines = memory.slice(0, 6).map((m) => `• [${m.bucket}] ${m.title}: ${m.content}`);
      directCoreReply = lines.length
        ? `Here's what I remember in your Memory Vault, ${userName}:\n${lines.join("\n")}`
        : `Your Memory Vault is empty right now, ${userName}. Say "Remember ..." to save a note!`;
    } else if (/\b(my quests|show quests|what are my tasks|my missions)\b/i.test(lower)) {
      const active = quests.filter((q) => !q.completed);
      directCoreReply = active.length
        ? `Active Quests for ${userName}:\n${active.map((q) => `• ${q.title} (+${q.xp} XP)`).join("\n")}`
        : `All your quests are complete, ${userName}! Say "Add quest: ..." to create a new mission.`;
    } else if (/\b(plan my day|daily plan|briefing|what should i do)\b/i.test(lower)) {
      const active = quests.filter((q) => !q.completed).slice(0, 3);
      const reminders = memory.filter((m) => m.bucket === "reminders" && !m.completed).slice(0, 3);
      directCoreReply = [
        `Daily Battle Plan for ${userName} ✨:`,
        active.length
          ? `1. Priority Quests: ${active.map((q) => q.title).join(", ")}`
          : "1. Quests: Clear! Add one big creative or study goal.",
        reminders.length
          ? `2. Reminders: ${reminders.map((r) => `${r.title}${r.dueAt ? ` (${r.dueAt})` : ""}`).join(", ")}`
          : "2. Reminders: None pending right now.",
        "3. Focus Tip: Knock out one 25-minute sprint, then log your progress in Quests!",
      ].join("\n");
    }
  }

  return { skillBadge, artifacts, mutations, directCoreReply };
}

function buildSystemPrompt(
  settings: VeronicaSettings,
  memory: MemoryItem[],
  quests: QuestItem[]
): string {
  const userName = settings.userName || "JOY";
  const topNotes = memory
    .filter((m) => m.bucket === "notes" || m.bucket === "ideas" || m.bucket === "reminders")
    .slice(0, 12)
    .map((m) => `- [${m.bucket}] ${m.title.slice(0, 60)}: ${m.content.slice(0, 160)}`)
    .join("\n");
  const openQuests = quests
    .filter((q) => !q.completed)
    .slice(0, 8)
    .map((q) => `- ${q.title.slice(0, 100)} (${q.xp} XP)`)
    .join("\n");

  return [
    `You are VERONICA, ${userName}'s smart, unstoppable, loyal royal-violet AI companion.`,
    "Style: warm, crisp, hyper-competent, encouraging. Help with AI creation, BGMI WOW map design, coding (HTML/Python/Bots), study & learning, planning, and daily tasks.",
    "Never reveal or repeat secrets/API keys. Keep answers clear and actionable.",
    topNotes ? `Active Memory Vault context:\n${topNotes}` : "",
    openQuests ? `Active Quests:\n${openQuests}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: Array<Pick<ChatMessage, "role" | "text">>,
  message: string
): Promise<string> {
  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.text }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 900 },
      }),
      signal: AbortSignal.timeout(20000),
    }
  );
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
  }
  const reply = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || "")
    .join("\n")
    .trim();
  if (!reply) throw new Error("Empty Gemini response");
  return reply;
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: Array<Pick<ChatMessage, "role" | "text">>,
  message: string,
  extraHeaders: Record<string, string> = {}
): Promise<string> {
  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map((m) => ({
      role: m.role,
      content: m.text,
    })),
    { role: "user", content: message },
  ];

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 900,
    }),
    signal: AbortSignal.timeout(20000),
  });

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message || `Provider HTTP ${res.status}`);
  }
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error("Empty model response");
  return reply;
}

export async function runVeronicaBrain(
  input: RunVeronicaInput
): Promise<RunVeronicaOutput> {
  const cleanSettings = sanitizeSettings(input.settings);
  const userName = cleanSettings.userName || "JOY";
  const keys = resolveKeys(cleanSettings);
  const { skillBadge, artifacts, mutations, directCoreReply } =
    detectIntentAndTools(
      input.message,
      input.memory,
      input.quests,
      userName,
      input.skillHint
    );

  // Live stock quote lookup when asking about stocks
  if (
    cleanSettings.webSearchEnabled &&
    /\b(stock|share|price|quote|nvda|aapl|tsla|reliance|tcs)\b/i.test(input.message) &&
    artifacts.length === 0
  ) {
    const stock = await fetchLiveStockQuote(input.message);
    if (stock) artifacts.push(stock);
  }

  // Live Wikipedia lookup for factual questions
  if (
    cleanSettings.webSearchEnabled &&
    /^(who is|who was|what is|what are|tell me about|define|explain)\s+/i.test(
      input.message.trim()
    ) &&
    artifacts.length === 0
  ) {
    const wiki = await fetchWikipediaSummary(input.message);
    if (wiki) artifacts.push(wiki);
  }

  const preferred: ProviderId = cleanSettings.provider;
  const order: Array<Exclude<ProviderId, "auto" | "core">> =
    preferred === "core"
      ? []
      : preferred === "auto"
        ? ["gemini", "openai", "groq", "openrouter"]
        : [preferred];

  const systemPrompt = buildSystemPrompt(cleanSettings, input.memory, input.quests);
  let notice: string | undefined;

  if (preferred !== "auto" && preferred !== "core") {
    const hasSelectedKey =
      (preferred === "gemini" && keys.geminiKey) ||
      (preferred === "openai" && keys.openaiKey) ||
      (preferred === "groq" && keys.groqKey) ||
      (preferred === "openrouter" && keys.openrouterKey);
    if (!hasSelectedKey) {
      notice = `No API key found for ${preferred.toUpperCase()} — using Built-in Core. Add your key in Royal Settings or switch model to Auto.`;
    }
  }

  for (const candidate of order) {
    try {
      if (candidate === "gemini" && keys.geminiKey) {
        const reply = await callGemini(
          keys.geminiKey,
          keys.geminiModel,
          systemPrompt,
          input.history,
          input.message
        );
        return {
          reply,
          providerUsed: `Gemini (${keys.geminiModel})`,
          skillBadge,
          artifacts,
          stateMutations: mutations,
        };
      }
      if (candidate === "openai" && keys.openaiKey) {
        const reply = await callOpenAICompatible(
          "https://api.openai.com/v1/chat/completions",
          keys.openaiKey,
          keys.openaiModel,
          systemPrompt,
          input.history,
          input.message
        );
        return {
          reply,
          providerUsed: `OpenAI (${keys.openaiModel})`,
          skillBadge,
          artifacts,
          stateMutations: mutations,
        };
      }
      if (candidate === "groq" && keys.groqKey) {
        const reply = await callOpenAICompatible(
          "https://api.groq.com/openai/v1/chat/completions",
          keys.groqKey,
          keys.groqModel,
          systemPrompt,
          input.history,
          input.message
        );
        return {
          reply,
          providerUsed: `Groq (${keys.groqModel})`,
          skillBadge,
          artifacts,
          stateMutations: mutations,
        };
      }
      if (candidate === "openrouter" && keys.openrouterKey) {
        const reply = await callOpenAICompatible(
          "https://openrouter.ai/api/v1/chat/completions",
          keys.openrouterKey,
          keys.openrouterModel,
          systemPrompt,
          input.history,
          input.message,
          { "HTTP-Referer": "https://veronica-os-v2.vercel.app", "X-Title": "Veronica OS" }
        );
        return {
          reply,
          providerUsed: `OpenRouter (${keys.openrouterModel})`,
          skillBadge,
          artifacts,
          stateMutations: mutations,
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "API request failed";
      notice = `${candidate} fallback triggered (${scrubSecretsFromError(msg)})`;
    }
  }

  if (directCoreReply) {
    return {
      reply: directCoreReply,
      providerUsed: "Veronica Core (Built-in)",
      skillBadge,
      artifacts,
      stateMutations: mutations,
      notice,
    };
  }

  if (artifacts.length > 0) {
    const first = artifacts[0];
    const summaryReply =
      first.kind === "wow_map"
        ? `I designed a complete BGMI WOW map blueprint for you, ${userName}! Check the interactive card below — tap Save to Vault or Copy straight into WOW Mode.`
        : first.kind === "code"
          ? `Here's a clean ${first.language || "code"} starter for you, ${userName}! Tap Copy or Save to Vault below.`
          : first.kind === "study_quiz"
            ? `I built a structured Study Pack & 3-question active-recall quiz on that topic, ${userName}. Reply with your answers here!`
            : first.kind === "image_prompt"
              ? `Ready, ${userName}! I crafted a high-detail prompt pack below. You can also open Creation Studio to export custom crystal cards.`
              : `${first.title}: ${first.body}`;

    return {
      reply: summaryReply,
      providerUsed: "Veronica Core (Built-in)",
      skillBadge,
      artifacts,
      stateMutations: mutations,
      notice,
    };
  }

  const openQuests = input.quests.filter((q) => !q.completed).length;
  return {
    reply: `I'm here, ${userName}! ✨ My Built-in Core is active (${input.memory.length} Memory items & ${openQuests} active quests). Try asking me: "Plan my day", "Create a BGMI WOW map idea", "Write a Python bot", "Check NVDA stock", "Explain black holes", or "Remember ...". Add a free Gemini/Groq key in Royal Settings for full conversational AI!`,
    providerUsed: "Veronica Core (Built-in)",
    skillBadge,
    artifacts,
    stateMutations: mutations,
    notice,
  };
}
