"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FolderPlus,
  Loader2,
  Play,
  Scissors,
} from "lucide-react";
import { toast } from "sonner";

import { apiGet, apiPost } from "@/lib/api";
import { CuratorTagInput } from "./CuratorTagInput";

type Clip = {
  id: string;
  status: "pending" | "processing" | "ready" | "failed";
  start_ms: number;
  end_ms: number;
  expires_at: string;
  download_url: string | null;
  save_to_vault?: boolean;
  saved_media_item_id?: string | null;
  error_message?: string | null;
};

const MEMBER_MAX_CLIP_SEC = 90;

function roundMs(sec: number): number {
  return Math.round(Math.max(0, sec) * 1000) / 1000;
}

/**
 * Formats seconds with sub-second precision (MM:SS.dd or HH:MM:SS.dd).
 */
export function formatClipTimestamp(sec: number, showHours = false): string {
  if (!Number.isFinite(sec) || sec < 0) {
    return showHours ? "00:00:00.00" : "00:00.00";
  }
  const totalMs = Math.round(sec * 1000);
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1000);
  const centis = Math.floor((totalMs % 1000) / 10);
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  const cc = String(centis).padStart(2, "0");
  if (showHours || hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}.${cc}`;
  }
  return `${mm}:${ss}.${cc}`;
}

/**
 * Parses flexible timestamp inputs such as "12.45", "1:23.450", "01:02:15.25",
 * or "45" into exact seconds (millisecond precision). Returns null if invalid.
 */
export function parseClipTimestamp(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const parts = cleaned.split(":");
  if (parts.length > 3) return null;
  const numbers = parts.map((p) => Number(p));
  if (numbers.some((n) => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 1) {
    return roundMs(numbers[0]);
  }
  if (parts.length === 2) {
    const [m, s] = numbers;
    if (s >= 60) return null;
    return roundMs(m * 60 + s);
  }
  const [h, m, s] = numbers;
  if (m >= 60 || s >= 60) return null;
  return roundMs(h * 3600 + m * 60 + s);
}

export type MemberClipToolProps = {
  videoId: string;
  duration: number;
  canSaveToVault?: boolean;
  isCuratorOrAdmin?: boolean;
  currentTime?: number;
  onSeek?: (seconds: number) => void;
  onPreviewRange?: (startSec: number, endSec: number) => void;
  onSavedToVault?: () => void;
  defaultTitle?: string;
  availableTags?: string[];
};

export function MemberClipTool({
  videoId,
  duration,
  canSaveToVault = false,
  isCuratorOrAdmin = false,
  currentTime,
  onSeek,
  onPreviewRange,
  onSavedToVault,
  defaultTitle = "",
  availableTags = [],
}: MemberClipToolProps) {
  const validDuration = Number.isFinite(duration) && duration >= 1 ? roundMs(duration) : 0;
  const showHours = validDuration >= 3600;

  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(() =>
    validDuration >= 1 ? Math.min(15, validDuration) : 15,
  );
  const [startText, setStartText] = useState(() =>
    formatClipTimestamp(0, showHours),
  );
  const [endText, setEndText] = useState(() =>
    formatClipTimestamp(
      validDuration >= 1 ? Math.min(15, validDuration) : 15,
      showHours,
    ),
  );
  const [timestampError, setTimestampError] = useState("");
  const [saveToVault, setSaveToVault] = useState(canSaveToVault);
  const [clipTitle, setClipTitle] = useState(defaultTitle);
  const [clipLabels, setClipLabels] = useState<string[]>([]);
  const [clips, setClips] = useState<Clip[]>([]);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const notifiedReadyIds = useRef<Set<string>>(new Set());
  const notifiedFailedIds = useRef<Set<string>>(new Set());
  const statusSectionRef = useRef<HTMLDivElement | null>(null);
  const storageKey = `swimbuddz:member-clips:${videoId}`;

  useEffect(() => {
    setSaveToVault(canSaveToVault);
  }, [canSaveToVault]);

  // Reset range when video changes
  useEffect(() => {
    const initialEnd = validDuration >= 1 ? Math.min(15, validDuration) : 15;
    setClipTitle(defaultTitle);
    setClipLabels([]);
    setError("");
    setTimestampError("");
    setStart(0);
    setEnd(initialEnd);
    setStartText(formatClipTimestamp(0, showHours));
    setEndText(formatClipTimestamp(initialEnd, showHours));
  }, [videoId, defaultTitle, validDuration, showHours]);

  // Recover clips requested earlier in this browser session
  useEffect(() => {
    let active = true;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) {
        setClips([]);
        return;
      }
      const parsed = JSON.parse(raw) as unknown;
      const ids = Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === "string").slice(0, 8)
        : [];
      if (!ids.length) {
        setClips([]);
        return;
      }
      Promise.all(
        ids.map((id) =>
          apiGet<Clip>(`/api/v1/media/vaults/my-videos/clips/${id}`, {
            auth: true,
          }).catch(() => null),
        ),
      ).then((results) => {
        if (!active) return;
        const found = results.filter((c): c is Clip => Boolean(c));
        setClips(found);
      });
    } catch {
      /* private mode */
    }
    return () => {
      active = false;
    };
  }, [storageKey]);

  const activeClipIdsKey = clips
    .filter((c) => c.status === "pending" || c.status === "processing")
    .map((c) => c.id)
    .join(",");

  // Poll any pending / processing clips
  useEffect(() => {
    if (!activeClipIdsKey) return;
    const idsToPoll = activeClipIdsKey.split(",");
    let alive = true;
    const poll = window.setInterval(() => {
      Promise.all(
        idsToPoll.map((id) =>
          apiGet<Clip>(`/api/v1/media/vaults/my-videos/clips/${id}`, {
            auth: true,
          }).catch(() => null),
        ),
      ).then((updates) => {
        if (!alive) return;
        const byId = new Map<string, Clip>();
        for (const u of updates) {
          if (u) byId.set(u.id, u);
        }
        if (!byId.size) return;
        setClips((prev) => prev.map((c) => byId.get(c.id) ?? c));
      });
    }, 3000);
    return () => {
      alive = false;
      clearInterval(poll);
    };
  }, [activeClipIdsKey]);

  // Fire toast & refresh vault grid when a clip finishes or fails
  useEffect(() => {
    for (const c of clips) {
      if (c.status === "ready" && !notifiedReadyIds.current.has(c.id)) {
        notifiedReadyIds.current.add(c.id);
        if (c.save_to_vault) {
          toast.success("Clip saved to vault! It is now ready to tag or share.");
          onSavedToVault?.();
        } else {
          toast.success("Your clip is ready to download.");
        }
      } else if (
        c.status === "failed" &&
        !notifiedFailedIds.current.has(c.id)
      ) {
        notifiedFailedIds.current.add(c.id);
        toast.error(
          c.error_message || "Clip rendering failed. Please try again.",
        );
      }
    }
  }, [clips, onSavedToVault]);

  const persistClipIds = (nextClips: Clip[]) => {
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify(nextClips.slice(0, 8).map((c) => c.id)),
      );
    } catch {
      /* private mode */
    }
  };

  const applyStart = (nextRaw: number, shouldSeek = false) => {
    if (validDuration < 1) return;
    const maxStart = Math.max(0, roundMs(validDuration - 1));
    const clampedStart = roundMs(Math.min(Math.max(0, nextRaw), maxStart));
    let nextEnd = end;
    if (nextEnd < clampedStart + 1) {
      nextEnd = roundMs(Math.min(validDuration, clampedStart + 1));
    }
    setStart(clampedStart);
    setEnd(nextEnd);
    setStartText(formatClipTimestamp(clampedStart, showHours));
    setEndText(formatClipTimestamp(nextEnd, showHours));
    setTimestampError("");
    if (shouldSeek) onSeek?.(clampedStart);
  };

  const applyEnd = (nextRaw: number, shouldSeek = false) => {
    if (validDuration < 1) return;
    const clampedEnd = roundMs(Math.min(Math.max(1, nextRaw), validDuration));
    let nextStart = start;
    if (nextStart > clampedEnd - 1) {
      nextStart = roundMs(Math.max(0, clampedEnd - 1));
    }
    setStart(nextStart);
    setEnd(clampedEnd);
    setStartText(formatClipTimestamp(nextStart, showHours));
    setEndText(formatClipTimestamp(clampedEnd, showHours));
    setTimestampError("");
    if (shouldSeek) onSeek?.(clampedEnd);
  };

  const commitStartText = () => {
    const parsed = parseClipTimestamp(startText);
    if (parsed === null) {
      setTimestampError(
        "Enter Start as MM:SS.ms or HH:MM:SS.ms (e.g. 00:12.45 or 1:05:30.20).",
      );
      setStartText(formatClipTimestamp(start, showHours));
      return;
    }
    applyStart(parsed, true);
  };

  const commitEndText = () => {
    const parsed = parseClipTimestamp(endText);
    if (parsed === null) {
      setTimestampError(
        "Enter End as MM:SS.ms or HH:MM:SS.ms (e.g. 02:45.80 or 0:40:00.00).",
      );
      setEndText(formatClipTimestamp(end, showHours));
      return;
    }
    applyEnd(parsed, true);
  };

  const setStartFromPlayhead = () => {
    if (currentTime == null || !Number.isFinite(currentTime)) return;
    applyStart(currentTime, false);
  };

  const setEndFromPlayhead = () => {
    if (currentTime == null || !Number.isFinite(currentTime)) return;
    applyEnd(currentTime, false);
  };

  const makeClip = async () => {
    setWorking(true);
    setError("");
    try {
      const startMs = Math.round(start * 1000);
      const endMs = Math.round(end * 1000);
      const payload: Record<string, unknown> = {
        start_ms: startMs,
        end_ms: endMs,
      };
      const savingToVault = Boolean(canSaveToVault && saveToVault);
      if (savingToVault) {
        payload.save_to_vault = true;
        if (clipTitle.trim()) payload.title = clipTitle.trim();
        if (clipLabels.length > 0) payload.labels = clipLabels;
      }
      const result = await apiPost<Clip>(
        `/api/v1/media/vaults/my-videos/${videoId}/clips`,
        payload,
        { auth: true },
      );
      setClips((prev) => {
        const next = [result, ...prev.filter((c) => c.id !== result.id)].slice(
          0,
          8,
        );
        persistClipIds(next);
        return next;
      });
      const rangeLabel = `${formatClipTimestamp(start, showHours)} → ${formatClipTimestamp(end, showHours)}`;
      toast.info(
        savingToVault
          ? `Clip queued (${rangeLabel}) — saving to vault in the background.`
          : `Clip queued (${rangeLabel}) — preparing download in the background.`,
      );
      window.requestAnimationFrame(() => {
        statusSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Could not prepare clip";
      setError(message);
      toast.error(message);
    } finally {
      setWorking(false);
    }
  };

  if (!validDuration || validDuration < 1) {
    return (
      <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        Load the video to select a clip.
      </p>
    );
  }

  const clipLength = roundMs(Math.max(0, end - start));
  const tooShort = clipLength < 1;
  const tooLong = !isCuratorOrAdmin && clipLength > MEMBER_MAX_CLIP_SEC;
  const isSavingToVault = Boolean(canSaveToVault && saveToVault);

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold text-slate-900">
          <Scissors className="h-4 w-4 text-cyan-700" />
          {canSaveToVault ? "Clip editor" : "Save a short clip"}
        </h3>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            tooLong || tooShort
              ? "bg-rose-100 text-rose-800"
              : "bg-cyan-100 text-cyan-900"
          }`}
        >
          <Clock className="h-3 w-3" />
          Length: {formatClipTimestamp(clipLength, showHours)}
          {!isCuratorOrAdmin ? " / max 01:30.00" : ""}
        </span>
      </div>

      <p className="text-xs text-slate-600">
        {isCuratorOrAdmin
          ? "Trim any duration (even multi-minute segments) with millisecond precision without altering the original file."
          : "Choose a portion of the recording (up to 90 seconds). Your full recording stays unchanged. Up to five clips per day; download link expires after 24 hours."}
      </p>

      {/* Playhead capture & range preview */}
      {(currentTime != null || onPreviewRange) && (
        <div className="flex flex-wrap items-center gap-2">
          {currentTime != null && (
            <>
              <button
                type="button"
                onClick={setStartFromPlayhead}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Set Start = {formatClipTimestamp(currentTime, showHours)}
              </button>
              <button
                type="button"
                onClick={setEndFromPlayhead}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Set End = {formatClipTimestamp(currentTime, showHours)}
              </button>
            </>
          )}
          {onPreviewRange && (
            <button
              type="button"
              disabled={tooShort}
              onClick={() => onPreviewRange(start, end)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-600 bg-white px-2.5 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-50 disabled:opacity-40"
            >
              <Play className="h-3 w-3 fill-current" />
              Preview Clip
            </button>
          )}
        </div>
      )}

      {/* Granular sliders + direct timestamp inputs + frame/sub-second nudges */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Start controls */}
        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`clip-start-ts-${videoId}`}
              className="text-xs font-semibold text-slate-700"
            >
              Start timestamp
            </label>
            <input
              id={`clip-start-ts-${videoId}`}
              type="text"
              inputMode="decimal"
              value={startText}
              onChange={(e) => setStartText(e.target.value)}
              onBlur={commitStartText}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitStartText();
                }
              }}
              aria-label="Start timestamp"
              className="w-28 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus:border-cyan-500 focus:bg-white focus:outline-none"
            />
          </div>
          <input
            aria-label="Clip start"
            type="range"
            min={0}
            max={Math.max(0, roundMs(validDuration - 1))}
            step={0.01}
            value={start}
            onChange={(e) => applyStart(Number(e.target.value), true)}
            className="w-full"
          />
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
            {[
              { label: "-1s", delta: -1 },
              { label: "-0.1s", delta: -0.1 },
              { label: "-1f", delta: -0.033 },
              { label: "+1f", delta: 0.033 },
              { label: "+0.1s", delta: 0.1 },
              { label: "+1s", delta: 1 },
            ].map((nudge) => (
              <button
                key={nudge.label}
                type="button"
                onClick={() => applyStart(start + nudge.delta, true)}
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono font-medium text-slate-700 hover:bg-slate-100"
              >
                {nudge.label}
              </button>
            ))}
          </div>
        </div>

        {/* End controls */}
        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`clip-end-ts-${videoId}`}
              className="text-xs font-semibold text-slate-700"
            >
              End timestamp
            </label>
            <input
              id={`clip-end-ts-${videoId}`}
              type="text"
              inputMode="decimal"
              value={endText}
              onChange={(e) => setEndText(e.target.value)}
              onBlur={commitEndText}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitEndText();
                }
              }}
              aria-label="End timestamp"
              className="w-28 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus:border-cyan-500 focus:bg-white focus:outline-none"
            />
          </div>
          <input
            aria-label="Clip end"
            type="range"
            min={1}
            max={validDuration}
            step={0.01}
            value={Math.min(end, validDuration)}
            onChange={(e) => applyEnd(Number(e.target.value), true)}
            className="w-full"
          />
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
            {[
              { label: "-1s", delta: -1 },
              { label: "-0.1s", delta: -0.1 },
              { label: "-1f", delta: -0.033 },
              { label: "+1f", delta: 0.033 },
              { label: "+0.1s", delta: 0.1 },
              { label: "+1s", delta: 1 },
            ].map((nudge) => (
              <button
                key={nudge.label}
                type="button"
                onClick={() => applyEnd(end + nudge.delta, true)}
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono font-medium text-slate-700 hover:bg-slate-100"
              >
                {nudge.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {timestampError && (
        <p role="alert" className="text-xs font-medium text-rose-700">
          {timestampError}
        </p>
      )}

      {/* Curator destination choice + optional title & custom tag picker */}
      {canSaveToVault && (
        <div className="space-y-3 rounded-lg border border-cyan-200 bg-white p-3">
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-slate-800">
              Where should this clip go?
            </legend>
            <div className="flex flex-wrap gap-4 text-xs text-slate-700">
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="radio"
                  name={`clip-destination-${videoId}`}
                  checked={saveToVault}
                  onChange={() => setSaveToVault(true)}
                />
                Add to this vault (keeps it in Review &amp; Library)
              </label>
              <label className="flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="radio"
                  name={`clip-destination-${videoId}`}
                  checked={!saveToVault}
                  onChange={() => setSaveToVault(false)}
                />
                Download only (temporary 24h link)
              </label>
            </div>
          </fieldset>

          {saveToVault && (
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <label className="block text-xs font-medium text-slate-700">
                Clip title / filename (optional)
                <input
                  type="text"
                  value={clipTitle}
                  onChange={(e) => setClipTitle(e.target.value)}
                  placeholder="e.g. Freestyle breathing highlight"
                  maxLength={120}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
                />
              </label>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-700">
                  Tags for saved clip (optional — &ldquo;Clip&rdquo; is added
                  automatically)
                </p>
                <CuratorTagInput
                  selected={clipLabels}
                  suggestions={availableTags}
                  theme="light"
                  inputLabel="Add or search clip tag"
                  placeholder="Type a custom tag or pick below…"
                  onAdd={(tag) =>
                    setClipLabels((prev) =>
                      prev.some((t) => t.toLowerCase() === tag.toLowerCase())
                        ? prev
                        : [...prev, tag],
                    )
                  }
                  onRemove={(tag) =>
                    setClipLabels((prev) => prev.filter((t) => t !== tag))
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Single unmistakable primary action button */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void makeClip()}
          disabled={working || tooShort || tooLong || end > validDuration + 0.01}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-cyan-800 disabled:opacity-40"
        >
          {working ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Queueing clip…
            </>
          ) : isSavingToVault ? (
            <>
              <FolderPlus className="h-4 w-4" />
              Cut &amp; Save Clip
            </>
          ) : (
            <>
              <Scissors className="h-4 w-4" />
              Cut &amp; Download Clip
            </>
          )}
        </button>
        <span className="text-xs text-slate-500">
          Range: {formatClipTimestamp(start, showHours)} →{" "}
          {formatClipTimestamp(end, showHours)}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      {/* Live Clip Activity Queue */}
      <div ref={statusSectionRef} className="space-y-2">
        {clips.map((c) => {
          const rangeText = `${formatClipTimestamp(c.start_ms / 1000, showHours)} → ${formatClipTimestamp(c.end_ms / 1000, showHours)}`;
          if (c.status === "pending" || c.status === "processing") {
            return (
              <div
                key={c.id}
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-cyan-200 bg-cyan-50 p-3 text-xs text-cyan-950"
              >
                <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-cyan-700" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {c.status === "pending"
                      ? "Clip queued"
                      : "Rendering clip from original…"}{" "}
                    ({rangeText})
                  </p>
                  <p className="mt-0.5 text-cyan-800">
                    {c.save_to_vault
                      ? "Processing in the background — it will appear automatically in this vault once ready. You can cut another clip or close this player."
                      : "Processing in the background — you can close this player and return later."}
                  </p>
                </div>
              </div>
            );
          }
          if (c.status === "ready") {
            return (
              <div
                key={c.id}
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950"
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {c.save_to_vault
                    ? `Saved to vault (${rangeText})`
                    : `Clip ready (${rangeText})`}
                </span>
                {c.download_url && (
                  <a
                    href={c.download_url}
                    download="swimbuddz-clip.mp4"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download clip
                  </a>
                )}
              </div>
            );
          }
          return (
            <div
              key={c.id}
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Clip ({rangeText}) failed:{" "}
                {c.error_message || "Try again or contact the media team."}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
