import type { ChatArtifact } from "./types";

export interface WowMapBlueprintInput {
  theme?: string;
  mode?: string;
  players?: string;
  twist?: string;
}

export function buildWowMapBlueprint(input: WowMapBlueprintInput): ChatArtifact {
  const theme = (input.theme || "Floating Amethyst Sky Temple").trim();
  const mode = (input.mode || "4v4 Tactical Arena / TDM").trim();
  const players = (input.players || "8 Players (4v4)").trim();
  const twist = (
    input.twist || "Low-gravity jump pads + mid-map crystal power crate"
  ).trim();

  const body = [
    `MAP NAME: Crystal Nexus — ${theme}`,
    `MODE & PLAYERS: ${mode} · ${players}`,
    `SIGNATURE TWIST: ${twist}`,
    "",
    "1) ARENA LAYOUT & SYMMETRY",
    "- Mirrored North/South team spawns inside shielded rune alcoves (2 exits each to prevent spawn-trapping).",
    "- 3 lanes: Left CQC corridor (SMG/Shotgun flanks), Mid Crystal Spire (high-ground risk/reward), Right Sniper/DMR bridge.",
    "- Sightline breakers: staggered obsidian pillars every 14–18m so rotations stay tactical.",
    "",
    "2) LOOT & PROGRESSION RULES",
    "- Spawn Starter: AR + Level 2 vest + 1 smoke grenade.",
    "- Elimination Streak Bonus: +25 HP heal on knock/elim, Tier-3 armor shard at 3-elim streak.",
    "- Mid-map 60s Objective: AWM / Groza + Energy Crystal boost spawns at center spire with global announcement.",
    "",
    "3) WOW LOGIC DEVICES",
    "- Gameplay Device: Round Time 5:00 | First to 40 Elims | Respawn Delay 3s with 2s spawn shield.",
    "- Jump Pad Triggers: Launch angle 48 deg toward Mid Spire upper ring.",
    "- Boundary & Anti-Camp Zone: Moving purple storm ring closes outer sniper towers in final 60s.",
    "",
    "4) PLAYTEST CHECKLIST",
    "- Verify jump pads never clip players out of skybox.",
    "- Test 4v4 spawn protection & equal line-of-sight timing from both spawns to mid spire (target 6.5s).",
  ].join("\n");

  return {
    kind: "wow_map",
    title: `BGMI WOW Map: ${theme}`,
    subtitle: `${mode} · ${players}`,
    body,
  };
}

export function buildCodingSnippet(
  topic: string,
  language: "html" | "python" | "bot" | "javascript" | "typescript" = "python"
): ChatArtifact {
  const cleanTopic = topic.trim() || "Task Automation Helper";
  if (language === "html") {
    return {
      kind: "code",
      title: `HTML/CSS Glass Card — ${cleanTopic.slice(0, 40)}`,
      language: "html",
      body: `<div class="veronica-card">
  <h3>${cleanTopic.slice(0, 60)}</h3>
  <p>Royal amethyst glassmorphism component ready for drop-in use.</p>
</div>

<style>
  .veronica-card {
    background: linear-gradient(135deg, rgba(168,85,247,0.18), rgba(15,6,36,0.92));
    border: 1px solid rgba(192,132,252,0.45);
    border-radius: 16px;
    padding: 18px;
    color: #f5f3ff;
    box-shadow: 0 0 28px rgba(168,85,247,0.28);
  }
</style>`,
    };
  }

  if (language === "javascript" || language === "typescript") {
    return {
      kind: "code",
      title: `TypeScript/JS Helper — ${cleanTopic.slice(0, 40)}`,
      language: "typescript",
      body: `export async function runTask(input: string): Promise<{ ok: boolean; output: string }> {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, output: "Input cannot be empty." };
  }
  return {
    ok: true,
    output: \`Processed: \${trimmed}\`,
  };
}`,
    };
  }

  if (language === "bot") {
    return {
      kind: "code",
      title: `Python Bot Starter — ${cleanTopic.slice(0, 40)}`,
      language: "python",
      body: `import asyncio
from datetime import datetime

COMMANDS = {
    "/ping": lambda: f"Veronica Bot online @ {datetime.now().strftime('%H:%M:%S')}",
    "/help": lambda: "Commands: /ping, /status, /quest <title>",
}

async def handle_message(text: str) -> str:
    cmd = text.strip().split()[0].lower()
    if cmd in COMMANDS:
        return COMMANDS[cmd]()
    if text.lower().startswith("/quest "):
        return f"Quest logged: {text[7:].strip()}"
    return f"Processed: {text}"

if __name__ == "__main__":
    print(asyncio.run(handle_message("/ping")))`,
    };
  }

  return {
    kind: "code",
    title: `Python Solution — ${cleanTopic.slice(0, 40)}`,
    language: "python",
    body: `from dataclasses import dataclass
from typing import List

@dataclass
class TaskItem:
    title: str
    priority: int = 1
    done: bool = False

def prioritize_tasks(items: List[TaskItem]) -> List[TaskItem]:
    """Sort active tasks highest-priority first."""
    return sorted(
        (t for t in items if not t.done),
        key=lambda t: t.priority,
        reverse=True,
    )

if __name__ == "__main__":
    queue = [TaskItem("Build WOW Map", 3), TaskItem("Study Notes", 2)]
    for task in prioritize_tasks(queue):
        print(f"[P{task.priority}] {task.title}")`,
  };
}

