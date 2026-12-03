"use client";

import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";

import { CURATOR_PRESET_TAGS } from "@/lib/media-vault";

type CuratorTagInputProps = {
  selected: string[];
  suggestions?: string[];
  onAdd: (tag: string) => void | Promise<void>;
  onRemove: (tag: string) => void | Promise<void>;
  disabled?: boolean;
  theme?: "light" | "dark";
  placeholder?: string;
  inputLabel?: string;
};

export function normalizeTagInput(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, 40);
}

export function CuratorTagInput({
  selected,
  suggestions = [],
  onAdd,
  onRemove,
  disabled = false,
  theme = "light",
  placeholder = "Search tags or type a new tag…",
  inputLabel = "Add or search tag",
}: CuratorTagInputProps) {
  const [query, setQuery] = useState("");
  const dark = theme === "dark";

  const selectedLower = useMemo(
    () => new Set(selected.map((t) => t.toLowerCase())),
    [selected],
  );

  const allSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const merged: string[] = [];
    for (const raw of [...CURATOR_PRESET_TAGS, ...suggestions]) {
      const clean = normalizeTagInput(raw);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(clean);
      }
    }
    return merged;
  }, [suggestions]);

  const normalizedQuery = normalizeTagInput(query);
  const queryLower = normalizedQuery.toLowerCase();

  const filteredSuggestions = useMemo(() => {
    const list = allSuggestions.filter((tag) => {
      if (selectedLower.has(tag.toLowerCase())) return false;
      if (!queryLower) return true;
      return tag.toLowerCase().includes(queryLower);
    });
    return list.slice(0, 14);
  }, [allSuggestions, selectedLower, queryLower]);

  const exactExistingMatch = useMemo(() => {
    if (!queryLower) return null;
    return (
      allSuggestions.find((tag) => tag.toLowerCase() === queryLower) ?? null
    );
  }, [allSuggestions, queryLower]);

  const alreadySelected = Boolean(queryLower && selectedLower.has(queryLower));
  const canCreateNew = Boolean(
    normalizedQuery && !alreadySelected && !exactExistingMatch,
  );

  const commitQuery = async () => {
    if (disabled || !normalizedQuery || alreadySelected) return;
    const tagToAdd = exactExistingMatch ?? normalizedQuery;
    setQuery("");
    await onAdd(tagToAdd);
  };

  return (
    <div className="space-y-2">
      {/* Currently applied tags */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                dark
                  ? "bg-cyan-500 text-slate-950"
                  : "border border-cyan-600 bg-cyan-100 text-cyan-950"
              }`}
            >
              {tag}
              <button
                type="button"
                disabled={disabled}
                onClick={() => void onRemove(tag)}
                aria-label={`Remove tag ${tag}`}
                className={`rounded-full p-0.5 transition ${
                  dark ? "hover:bg-slate-950/15" : "hover:bg-cyan-200"
                }`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search / create input */}
      <div className="flex gap-1.5">
        <input
          type="text"
          value={query}
          maxLength={40}
          disabled={disabled}
          aria-label={inputLabel}
          placeholder={placeholder}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void commitQuery();
            }
          }}
          className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none ${
            dark
              ? "border-white/15 bg-slate-950 text-white placeholder:text-slate-500 focus:border-cyan-400"
              : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-cyan-500"
          }`}
        />
        <button
          type="button"
          disabled={disabled || !normalizedQuery || alreadySelected}
          onClick={() => void commitQuery()}
          className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
            dark
              ? "bg-cyan-600 text-white hover:bg-cyan-500"
              : "bg-cyan-700 text-white hover:bg-cyan-800"
          }`}
        >
          <Plus className="h-3.5 w-3.5" />
          Add tag
        </button>
      </div>

      {/* Explicit create-new prompt when typing a custom tag */}
      {canCreateNew && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => void commitQuery()}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
            dark
              ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30"
              : "border-cyan-500 bg-cyan-50 text-cyan-900 hover:bg-cyan-100"
          }`}
        >
          <Plus className="h-3 w-3" />
          Create &amp; add &ldquo;{normalizedQuery}&rdquo;
        </button>
      )}

      {/* Filtered suggestions */}
      {filteredSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {filteredSuggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              disabled={disabled}
              onClick={() => {
                setQuery("");
                void onAdd(tag);
              }}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                dark
                  ? "border-white/15 bg-white/10 text-slate-200 hover:bg-white/20"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              + {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
