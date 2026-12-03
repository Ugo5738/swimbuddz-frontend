"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  Play,
  Scissors,
  ShieldCheck,
  Star,
  Tags,
  X,
} from "lucide-react";

import type { VaultMedia } from "@/lib/media-vault";
import { CuratorTagInput } from "./CuratorTagInput";
import { MemberClipTool } from "./MemberClipTool";

export function VaultVideoThumbnail({
  item,
  onWatch,
}: {
  item: VaultMedia;
  onWatch: () => void;
}) {
  const isPreparing =
    item.preview_status === "pending" || item.preview_status === "processing";
  const isReady = Boolean(item.preview_url);

  return (
    <>
      {item.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.thumbnail_url}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center text-slate-400">
          <FileVideo className="h-9 w-9" />
        </div>
      )}
      <button
        type="button"
        onClick={onWatch}
        disabled={item.processing_status !== "ready"}
        aria-label={`Watch ${item.original_filename ?? "video"}`}
        className="absolute inset-0 flex items-center justify-center bg-slate-950/15 text-white transition hover:bg-slate-950/35 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPreparing ? (
          <span className="flex items-center gap-1.5 rounded-full bg-cyan-950/90 px-3 py-2 text-[11px] font-semibold text-cyan-100 shadow-lg ring-1 ring-cyan-400/40">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
            Preparing preview…
          </span>
        ) : isReady ? (
          <span className="flex items-center gap-2 rounded-full bg-slate-950/80 px-3 py-2 text-xs font-semibold shadow-lg">
            <Play className="h-4 w-4 fill-current" /> Watch
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-full bg-slate-900/85 px-3 py-2 text-[11px] font-semibold text-amber-100 shadow-lg ring-1 ring-amber-400/40">
            <Play className="h-3.5 w-3.5 fill-current text-amber-300" />
            Prepare &amp; watch
          </span>
        )}
      </button>
    </>
  );
}

