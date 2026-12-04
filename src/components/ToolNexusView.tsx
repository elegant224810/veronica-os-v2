"use client";

import React, { useState } from "react";
import {
  Cpu,
  Gamepad2,
  Image as ImageIcon,
  MoreHorizontal,
  PenTool,
  Wrench,
} from "lucide-react";
import { computeBgmiSensitivity } from "@/lib/skills-tools";
import { evaluateMathExpression } from "@/lib/math-eval";
import { SubPageHeader } from "./CrystalUI";

type ToolCategory =
  | "ai"
  | "media"
  | "utility"
  | "bgmi"
  | "design"
  | "more"
  | null;

interface ToolNexusViewProps {
  onBack: () => void;
  onLogActivity: (title: string, detail: string) => void;
  onOpenCreation: () => void;
}

export function ToolNexusView({
  onBack,
  onLogActivity,
  onOpenCreation,
}: ToolNexusViewProps) {
  const [cat, setCat] = useState<ToolCategory>(null);

  // Utility states
  const [jsonInput, setJsonInput] = useState('{"name":"Veronica","power":999}');
  const [jsonOutput, setJsonOutput] = useState("");
  const [mathInput, setMathInput] = useState("(1250 * 0.18) + sqrt(144)");
  const [mathResult, setMathResult] = useState<string>("");
  const [genPass, setGenPass] = useState("");
  const [deviceTier, setDeviceTier] = useState<"low" | "mid" | "flagship">("flagship");
  const [gyroOn, setGyroOn] = useState(true);
  const [gradStart, setGradStart] = useState("#a855f7");
  const [gradEnd, setGradEnd] = useState("#38bdf8");

  const tiles: Array<{
    id: Exclude<ToolCategory, null>;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "ai", label: "AI Tools", icon: <Cpu className="h-6 w-6 text-purple-200" /> },
    { id: "media", label: "Media", icon: <ImageIcon className="h-6 w-6 text-fuchsia-200" /> },
    { id: "utility", label: "Utility", icon: <Wrench className="h-6 w-6 text-cyan-200" /> },
    { id: "bgmi", label: "BGMI Tools", icon: <Gamepad2 className="h-6 w-6 text-emerald-200" /> },
    { id: "design", label: "Design", icon: <PenTool className="h-6 w-6 text-pink-200" /> },
    { id: "more", label: "More", icon: <MoreHorizontal className="h-6 w-6 text-purple-200" /> },
  ];

  const sensitivity = computeBgmiSensitivity(deviceTier, gyroOn);

  const generatePassword = () => {
    const chars =
      "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
    const arr = new Uint32Array(18);
    crypto.getRandomValues(arr);
    const pwd = Array.from(arr, (n) => chars[n % chars.length]).join("");
    setGenPass(pwd);
    onLogActivity("Generated Secure Key", "18-char cryptographic token");
  };

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader
        title="Tool Nexus"
        onBack={() => (cat ? setCat(null) : onBack())}
      />

      {/* Glowing Crystal Chest Banner */}
      <div className="relative mx-3 overflow-hidden rounded-3xl border border-purple-400/50 shadow-[0_0_26px_rgba(168,85,247,0.3)]">
        <img
          src="/images/tool-chest.jpg"
          alt="Tool Nexus Crystal Chest"
          className="h-36 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-transparent to-transparent" />
        <div className="absolute bottom-2.5 left-4 text-xs font-semibold text-purple-100">
          {cat ? `Tool Nexus · ${tiles.find((t) => t.id === cat)?.label}` : "6 Modular Tool Suites Ready"}
        </div>
      </div>

      {!cat ? (
        <div className="grid grid-cols-3 gap-2.5 px-3">
          {tiles.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === "media") {
                  onOpenCreation();
                } else {
                  setCat(t.id);
                }
              }}
              className="crystal-tile flex flex-col items-center justify-center gap-2 rounded-2xl px-2 py-5 text-center"
            >
              {t.icon}
              <span className="text-xs font-semibold text-white">{t.label}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3 px-3">
          {cat === "utility" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4 text-xs">
              <h2 className="text-sm font-bold text-white">
                Safe Calculator &amp; Password Forge
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={mathInput}
                  onChange={(e) => setMathInput(e.target.value)}
                  className="flex-1 rounded-xl border border-purple-500/40 bg-[#0b041c] px-3 py-2 font-mono text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const out = evaluateMathExpression(mathInput);
                    setMathResult(out === null ? "Invalid expression" : String(out));
                  }}
                  className="rounded-xl bg-purple-600 px-3 py-2 font-bold text-white"
                >
                  Solve
                </button>
              </div>
              {mathResult && (
                <div className="rounded-xl bg-[#070212] p-2.5 font-mono text-cyan-200">
                  Result: {mathResult}
                </div>
              )}

              <div className="border-t border-purple-500/30 pt-3">
                <button
                  type="button"
                  onClick={generatePassword}
                  className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3.5 py-2 font-bold text-white"
                >
                  Generate 18-Char Password
                </button>
                {genPass && (
                  <div className="mt-2 break-all rounded-xl bg-[#070212] p-2.5 font-mono text-emerald-300">
                    {genPass}
                  </div>
                )}
              </div>
            </div>
          )}

          {cat === "ai" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4 text-xs">
              <h2 className="text-sm font-bold text-white">
                JSON Formatter &amp; Validator
              </h2>
              <textarea
                rows={4}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                className="w-full rounded-xl border border-purple-500/40 bg-[#0b041c] p-2.5 font-mono text-white"
              />
              <button
                type="button"
                onClick={() => {
                  try {
                    setJsonOutput(JSON.stringify(JSON.parse(jsonInput), null, 2));
                    onLogActivity("Formatted JSON", "Validated payload cleanly");
                  } catch (e) {
                    setJsonOutput(
                      `Invalid JSON: ${e instanceof Error ? e.message : "Error"}`
                    );
                  }
                }}
                className="rounded-xl bg-purple-600 px-3.5 py-2 font-bold text-white"
              >
                Prettify JSON
              </button>
              {jsonOutput && (
                <pre className="overflow-x-auto rounded-xl bg-[#070212] p-2.5 font-mono text-purple-100">
                  {jsonOutput}
                </pre>
              )}
            </div>
          )}

          {cat === "bgmi" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4 text-xs">
              <h2 className="text-sm font-bold text-white">
                BGMI Sensitivity &amp; Gyro Presets
              </h2>
              <div className="flex flex-wrap gap-2">
                {(["low", "mid", "flagship"] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setDeviceTier(tier)}
                    className={`rounded-xl border px-3 py-1.5 font-semibold capitalize ${
                      deviceTier === tier
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                        : "border-purple-500/40 text-purple-200"
                    }`}
                  >
                    {tier} FPS Device
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setGyroOn((g) => !g)}
                  className={`rounded-xl border px-3 py-1.5 font-semibold ${
                    gyroOn
                      ? "border-emerald-400 bg-emerald-500/20 text-emerald-200"
                      : "border-purple-500/40 text-purple-200"
                  }`}
                >
                  Gyro: {gyroOn ? "ON" : "OFF"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div className="rounded-xl bg-[#0b041c] p-2.5">
                  TPP No Scope: <strong className="text-white">{sensitivity.tppNoScope}%</strong>
                </div>
                <div className="rounded-xl bg-[#0b041c] p-2.5">
                  Red Dot: <strong className="text-white">{sensitivity.redDot}%</strong>
                </div>
                <div className="rounded-xl bg-[#0b041c] p-2.5">
                  3x Scope: <strong className="text-white">{sensitivity.scope3x}%</strong>
                </div>
                <div className="rounded-xl bg-[#0b041c] p-2.5">
                  6x Scope: <strong className="text-white">{sensitivity.scope6x}%</strong>
                </div>
                {gyroOn && (
                  <>
                    <div className="rounded-xl bg-[#0b041c] p-2.5 text-cyan-200">
                      Gyro Red Dot: {sensitivity.gyroRedDot}%
                    </div>
                    <div className="rounded-xl bg-[#0b041c] p-2.5 text-cyan-200">
                      Gyro 3x / 6x: {sensitivity.gyro3x}% / {sensitivity.gyro6x}%
                    </div>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={async () => {
                  const summary = `BGMI (${deviceTier}, Gyro ${gyroOn ? "ON" : "OFF"}): TPP ${sensitivity.tppNoScope}% | Red Dot ${sensitivity.redDot}% | 3x ${sensitivity.scope3x}% | 6x ${sensitivity.scope6x}%${gyroOn ? ` | Gyro Red Dot ${sensitivity.gyroRedDot}%, 3x ${sensitivity.gyro3x}%, 6x ${sensitivity.gyro6x}%` : ""}`;
                  await navigator.clipboard.writeText(summary).catch(() => {});
                  onLogActivity("Copied BGMI Preset", `${deviceTier} preset`);
                }}
                className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 py-2 font-bold text-white"
              >
                Copy Sensitivity Preset
              </button>
            </div>
          )}

          {cat === "design" && (
            <div className="crystal-frame space-y-3 rounded-2xl p-4 text-xs">
              <h2 className="text-sm font-bold text-white">
                Crystal Gradient Studio
              </h2>
              <div
                className="h-24 w-full rounded-2xl border border-white/20"
                style={{
                  background: `linear-gradient(135deg, ${gradStart}, ${gradEnd})`,
                }}
              />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5">
                  <span>Start</span>
                  <input
                    type="color"
                    value={gradStart}
                    onChange={(e) => setGradStart(e.target.value)}
                  />
                </label>
                <label className="flex items-center gap-1.5">
                  <span>End</span>
                  <input
                    type="color"
                    value={gradEnd}
                    onChange={(e) => setGradEnd(e.target.value)}
                  />
                </label>
              </div>
              <code className="block rounded-xl bg-[#070212] p-2.5 font-mono text-purple-200">
                background: linear-gradient(135deg, {gradStart}, {gradEnd});
              </code>
            </div>
          )}

          {cat === "more" && (
            <div className="crystal-frame space-y-2 rounded-2xl p-4 text-xs text-purple-100">
              <h2 className="text-sm font-bold text-white">
                Veronica Diagnostic Readout
              </h2>
              <p>User Agent: {typeof navigator !== "undefined" ? navigator.platform : "Web"}</p>
              <p>
                Speech Recognition:{" "}
                {typeof window !== "undefined" &&
                ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
                  ? "Supported"
                  : "Use text bar or Chrome"}
              </p>
              <p>Offline Cache: LocalStorage Crystal Sync Active</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCat(null)}
            className="crystal-tile w-full rounded-xl py-2.5 text-xs font-semibold text-purple-100"
          >
            Back to All Tool Categories
          </button>
        </div>
      )}
    </div>
  );
}
