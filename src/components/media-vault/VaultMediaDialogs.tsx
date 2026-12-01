import { AlertTriangle, Loader2, type LucideIcon } from "lucide-react";

import { CURATOR_PRESET_TAGS } from "@/lib/media-vault";

export type LabelEditMode = "add" | "remove" | "replace";

export function VaultMediaLabels({ labels }: { labels: string[] }) {
  if (!labels.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {labels.slice(0, 3).map((label) => (
        <span
          key={label}
          className="max-w-full truncate rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-medium text-cyan-800"
        >
          {label}
        </span>
      ))}
      {labels.length > 3 && (
        <span className="text-[10px] text-slate-500">+{labels.length - 3}</span>
      )}
    </div>
  );
}

export function VaultActionButton({
  label,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
    >
      {disabled ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Icon className="h-3.5 w-3.5" />
      )}
      {label}
    </button>
  );
}

export function VaultStatus({ value }: { value: string }) {
  const color =
    value === "approved" || value === "cleared" || value === "published" || value === "ready"
      ? "bg-emerald-100 text-emerald-700"
      : value === "rejected" ||
          value === "restricted" ||
          value === "takedown" ||
          value === "failed" ||
          value === "aborted"
        ? "bg-red-100 text-red-700"
        : value === "shortlisted" || value === "uploading"
          ? "bg-amber-100 text-amber-700"
          : "bg-slate-100 text-slate-600";
  return (
    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${color}`}>{value}</span>
  );
}

function parseLabelTokens(raw: string): string[] {
  return raw
    .split(",")
    .map((label) => label.trim())
    .filter(Boolean);
}

export function VaultLabelEditor({
  selectedCount,
  value,
  mode = "add",
  suggestedTags = [],
  saving,
  onChange,
  onModeChange,
  onCancel,
  onSave,
}: {
  selectedCount: number;
  value: string;
  mode?: LabelEditMode;
  suggestedTags?: string[];
  saving: boolean;
  onChange: (value: string) => void;
  onModeChange?: (mode: LabelEditMode) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const tokens = parseLabelTokens(value);
  const lowerSet = new Set(tokens.map((t) => t.toLowerCase()));
  const allSuggestions = Array.from(
    new Set([...CURATOR_PRESET_TAGS, ...suggestedTags]),
  );

  const toggleSuggestion = (tag: string) => {
    const key = tag.toLowerCase();
    if (lowerSet.has(key)) {
      const next = tokens.filter((t) => t.toLowerCase() !== key);
      onChange(next.join(", "));
    } else {
      onChange([...tokens, tag].join(", "));
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-cyan-200 bg-cyan-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900">
          Tags for {selectedCount} selected file{selectedCount === 1 ? "" : "s"}
        </p>
        {onModeChange && (
          <div className="inline-flex rounded-lg border border-cyan-200 bg-white p-0.5 text-xs">
            {(
              [
                { id: "add", label: "Add tags" },
                { id: "remove", label: "Remove tags" },
                { id: "replace", label: "Replace all" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={mode === opt.id}
                onClick={() => onModeChange(opt.id)}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                  mode === opt.id
                    ? "bg-cyan-700 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Clickable preset & existing tags */}
      <div className="flex flex-wrap gap-1.5">
        {allSuggestions.slice(0, 24).map((tag) => {
          const active = lowerSet.has(tag.toLowerCase());
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleSuggestion(tag)}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-cyan-700 bg-cyan-700 text-white"
                  : "border-cyan-200 bg-white text-slate-700 hover:border-cyan-400"
              }`}
            >
              {active ? `✓ ${tag}` : `+ ${tag}`}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm font-medium text-slate-800">
          Custom or comma-separated tags
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="e.g. Reel, Social Ready, Freestyle, Coaching"
            className="mt-1.5 w-full rounded-xl border border-cyan-200 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-500"
          />
          <span className="mt-1 block text-xs font-normal text-slate-600">
            {mode === "add"
              ? "Adds these tags without removing existing tags on the selected files."
              : mode === "remove"
                ? "Removes only these tags from the selected files."
                : "Replaces all tags on every selected file."}
          </span>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-xl bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
          >
            {mode === "add"
              ? "Add tags"
              : mode === "remove"
                ? "Remove tags"
                : "Replace tags"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function VaultNotesEditor({
  selectedCount,
  value,
  saving,
  onChange,
  onCancel,
  onSave,
}: {
  selectedCount: number;
  value: string;
  saving: boolean;
  onChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm font-medium text-slate-800">
          Curator / social handoff notes for {selectedCount} selected file
          {selectedCount === 1 ? "" : "s"}
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            rows={2}
            placeholder="e.g. Best clip for Friday Reel — crop vertical 0:08–0:22; great reaction at finish"
            className="mt-2 w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
          <span className="mt-1 block text-xs font-normal text-slate-500">
            Notes stay private inside the vault for curators, admins, and the social media team.
          </span>
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
          >
            Save notes
          </button>
        </div>
      </div>
    </div>
  );
}

export function VaultDeleteDialog({
  selectedCount,
  mode,
  deleting,
  onModeChange,
  onCancel,
  onConfirm,
}: {
  selectedCount: number;
  mode: "vault" | "storage";
  deleting: boolean;
  onModeChange: (mode: "vault" | "storage") => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-red-100 p-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              Delete {selectedCount} selected file{selectedCount === 1 ? "" : "s"}?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Choose whether to hide the files from this vault while retaining their private
              originals, or permanently erase all original, preview and published copies from AWS
              storage.
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-3">
          <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-4">
            <input
              type="radio"
              name="delete-mode"
              checked={mode === "vault"}
              onChange={() => onModeChange("vault")}
            />
            <span>
              <span className="block font-semibold text-slate-900">Remove from vault</span>
              <span className="text-sm text-slate-500">
                Hides the files here but retains private originals in storage for recovery.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <input
              type="radio"
              name="delete-mode"
              checked={mode === "storage"}
              onChange={() => onModeChange("storage")}
            />
            <span>
              <span className="block font-semibold text-red-900">
                Permanently delete from AWS storage
              </span>
              <span className="text-sm text-red-700">
                Irreversible. Deletes originals, previews and any published copies.
              </span>
            </span>
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
          >
            {deleting
              ? "Deleting…"
              : mode === "storage"
                ? "Delete permanently"
                : "Remove from vault"}
          </button>
        </div>
      </div>
    </div>
  );
}
