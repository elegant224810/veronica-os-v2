"use client";

import React, { useState } from "react";
import {
  Bell,
  ChevronRight,
  FileText,
  Folder,
  Lightbulb,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { SubPageHeader } from "./CrystalUI";
import { containsSensitiveSecret } from "@/lib/security";
import type { ChatMessage, MemoryBucket, MemoryItem } from "@/lib/types";

interface MemoryVaultViewProps {
  memory: MemoryItem[];
  conversationsCount: number;
  messages: ChatMessage[];
  onBack: () => void;
  onAddItem: (item: {
    bucket: MemoryBucket;
    title: string;
    content: string;
    dueAt?: string;
  }) => void;
  onDeleteItem: (id: string) => void;
  onToggleReminder: (id: string) => void;
}

const BUCKETS: Array<{
  bucket: MemoryBucket;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    bucket: "conversations",
    label: "Saved Conversations",
    icon: <MessageSquare className="h-4 w-4 text-purple-300" />,
  },
  {
    bucket: "notes",
    label: "Personal Notes",
    icon: <FileText className="h-4 w-4 text-fuchsia-300" />,
  },
  {
    bucket: "ideas",
    label: "Ideas & Plans",
    icon: <Lightbulb className="h-4 w-4 text-amber-300" />,
  },
  {
    bucket: "files",
    label: "Important Files",
    icon: <Folder className="h-4 w-4 text-cyan-300" />,
  },
  {
    bucket: "reminders",
    label: "Reminders",
    icon: <Bell className="h-4 w-4 text-rose-300" />,
  },
];

export function MemoryVaultView({
  memory,
  conversationsCount,
  messages,
  onBack,
  onAddItem,
  onDeleteItem,
  onToggleReminder,
}: MemoryVaultViewProps) {
  const [selectedBucket, setSelectedBucket] = useState<MemoryBucket | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const countFor = (bucket: MemoryBucket) => {
    if (bucket === "conversations") return Math.max(conversationsCount, messages.length);
    return memory.filter((m) => m.bucket === bucket).length;
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!selectedBucket || selectedBucket === "conversations") return;
    if (!title.trim() || !content.trim()) {
      setFormError("Please enter both a title and details.");
      return;
    }
    const secretCheck = containsSensitiveSecret(`${title} ${content}`);
    if (secretCheck.sensitive) {
      setFormError(secretCheck.reason || "Blocked sensitive secret.");
      return;
    }
    onAddItem({
      bucket: selectedBucket,
      title: title.trim(),
      content: content.trim(),
      dueAt: dueAt.trim() || undefined,
    });
    setTitle("");
    setContent("");
    setDueAt("");
  };

  const needle = searchQuery.trim().toLowerCase();
  const filteredItems = selectedBucket
    ? memory.filter(
        (m) =>
          m.bucket === selectedBucket &&
          (!needle ||
            m.title.toLowerCase().includes(needle) ||
            m.content.toLowerCase().includes(needle))
      )
    : [];

  return (
    <div className="space-y-4 pb-6">
      <SubPageHeader
        title="Memory Vault"
        onBack={() => (selectedBucket ? setSelectedBucket(null) : onBack())}
      />

      {/* Glowing Spellbook Banner */}
      <div className="relative mx-3 overflow-hidden rounded-3xl border border-purple-400/50 shadow-[0_0_26px_rgba(168,85,247,0.3)]">
        <img
          src="/images/memory-spellbook.jpg"
          alt="Memory Vault Arcane Spellbook"
          className="h-36 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090414] via-transparent to-transparent" />
        <div className="absolute bottom-2.5 left-4 right-4 flex items-center justify-between text-xs">
          <span className="font-semibold text-purple-100">
            {selectedBucket
              ? BUCKETS.find((b) => b.bucket === selectedBucket)?.label
              : "All Encrypted Personal Vaults"}
          </span>
          <span className="rounded-full border border-cyan-400/40 bg-[#0d0522]/85 px-2.5 py-0.5 font-mono text-[10px] text-cyan-200">
            {memory.length} entries
          </span>
        </div>
      </div>

      {/* Category Rows (or Active Bucket Detail) */}
      {!selectedBucket ? (
        <div className="space-y-2.5 px-3">
          {BUCKETS.map((b) => (
            <button
              key={b.bucket}
              type="button"
              onClick={() => setSelectedBucket(b.bucket)}
              className="crystal-tile flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-400/40 bg-[#14072c]">
                  {b.icon}
                </div>
                <span className="text-sm font-semibold text-white">
                  {b.label}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-purple-200">
                  {countFor(b.bucket)}
                </span>
                <ChevronRight className="h-4 w-4 text-purple-300" />
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3 px-3">
          {selectedBucket !== "conversations" && (
            <form
              onSubmit={handleAdd}
              className="crystal-frame space-y-2.5 rounded-2xl p-3.5"
            >
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title..."
                className="w-full rounded-xl border border-purple-500/40 bg-[#0c041e] px-3 py-2 text-xs text-white placeholder:text-purple-300/50 focus:border-purple-400 focus:outline-none"
              />
              <textarea
                rows={2}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Details..."
                className="w-full rounded-xl border border-purple-500/40 bg-[#0c041e] px-3 py-2 text-xs text-white placeholder:text-purple-300/50 focus:border-purple-400 focus:outline-none"
              />
              {selectedBucket === "reminders" && (
                <input
                  type="text"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                  placeholder="When? (e.g. Today, 8:00 PM)"
                  className="w-full rounded-xl border border-purple-500/40 bg-[#0c041e] px-3 py-2 text-xs text-white placeholder:text-purple-300/50 focus:outline-none"
                />
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add to Vault</span>
              </button>
              {formError && (
                <p className="text-xs font-medium text-rose-300">{formError}</p>
              )}
            </form>
          )}

          {selectedBucket !== "conversations" && (
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter items..."
              className="w-full rounded-xl border border-purple-500/40 bg-[#0c041e] px-3 py-2 text-xs text-white placeholder:text-purple-300/50 focus:border-purple-400 focus:outline-none"
            />
          )}

          {selectedBucket === "conversations" ? (
            <div className="space-y-2">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className="crystal-frame rounded-2xl p-3 text-xs"
                >
                  <div className="mb-1 font-mono text-[10px] uppercase text-purple-300">
                    {m.role === "user" ? "You" : "Veronica"} ·{" "}
                    {new Date(m.timestamp).toLocaleString()}
                  </div>
                  <p className="text-purple-50">{m.text}</p>
                </div>
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="crystal-frame rounded-2xl p-5 text-center text-xs text-purple-200/75">
              Nothing stored in this drawer yet.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="crystal-frame flex items-start justify-between gap-2 rounded-2xl p-3.5 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {item.bucket === "reminders" && (
                        <input
                          type="checkbox"
                          checked={Boolean(item.completed)}
                          onChange={() => onToggleReminder(item.id)}
                          className="accent-purple-500"
                        />
                      )}
                      <span
                        className={`font-bold text-white ${
                          item.completed ? "line-through opacity-60" : ""
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-purple-100/85">
                      {item.content}
                    </p>
                    {item.dueAt && (
                      <span className="inline-block rounded-full bg-purple-950/70 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                        {item.dueAt}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="rounded-lg p-1.5 text-purple-300/70 hover:bg-rose-950/60 hover:text-rose-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
