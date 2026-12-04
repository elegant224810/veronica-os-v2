import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS } from "../src/lib/default-data";
import { evaluateMathExpression, extractMathCandidate } from "../src/lib/math-eval";
import {
  containsSensitiveSecret,
  redactSecretsFromSettings,
  sanitizeSettings,
  sanitizeVaultImport,
  scrubSecretsFromError,
} from "../src/lib/security";
import {
  buildCodingSnippet,
  buildWowMapBlueprint,
  computeBgmiSensitivity,
} from "../src/lib/skills-tools";
import { runVeronicaBrain } from "../src/lib/veronica-engine";

test("safe math evaluator handles arithmetic and rejects code injection", () => {
  assert.equal(evaluateMathExpression("(1250 * 0.18) + sqrt(144)"), 237);
  assert.equal(evaluateMathExpression("2^10"), 1024);
  assert.equal(evaluateMathExpression("10 / 0"), null);
  assert.equal(evaluateMathExpression("process.exit(1)"), null);
  assert.ok(extractMathCandidate("Solve 45 * 3 + 10?"));
});

test("security helpers block secrets, redact backup keys, and scrub error strings", () => {
  assert.equal(containsSensitiveSecret("AIzaSyFakeKey1234567890ABCDEFG").sensitive, true);
  assert.equal(containsSensitiveSecret("gsk_fakegroqkey1234567890").sensitive, true);
  assert.equal(containsSensitiveSecret("sk-or-v1-fakeopenrouterkey123456").sensitive, true);
  assert.equal(containsSensitiveSecret("Remember purple theme").sensitive, false);

  const scrubbed = scrubSecretsFromError(
    "Failed https://example.com?key=AIzaSySecret1234567890ABC with gsk_1234567890abcdef"
  );
  assert.equal(scrubbed.includes("AIzaSySecret"), false);
  assert.equal(scrubbed.includes("gsk_123456"), false);

  const redacted = redactSecretsFromSettings({
    ...DEFAULT_SETTINGS,
    geminiKey: "secret-gem",
    openaiKey: "secret-oai",
    groqKey: "secret-groq",
  });
  assert.equal(redacted.geminiKey, "");
  assert.equal(redacted.openaiKey, "");
  assert.equal(redacted.groqKey, "");

  const sanitized = sanitizeSettings({
    userName: "JOY",
    theme: "bad-theme",
    provider: "invalid-provider",
    voicePitch: 99,
  });
  assert.equal(sanitized.theme, DEFAULT_SETTINGS.theme);
  assert.equal(sanitized.provider, DEFAULT_SETTINGS.provider);
  assert.equal(sanitized.voicePitch, 2);

  const vault = sanitizeVaultImport({
    memory: [
      { id: "1", bucket: "notes", title: "Safe", content: "Note", tags: [] },
      { id: "2", bucket: "notes", title: "Leak", content: "gsk_1234567890abcdef12", tags: [] },
      null,
    ],
  });
  assert.equal(vault.memory?.length, 1);
  assert.equal(vault.memory?.[0]?.title, "Safe");
  assert.throws(() => sanitizeVaultImport({ bogus: true }));
});

test("BGMI WOW Map Lab and Coding Assist generators produce structured artifacts", () => {
  const map = buildWowMapBlueprint({ theme: "Amethyst Sky Temple" });
  assert.equal(map.kind, "wow_map");
  assert.match(map.body, /ARENA LAYOUT/);

  const code = buildCodingSnippet("Discord helper", "bot");
  assert.equal(code.kind, "code");
  assert.equal(code.language, "python");
  assert.match(code.title, /Bot/i);

  const sens = computeBgmiSensitivity("flagship", true);
  assert.ok(sens.tppNoScope > 0 && sens.gyroRedDot > 0);
});

test("Veronica built-in core enforces secret guards and intent precedence", async () => {
  const saved = await runVeronicaBrain({
    message: "Veronica, remember I love purple anime themes",
    history: [],
    memory: [],
    quests: [],
    settings: { userName: "JOY", provider: "core", webSearchEnabled: false },
  });
  assert.equal(saved.stateMutations.memoryAdds?.length, 1);

  const blocked = await runVeronicaBrain({
    message: "Set reminder: password=supersecret",
    history: [],
    memory: [],
    quests: [],
    settings: { userName: "JOY", provider: "core", webSearchEnabled: false },
  });
  assert.equal(blocked.stateMutations.memoryAdds, undefined);
  assert.match(blocked.reply, /blocked/i);

  // Coding request mentioning BGMI must route to coding, not WOW map
  const bgmiCode = await runVeronicaBrain({
    message: "Write a python script to track BGMI stats",
    history: [],
    memory: [],
    quests: [],
    settings: { userName: "JOY", provider: "core", webSearchEnabled: false },
  });
  assert.equal(bgmiCode.artifacts[0]?.kind, "code");

  const wow = await runVeronicaBrain({
    message: "Create a BGMI WOW map idea.",
    history: [],
    memory: [],
    quests: [],
    settings: { userName: "JOY", provider: "core", webSearchEnabled: false },
  });
  assert.equal(wow.artifacts[0]?.kind, "wow_map");

  const missingNotice = await runVeronicaBrain({
    message: "Hello",
    history: [],
    memory: [],
    quests: [],
    settings: { userName: "JOY", provider: "groq", webSearchEnabled: false },
  });
  assert.match(missingNotice.notice || "", /No API key found for GROQ/i);

  const plan = await runVeronicaBrain({
    message: "Plan my day",
    history: [],
    memory: [
      {
        id: "m1",
        bucket: "reminders",
        title: "Playtest map",
        content: "4v4 check",
        tags: [],
        createdAt: "2026-12-04T00:00:00Z",
        updatedAt: "2026-12-04T00:00:00Z",
      },
    ],
    quests: [
      {
        id: "q1",
        title: "Ship Veronica v2",
        category: "coding",
        xp: 100,
        completed: false,
        createdAt: "2026-12-04T00:00:00Z",
      },
    ],
    settings: { userName: "JOY", provider: "core", webSearchEnabled: false },
  });
  assert.match(plan.reply, /Daily Battle Plan for JOY/);
  assert.match(plan.reply, /Ship Veronica v2/);

  const tsCode = await runVeronicaBrain({
    message: "Write a TypeScript helper function",
    history: [],
    memory: [],
    quests: [],
    settings: { userName: "JOY", provider: "core", webSearchEnabled: false },
  });
  assert.equal(tsCode.artifacts[0]?.language, "typescript");
});

test("Veronica Gemini call passes API key via header rather than URL query", async () => {
  const origFetch = globalThis.fetch;
  let capturedUrl = "";
  let capturedHeader = "";

  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(input);
    const hdrs = (init?.headers ?? {}) as Record<string, string>;
    capturedHeader = hdrs["x-goog-api-key"] || "";
    return new Response(
      JSON.stringify({
        candidates: [
          { content: { parts: [{ text: "Hey JOY! Gemini brain is secure and online!" }] } },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const res = await runVeronicaBrain({
      message: "Say hi!",
      history: [],
      memory: [],
      quests: [],
      settings: {
        userName: "JOY",
        provider: "gemini",
        geminiKey: "test-secret-key",
        geminiModel: "gemini-2.5-flash",
        webSearchEnabled: false,
      },
    });
    assert.equal(capturedUrl.includes("key="), false);
    assert.equal(capturedHeader, "test-secret-key");
    assert.match(res.reply, /secure and online/i);
  } finally {
    globalThis.fetch = origFetch;
  }
});
