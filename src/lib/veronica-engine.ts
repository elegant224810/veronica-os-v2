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
      .replace(/^(who is|what is|what are|tell me about|explain|search|lookup)\s+/i, "")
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

function detectIntentAndTools(
  message: string,
  skillHint?: string
): {
  skillBadge?: string;
  artifacts: ChatArtifact[];
  mutations: VeronicaStateMutations;
  memoryResponse?: string;
} {
  const stripped = message
    .trim()
    .replace(/^(?:hey\s+)?veronica[,:\s]+/i, "")
    .trim();
  const lower = stripped.toLowerCase();
  const artifacts: ChatArtifact[] = [];
  const mutations: VeronicaStateMutations = {};
  let skillBadge = skillHint;
  let memoryResponse: string | undefined;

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
      memoryResponse = secretCheck.reason;
    } else if (rememberMatch) {
      mutations.memoryAdds = [
        { bucket: "notes", title: val.slice(0, 48), content: val, tags: ["memory"] },
      ];
      mutations.logAdds = [
        { category: "tasks", title: "Saved Personal Note", detail: val.slice(0, 80) },
      ];
      memoryResponse = `Saved to your Memory Vault under Personal Notes: "${val}"`;
    } else if (ideaMatch) {
      mutations.memoryAdds = [
        { bucket: "ideas", title: val.slice(0, 48), content: val, tags: ["idea"] },
      ];
      mutations.logAdds = [
        { category: "tasks", title: "Logged Idea & Plan", detail: val.slice(0, 80) },
      ];
      memoryResponse = `Stored in Ideas & Plans: "${val}"`;
    } else if (questMatch) {
      mutations.questAdds = [{ title: val.slice(0, 140), category: "daily", xp: 50 }];
      mutations.logAdds = [
        { category: "tasks", title: `Created Quest: ${val.slice(0, 40)}`, detail: "+50 XP" },
      ];
      memoryResponse = `Quest added (+50 XP): "${val}"`;
    } else if (remindMatch) {
      mutations.memoryAdds = [
        { bucket: "reminders", title: val.slice(0, 48), content: val, tags: ["reminder"] },
      ];
      mutations.logAdds = [
        { category: "tasks", title: "Added Reminder", detail: val.slice(0, 80) },
      ];
      memoryResponse = `Reminder saved in Memory Vault: "${val}"`;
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
    /\b(html|css|python|javascript|typescript|code|script|bot|function|debug)\b/i.test(lower);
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

  return { skillBadge, artifacts, mutations, memoryResponse };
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

  // Pass API key via x-goog-api-key header (never in URL query string)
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
  const { skillBadge, artifacts, mutations, memoryResponse } =
    detectIntentAndTools(input.message, input.skillHint);

  if (
    cleanSettings.webSearchEnabled &&
    /^(who is|what is|what are|tell me about)\s+/i.test(input.message.trim()) &&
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
          { "HTTP-Referer": "https://veronica-os.vercel.app", "X-Title": "Veronica OS" }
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

  if (memoryResponse) {
    return {
      reply: memoryResponse,
      providerUsed: "Veronica Core (Built-in)",
      skillBadge: "Memory Vault",
      artifacts,
      stateMutations: mutations,
      notice,
    };
  }

  if (artifacts.length > 0) {
    const first = artifacts[0];
    const summaryReply =
      first.kind === "wow_map"
        ? `I designed a complete BGMI WOW map blueprint for you, ${userName}! Check the interactive card below — copy the rules straight into WOW Mode or ask me to tweak weapons or layout.`
        : first.kind === "code"
          ? `Here's a clean ${first.language || "code"} starter for you, ${userName}! Tap Copy below, or add a Gemini/OpenAI/Groq key in Royal Settings for custom multi-file generation.`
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
    reply: `I'm here, ${userName}! ✨ My Built-in Core is active (${input.memory.length} Memory items & ${openQuests} active quests). Ask me to design a BGMI WOW map, write HTML/Python/Bot code, build a study quiz, solve math, look up Wikipedia facts, or save notes ("Remember ...").`,
    providerUsed: "Veronica Core (Built-in)",
    skillBadge,
    artifacts,
    stateMutations: mutations,
    notice,
  };
}
