import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function sanitizeForSpeech(input: string): string {
  return input
    .replace(/[*_`#>~♡✨]/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

export async function POST(req: Request) {
  let body: { text?: unknown; apiKey?: unknown; voiceId?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = sanitizeForSpeech(typeof body.text === "string" ? body.text : "");
  if (!text) {
    return NextResponse.json({ error: "Text is required." }, { status: 400 });
  }

  const key = (
    (typeof body.apiKey === "string" ? body.apiKey : "") ||
    process.env.ELEVENLABS_KEY ||
    ""
  ).trim();
  const voiceId = (
    (typeof body.voiceId === "string" ? body.voiceId : "") ||
    process.env.ELEVENLABS_VOICE_ID ||
    ""
  ).trim();

  if (!key || !voiceId) {
    return NextResponse.json({
      fallback: true,
      reason: "Using browser voice (ElevenLabs optional key not set).",
    });
  }

  if (!/^[A-Za-z0-9_-]{8,64}$/.test(voiceId)) {
    return NextResponse.json({
      fallback: true,
      reason: "Invalid ElevenLabs Voice ID format — switched to browser voice.",
    });
  }

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(
        voiceId
      )}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": key,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.78,
            style: 0.25,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!res.ok) {
      return NextResponse.json({
        fallback: true,
        reason: `ElevenLabs HTTP ${res.status} — switched to browser voice.`,
      });
    }

    const audio = await res.arrayBuffer();
    return new NextResponse(audio, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({
      fallback: true,
      reason: "ElevenLabs timeout — switched to browser voice.",
    });
  }
}
