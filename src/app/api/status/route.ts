import { NextResponse } from "next/server";
import type { ServerIntegrationStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const status: ServerIntegrationStatus = {
    geminiConfigured: Boolean(
      (process.env.GEMINI_KEY || process.env.GEMINI_API_KEY || "").trim()
    ),
    openaiConfigured: Boolean((process.env.OPENAI_API_KEY || "").trim()),
    groqConfigured: Boolean((process.env.GROQ_API_KEY || "").trim()),
    openrouterConfigured: Boolean(
      (process.env.OPENROUTER_API_KEY || "").trim()
    ),
    elevenLabsConfigured: Boolean(
      (process.env.ELEVENLABS_KEY || "").trim() &&
        (process.env.ELEVENLABS_VOICE_ID || "").trim()
    ),
  };
  return NextResponse.json(status);
}
