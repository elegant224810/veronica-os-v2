"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Copy,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { SubPageHeader } from "./CrystalUI";
import type { ChatArtifact, ChatMessage } from "@/lib/types";

interface ChatViewProps {
  messages: ChatMessage[];
  thinking: boolean;
  listening: boolean;
  onBack: () => void;
  onSend: (text: string) => Promise<void>;
  onToggleMic: () => void;
  onClearChat: () => void;
  onSpeakText: (text: string) => void;
  onSaveArtifact: (artifact: ChatArtifact) => void;
}

function ArtifactCard({
  artifact,
  onSave,
}: {
  artifact: ChatArtifact;
  onSave: (artifact: ChatArtifact) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="mt-2.5 rounded-2xl border border-purple-400/40 bg-[#0d051e]/95 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-bold text-fuchsia-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            <span>{artifact.title}</span>
          </div>
          {artifact.subtitle && (
            <div className="text-[11px] text-purple-300/75">
              {artifact.subtitle}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              onSave(artifact);
              setSaved(true);
              setTimeout(() => setSaved(false), 1800);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 bg-purple-950/60 px-2 py-1 text-[10px] font-medium text-purple-100 hover:bg-purple-800/50"
          >
            {saved ? (
              <>
                <Check className="h-3 w-3 text-emerald-300" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3 w-3" />
                <span>Save</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 bg-purple-950/60 px-2 py-1 text-[10px] font-medium text-purple-100 hover:bg-purple-800/50"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-300" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="max-h-64 overflow-x-auto whitespace-pre-wrap rounded-xl bg-[#070212] p-2.5 font-mono text-[11px] leading-relaxed text-purple-100">
        {artifact.body}
      </pre>
    </div>
  );
}

const STARTERS = [
  "Create a BGMI WOW map idea.",
  "Write a Python automation bot",
  "Quiz me on Machine Learning",
  "Remember I love purple anime themes",
];

export function ChatView({
  messages,
  thinking,
  listening,
  onBack,
  onSend,
  onToggleMic,
  onClearChat,
  onSpeakText,
  onSaveArtifact,
}: ChatViewProps) {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, thinking]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || thinking) return;
    setText("");
    await onSend(clean);
  };

  return (
    <div className="flex min-h-[calc(100dvh-86px)] flex-col">
      <SubPageHeader title="AI Chat" onBack={onBack} onAction={onClearChat} />

      {/* Top Banner matching mockup */}
      <div className="relative mx-3 mt-3 overflow-hidden rounded-2xl border border-purple-400/40">
        <img
          src="/images/hero-veronica.jpg"
          alt="Veronica Chat Header"
          className="h-28 w-full object-cover object-[50%_22%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-[#090414]/25 to-transparent" />
        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-purple-100">
            Veronica Neural Channel
          </span>
          <button
            type="button"
            onClick={onClearChat}
            className="inline-flex items-center gap-1 rounded-full border border-purple-400/40 bg-[#120726]/80 px-2.5 py-0.5 text-[10px] text-purple-200 hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Starter Chips */}
      <div className="flex gap-2 overflow-x-auto px-3 py-2.5">
        {STARTERS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={thinking}
            onClick={() => void onSend(s)}
            className="crystal-tile shrink-0 rounded-full px-3 py-1 text-[11px] font-medium text-purple-100"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Message List */}
      <div className="flex-1 space-y-3 overflow-y-auto px-3 pb-3">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                isUser ? "justify-end" : "justify-start"
              }`}
            >
              {!isUser && (
                <img
                  src="/images/avatar-veronica.jpg"
                  alt="Veronica"
                  className="h-8 w-8 shrink-0 rounded-full border border-purple-400/70 object-cover shadow-[0_0_12px_rgba(168,85,247,0.5)]"
                />
              )}

              <div
                className={`max-w-[84%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  isUser
                    ? "bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-[0_0_18px_rgba(168,85,247,0.4)]"
                    : "crystal-frame text-purple-50"
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px] text-purple-300">
                    <span>
                      Veronica ·{" "}
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {msg.providerUsed ? ` · ${msg.providerUsed}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSpeakText(msg.text)}
                      aria-label="Read message aloud"
                      className="rounded p-0.5 hover:bg-purple-500/20 hover:text-white"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>

                {msg.artifacts?.map((art, i) => (
                  <ArtifactCard
                    key={i}
                    artifact={art}
                    onSave={onSaveArtifact}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {thinking && (
          <div className="flex items-center gap-2.5">
            <img
              src="/images/avatar-veronica.jpg"
              alt="Veronica thinking"
              className="h-8 w-8 rounded-full border border-purple-400/70 object-cover"
            />
            <div className="crystal-frame inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5">
              <span className="h-2 w-2 animate-bounce rounded-full bg-purple-300" />
              <span
                className="h-2 w-2 animate-bounce rounded-full bg-fuchsia-300"
                style={{ animationDelay: "0.15s" }}
              />
              <span
                className="h-2 w-2 animate-bounce rounded-full bg-cyan-300"
                style={{ animationDelay: "0.3s" }}
              />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Bottom Input */}
      <form
        onSubmit={submit}
        className="mx-3 mb-2 flex items-center gap-2 rounded-2xl border border-purple-400/50 bg-[#120729]/95 px-3 py-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          disabled={thinking}
          className="flex-1 bg-transparent text-sm text-white placeholder:text-purple-200/60 focus:outline-none"
        />
        <button
          type="button"
          onClick={onToggleMic}
          aria-label="Voice message"
          className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
            listening
              ? "border-cyan-300 bg-cyan-500/30 text-cyan-200"
              : "border-purple-400/50 bg-purple-600/30 text-purple-100 hover:bg-purple-500/40"
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <button
          type="submit"
          disabled={!text.trim() || thinking}
          aria-label="Send message"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 text-white disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