export function VaultVideoDialog({
  item,
  working,
  error,
  onError,
  onRequest,
  onClose,
  canRequest = true,
  canEditClip = false,
  canCurate = false,
  availableTags = [],
  onCustomTagCreated,
  onQuickReview,
  onSavedToVault,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  positionLabel,
}: {
  item: VaultMedia;
  working: boolean;
  error: boolean;
  onError: () => void;
  onRequest: (force: boolean) => void;
  onClose: () => void;
  canRequest?: boolean;
  canEditClip?: boolean;
  canCurate?: boolean;
  availableTags?: string[];
  onCustomTagCreated?: (tag: string) => void;
  onQuickReview?: (
    body: Record<string, unknown>,
    successMessage: string,
  ) => Promise<void>;
  onSavedToVault?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
}) {
  const isImage = item.media_type === "IMAGE";
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewEndRef = useRef<number | null>(null);

  const [duration, setDuration] = useState(item.duration_seconds ?? 0);
  const [currentTime, setCurrentTime] = useState(0);
  const [showClipTool, setShowClipTool] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showQuickTags, setShowQuickTags] = useState(false);
  const [notesDraft, setNotesDraft] = useState(item.review_notes ?? "");
  const [triaging, setTriaging] = useState(false);

  useEffect(() => {
    setDuration(item.duration_seconds ?? 0);
    setCurrentTime(0);
    previewEndRef.current = null;
    setNotesDraft(item.review_notes ?? "");
  }, [item.id, item.duration_seconds, item.review_notes]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (event.key === "ArrowLeft" && hasPrev && onPrev) {
        event.preventDefault();
        onPrev();
      } else if (event.key === "ArrowRight" && hasNext && onNext) {
        event.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, hasPrev, hasNext, onPrev, onNext]);

  const handleSeek = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seconds;
    setCurrentTime(seconds);
  };

  const handlePreviewRange = (startSec: number, endSec: number) => {
    if (!videoRef.current) return;
    previewEndRef.current = endSec;
    videoRef.current.currentTime = startSec;
    setCurrentTime(startSec);
    void videoRef.current.play().catch(() => undefined);
  };

  const runQuickReview = async (
    body: Record<string, unknown>,
    message: string,
  ) => {
    if (!onQuickReview) return;
    setTriaging(true);
    try {
      await onQuickReview(body, message);
    } finally {
      setTriaging(false);
    }
  };

  const handleAddTag = async (tag: string) => {
    onCustomTagCreated?.(tag);
    await runQuickReview({ add_labels: [tag] }, `Added tag "${tag}"`);
  };

  const handleRemoveTag = async (tag: string) => {
    await runQuickReview({ remove_labels: [tag] }, `Removed tag "${tag}"`);
  };

  const imageSrc = item.preview_url || item.thumbnail_url;
  const dialogLabel = isImage
    ? `View ${item.original_filename ?? "photo"}`
    : `Watch ${item.original_filename ?? "video"}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dialogLabel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 sm:p-6"
    >
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-slate-900 text-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-semibold">
                {item.original_filename ??
                  (isImage ? "Photo preview" : "Video preview")}
              </p>
              {positionLabel && (
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-slate-300">
                  {positionLabel}
                </span>
              )}
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-200">
                {item.review_status}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-200">
                consent: {item.consent_status}
              </span>
              {item.rating ? (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  {item.rating}★
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {(hasPrev || hasNext) && (
              <>
                <button
                  type="button"
                  onClick={onPrev}
                  disabled={!hasPrev}
                  aria-label="Previous item"
                  className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-30"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={!hasNext}
                  aria-label="Next item"
                  className="rounded-lg p-2 hover:bg-white/10 disabled:opacity-30"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isImage ? "Close photo" : "Close video"}
              className="rounded-lg p-2 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isImage ? (
            imageSrc ? (
              <div className="flex items-center justify-center bg-black p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt={item.original_filename ?? "Photo preview"}
                  className="max-h-[65dvh] w-auto max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 text-center">
                <ImageIcon className="h-9 w-9 text-slate-400" />
                <p className="text-sm text-slate-300">
                  Photo preview is still preparing.
                </p>
              </div>
            )
          ) : item.preview_url && !error ? (
            <>
              <video
                ref={videoRef}
                key={item.preview_url}
                controls
                playsInline
                preload="auto"
                poster={item.thumbnail_url ?? undefined}
                onError={onError}
                onLoadedMetadata={(event) =>
                  setDuration(event.currentTarget.duration)
                }
                onTimeUpdate={(event) => {
                  const now = event.currentTarget.currentTime;
                  setCurrentTime(now);
                  if (
                    previewEndRef.current !== null &&
                    now >= previewEndRef.current
                  ) {
                    event.currentTarget.pause();
                    previewEndRef.current = null;
                  }
                }}
                onSeeked={(event) =>
                  setCurrentTime(event.currentTarget.currentTime)
                }
                className="max-h-[62dvh] w-full bg-black object-contain"
                aria-label={item.original_filename ?? "Video preview"}
              >
                <source src={item.preview_url} type="video/mp4" />
              </video>

              <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-3">
                {(canEditClip || item.allow_member_clips) && (
                  <button
                    type="button"
                    onClick={() => setShowClipTool((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-cyan-600"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    {showClipTool ? "Hide clip editor" : "Cut video / Save clip"}
                  </button>
                )}
                {canRequest && (
                  <button
                    type="button"
                    onClick={() => onRequest(true)}
                    disabled={working}
                    className="text-xs font-semibold text-cyan-300 underline underline-offset-4 disabled:opacity-50"
                  >
                    Playback slow? Rebuild a lighter mobile preview
                  </button>
                )}
              </div>

              {showClipTool && (canEditClip || item.allow_member_clips) && (
                <div className="mx-4 mt-3">
                  <MemberClipTool
                    videoId={item.id}
                    duration={duration}
                    canSaveToVault={canEditClip}
                    isCuratorOrAdmin={canEditClip}
                    currentTime={currentTime}
                    onSeek={handleSeek}
                    onPreviewRange={handlePreviewRange}
                    onSavedToVault={onSavedToVault}
                    availableTags={availableTags}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-6 py-8 text-center">
              {working ||
              ["pending", "processing"].includes(item.preview_status) ? (
                <>
                  <Loader2 className="h-9 w-9 animate-spin text-cyan-400" />
                  <p className="font-semibold text-white">
                    Preparing preview in the background on our servers
                  </p>
                  <p className="max-w-md text-xs leading-relaxed text-slate-300">
                    You don&apos;t have to stay here — close this video, move on
                    to other clips, or even leave this page. Processing keeps
                    running automatically and this video will be ready when you
                    come back.
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    {hasNext && onNext && (
                      <button
                        type="button"
                        onClick={onNext}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500"
                      >
                        Keep preparing &amp; next item
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                    >
                      Close &amp; keep preparing
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <FileVideo className="h-9 w-9" />
                  <p>
                    {error
                      ? "This preview could not play on this device."
                      : "No playable preview is ready yet."}
                  </p>
                  {canRequest ? (
                    <button
                      type="button"
                      onClick={() => onRequest(error)}
                      disabled={working}
                      className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold hover:bg-cyan-500"
                    >
                      {error ? "Rebuild mobile preview" : "Prepare preview"}
                    </button>
                  ) : (
                    <p className="text-sm text-slate-300">
                      Ask a curator to prepare or repair this preview.
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Inline Curator Triage Bar */}
          {canCurate && onQuickReview && (
            <div className="mx-4 mt-4 space-y-3 rounded-xl border border-white/10 bg-white/5 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  Quick triage:
                </span>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={() =>
                    void runQuickReview(
                      { review_status: "shortlisted" },
                      "Item shortlisted",
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.review_status === "shortlisted"
                      ? "bg-amber-500 text-slate-950"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Star className="h-3.5 w-3.5" />
                  Shortlist
                </button>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={() =>
                    void runQuickReview(
                      { review_status: "approved" },
                      "Item approved",
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.review_status === "approved"
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={() =>
                    void runQuickReview(
                      { consent_status: "cleared" },
                      "Consent cleared",
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.consent_status === "cleared"
                      ? "bg-emerald-600 text-white"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Consent clear
                </button>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={() =>
                    void runQuickReview(
                      { consent_status: "restricted" },
                      "Item restricted",
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.consent_status === "restricted"
                      ? "bg-rose-600 text-white"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  Restrict
                </button>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={() =>
                    void runQuickReview({ rating: 5 }, "Rated 5 stars")
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.rating === 5
                      ? "bg-amber-400 text-slate-950"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  5★
                </button>
                <button
                  type="button"
                  disabled={triaging}
                  onClick={() =>
                    void runQuickReview(
                      { review_status: "rejected" },
                      "Item rejected",
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.review_status === "rejected"
                      ? "bg-red-600 text-white"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setShowQuickTags((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <Tags className="h-3.5 w-3.5" />
                  Tags ({item.labels?.length ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotes((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {item.review_notes ? "Edit note" : "Add note"}
                </button>
              </div>

              {showQuickTags && (
                <div className="border-t border-white/10 pt-2.5">
                  <CuratorTagInput
                    selected={item.labels ?? []}
                    suggestions={availableTags}
                    disabled={triaging}
                    theme="dark"
                    inputLabel="Add or search item tag"
                    placeholder="Type a custom tag or pick an existing tag…"
                    onAdd={handleAddTag}
                    onRemove={handleRemoveTag}
                  />
                </div>
              )}

              {showNotes && (
                <div className="space-y-2 border-t border-white/10 pt-2.5">
                  <label className="block text-xs font-medium text-slate-300">
                    Curator / social handoff note
                    <textarea
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      rows={2}
                      placeholder="e.g. Great 0:12–0:24 finish for Instagram Reel; ask Coach Sam for caption"
                      className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNotes(false)}
                      className="rounded-lg border border-white/15 px-3 py-1 text-xs text-slate-300 hover:bg-white/10"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      disabled={triaging}
                      onClick={async () => {
                        await runQuickReview(
                          { review_notes: notesDraft.trim() || null },
                          "Curator note saved",
                        );
                        setShowNotes(false);
                      }}
                      className="rounded-lg bg-cyan-600 px-3 py-1 text-xs font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
                    >
                      Save note
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="border-t border-white/10 px-4 py-3 text-xs text-slate-400">
          {isImage
            ? "Preview copy. The full-resolution original remains unchanged in private storage."
            : "This is a smaller review copy. The full-quality original remains unchanged."}
        </p>
      </div>
    </div>
  );
}