export function buildStudyGuide(topic: string): ChatArtifact {
  const subject = topic.trim() || "Core Concept";
  return {
    kind: "study_quiz",
    title: `Study Pack: ${subject.slice(0, 48)}`,
    subtitle: "Summary + Active Recall Quiz",
    body: [
      `CORE IDEA (${subject})`,
      `• Definition: Break ${subject} into inputs, transformation rules, and real-world output.`,
      `• Mental Model: Connect how each part affects speed, accuracy, or stability.`,
      `• Common Pitfall: Memorizing terms without tracing a concrete example.`,
      "",
      "3-QUESTION ACTIVE RECALL QUIZ",
      `Q1: What is the primary problem ${subject} solves in one sentence?`,
      `Q2: Walk through one small example of ${subject} step-by-step from start to finish.`,
      `Q3: What happens if a boundary condition or assumption in ${subject} fails?`,
      "",
      "TIP: Reply with your Q1–Q3 answers in AI Chat and Veronica will check them!",
    ].join("\n"),
  };
}

export function buildImagePrompt(idea: string): ChatArtifact {
  const theme =
    idea.trim() ||
    "Royal violet anime AI guardian in a moonlit crystal citadel";
  return {
    kind: "image_prompt",
    title: `AI Creation Prompt — ${theme.slice(0, 42)}`,
    subtitle: "High-detail Anime / Fantasy Prompt Pack",
    body: [
      "MAIN PROMPT:",
      `${theme}, masterpiece anime key visual, vibrant amethyst violet and cyan bioluminescent crystal lighting, volumetric moonbeams, ultra-clean cel shading, intricate cloak embroidery, floating stardust, 8k crisp detail.`,
      "",
      "NEGATIVE PROMPT:",
      "blurry, muddy colors, extra fingers, distorted face, watermark, harsh text artifacts, low resolution.",
      "",
      "RECOMMENDED SETTINGS:",
      "Aspect Ratio: 9:16 (Mobile Wallpaper) or 16:9 (Banner) · Style: Anime Fantasy RPG UI.",
    ].join("\n"),
  };
}

export function computeBgmiSensitivity(
  deviceTier: "low" | "mid" | "flagship",
  gyro: boolean
) {
  const baseCamera =
    deviceTier === "flagship" ? 115 : deviceTier === "mid" ? 105 : 95;
  return {
    tppNoScope: baseCamera,
    redDot: Math.round(baseCamera * 0.48),
    scope3x: Math.round(baseCamera * 0.25),
    scope6x: Math.round(baseCamera * 0.14),
    gyroRedDot: gyro ? 300 : 0,
    gyro3x: gyro ? 225 : 0,
    gyro6x: gyro ? 110 : 0,
  };
}
