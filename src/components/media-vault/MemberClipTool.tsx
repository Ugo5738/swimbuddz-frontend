"use client";

import { useEffect, useRef, useState } from "react";
import { apiGet, apiPost } from "@/lib/api";
import { CURATOR_PRESET_TAGS } from "@/lib/media-vault";
import {
  CheckCircle2,
  Clock,
  Download,
  FolderPlus,
  Play,
  Scissors,
} from "lucide-react";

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

const QUICK_CLIP_TAGS = CURATOR_PRESET_TAGS.slice(0, 10);

const display = (sec: number) => {
  const value = Math.max(0, Math.floor(sec));
  return `${Math.floor(value / 60).toString().padStart(2, "0")}:${(value % 60).toString().padStart(2, "0")}`;
};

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
}: MemberClipToolProps) {
  const total = Math.floor(duration);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(() => (total >= 2 ? Math.min(15, total) : 15));
  const [saveToVault, setSaveToVault] = useState(canSaveToVault);
  const [clipTitle, setClipTitle] = useState(defaultTitle);
  const [clipLabels, setClipLabels] = useState<string[]>([]);
  const [clip, setClip] = useState<Clip | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [lastClipId, setLastClipId] = useState<string | null>(null);
  const notifiedSavedId = useRef<string | null>(null);
  const storageKey = `swimbuddz:member-clip:${videoId}`;

  useEffect(() => {
    setSaveToVault(canSaveToVault);
  }, [canSaveToVault]);

  useEffect(() => {
    setClipTitle(defaultTitle);
    setClipLabels([]);
    setClip(null);
    setError("");
    setStart(0);
    setEnd(total >= 2 ? Math.min(15, total) : 15);
  }, [videoId, defaultTitle, total]);

  useEffect(() => {
    if (total < 2) return;
    setStart((prev) => Math.min(prev, Math.max(0, total - 1)));
    setEnd((prev) => {
      const clamped = Math.min(prev, total);
      return clamped < 1 ? Math.min(15, total) : clamped;
    });
  }, [total]);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved) {
        setLastClipId(saved);
        apiGet<Clip>(`/api/v1/media/vaults/my-videos/clips/${saved}`, {
          auth: true,
        })
          .then(setClip)
          .catch(() => window.sessionStorage.removeItem(storageKey));
      }
    } catch {
      /* private mode */
    }
  }, [storageKey]);

  useEffect(() => {
    if (!clip || !["pending", "processing"].includes(clip.status)) return;
    let active = true;
    const poll = window.setInterval(() => {
      apiGet<Clip>(`/api/v1/media/vaults/my-videos/clips/${clip.id}`, {
        auth: true,
      })
        .then((next) => {
          if (active) setClip(next);
        })
        .catch((e) => {
          if (active) {
            setError(
              e instanceof Error ? e.message : "Clip status unavailable",
            );
            setClip(null);
          }
        });
    }, 3500);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [clip?.id, clip?.status]);

  useEffect(() => {
    if (
      clip?.status === "ready" &&
      clip.save_to_vault &&
      clip.id !== notifiedSavedId.current
    ) {
      notifiedSavedId.current = clip.id;
      onSavedToVault?.();
    }
  }, [clip?.id, clip?.status, clip?.save_to_vault, onSavedToVault]);

  const toggleLabel = (tag: string) => {
    setClipLabels((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const setStartFromPlayhead = () => {
    if (currentTime == null || !Number.isFinite(currentTime)) return;
    const nextStart = Math.max(0, Math.min(Math.floor(currentTime), total - 1));
    setStart(nextStart);
    if (end <= nextStart) {
      setEnd(Math.min(total, nextStart + 15));
    }
  };

  const setEndFromPlayhead = () => {
    if (currentTime == null || !Number.isFinite(currentTime)) return;
    const nextEnd = Math.max(1, Math.min(Math.ceil(currentTime), total));
    setEnd(nextEnd);
    if (start >= nextEnd) {
      setStart(Math.max(0, nextEnd - 15));
    }
  };

  const makeClip = async () => {
    setWorking(true);
    setError("");
    setClip(null);
    try {
      const payload: Record<string, unknown> = {
        start_ms: Math.round(start * 1000),
        end_ms: Math.round(end * 1000),
      };
      if (canSaveToVault && saveToVault) {
        payload.save_to_vault = true;
        if (clipTitle.trim()) payload.title = clipTitle.trim();
        if (clipLabels.length > 0) payload.labels = clipLabels;
      }
      const result = await apiPost<Clip>(
        `/api/v1/media/vaults/my-videos/${videoId}/clips`,
        payload,
        { auth: true },
      );
      setClip(result);
      setLastClipId(result.id);
      try {
        window.sessionStorage.setItem(storageKey, result.id);
      } catch {
        /* private browsing */
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare clip");
    } finally {
      setWorking(false);
    }
  };

  if (!Number.isFinite(duration) || total < 2) {
    return (
      <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        Load the video to select a clip.
      </p>
    );
  }

  const clipLength = Math.max(0, end - start);
  const tooLong = clipLength > 90;

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold text-slate-900">
          <Scissors className="h-4 w-4 text-cyan-700" />
          {canSaveToVault ? "Cut & save clip" : "Save a short clip"}
        </h3>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            tooLong
              ? "bg-rose-100 text-rose-800"
              : "bg-cyan-100 text-cyan-900"
          }`}
        >
          <Clock className="h-3 w-3" />
          Length: {display(clipLength)} {tooLong ? "(max 01:30)" : "/ max 01:30"}
        </span>
      </div>

      <p className="text-xs text-slate-600">
        {isCuratorOrAdmin
          ? "Cut a 1–90 second segment without altering the original file. Curators can save clips directly back into this vault or download them."
          : "Choose any portion of the recording from the lighter playback copy. Your full recording stays unchanged. Up to five clips per day; download link expires after 24 hours."}
      </p>

      {/* Playhead sync & preview buttons */}
      {(currentTime != null || onPreviewRange) && (
        <div className="flex flex-wrap items-center gap-2">
          {currentTime != null && (
            <>
              <button
                type="button"
                onClick={setStartFromPlayhead}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Set Start = {display(currentTime)}
              </button>
              <button
                type="button"
                onClick={setEndFromPlayhead}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Set End = {display(currentTime)}
              </button>
            </>
          )}
          {onPreviewRange && (
            <button
              type="button"
              disabled={clipLength < 1}
              onClick={() => onPreviewRange(start, end)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-600 bg-white px-2.5 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-50 disabled:opacity-40"
            >
              <Play className="h-3 w-3 fill-current" />
              Preview Clip
            </button>
          )}
        </div>
      )}

      {/* Range sliders */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="text-xs font-medium text-slate-700">
          Start · {display(start)}
          <input
            aria-label="Clip start"
            type="range"
            min={0}
            max={Math.max(0, total - 1)}
            value={start}
            onChange={(e) => {
              const next = Number(e.target.value);
              setStart(next);
              setEnd(Math.max(next + 1, Math.min(end, total)));
              onSeek?.(next);
            }}
            className="mt-2 w-full"
          />
        </label>
        <label className="text-xs font-medium text-slate-700">
          End · {display(end)}
          <input
            aria-label="Clip end"
            type="range"
            min={1}
            max={total}
            value={Math.min(end, total)}
            onChange={(e) => {
              const next = Number(e.target.value);
              setEnd(next);
              setStart(Math.min(start, Math.max(0, next - 1)));
            }}
            className="mt-2 w-full"
          />
        </label>
      </div>

      {/* Curator destination toggle + metadata */}
      {canSaveToVault && (
        <div className="space-y-3 rounded-lg border border-cyan-200 bg-white p-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={saveToVault}
              onClick={() => setSaveToVault(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                saveToVault
                  ? "border-cyan-600 bg-cyan-600 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Save clip to vault
            </button>
            <button
              type="button"
              aria-pressed={!saveToVault}
              onClick={() => setSaveToVault(false)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                !saveToVault
                  ? "border-cyan-600 bg-cyan-600 text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              Download clip only
            </button>
          </div>

          {saveToVault && (
            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-slate-700">
                Clip filename / title (optional)
                <input
                  type="text"
                  value={clipTitle}
                  onChange={(e) => setClipTitle(e.target.value)}
                  placeholder="e.g. Freestyle breathing highlight"
                  maxLength={120}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
                />
              </label>
              <div>
                <p className="text-xs font-medium text-slate-700">
                  Tags for saved clip (optional — &ldquo;Clip&rdquo; is added automatically)
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {QUICK_CLIP_TAGS.map((tag) => {
                    const active = clipLabels.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleLabel(tag)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                          active
                            ? "border-cyan-600 bg-cyan-100 text-cyan-900"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void makeClip()}
          disabled={working || clipLength < 1 || tooLong || end > total}
          className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-40"
        >
          {canSaveToVault && saveToVault ? (
            <>
              <FolderPlus className="h-4 w-4" />
              {working ? "Saving clip…" : "Save clip to vault"}
            </>
          ) : (
            <>
              <Scissors className="h-4 w-4" />
              {working ? "Requesting…" : "Create clip"}
            </>
          )}
        </button>
      </div>

      {clip && ["pending", "processing"].includes(clip.status) && (
        <p
          role="status"
          className="rounded-lg bg-cyan-50 p-3 text-sm text-cyan-900"
        >
          Clip {clip.status === "pending" ? "queued" : "processing"} —{" "}
          {clip.save_to_vault
            ? "it will appear in this vault automatically once rendering finishes."
            : "your selection has been saved. You can close this viewer and return later."}
        </p>
      )}

      {clip?.status === "ready" && clip.save_to_vault && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Saved to vault as a curated clip!
          </span>
          {clip.download_url && (
            <a
              href={clip.download_url}
              download="curated-swim-clip.mp4"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Download className="h-3.5 w-3.5" />
              Download clip
            </a>
          )}
        </div>
      )}

      {clip?.status === "ready" && !clip.save_to_vault && clip.download_url && (
        <a
          href={clip.download_url}
          download="my-swim-clip.mp4"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-600 bg-white px-4 py-2.5 text-sm font-semibold text-cyan-800 hover:bg-cyan-50"
        >
          <Download className="h-4 w-4" /> Download my clip
        </a>
      )}

      {clip?.status === "failed" && (
        <p role="alert" className="text-sm text-red-600">
          Clip processing failed:{" "}
          {clip.error_message || "Try again or contact the media team."}
        </p>
      )}
      {lastClipId && !clip && (
        <p className="text-xs text-slate-500">
          Your previous clip request is being recovered. Request ID:{" "}
          {lastClipId}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
