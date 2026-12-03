"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Download,
  Eye,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  MessageSquare,
  RefreshCcw,
  Scissors,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Tags,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { apiPatch } from "@/lib/api";
import {
  CURATOR_PRESET_TAGS,
  formatBytes,
  formatDuration,
  mediaVaultApi,
  type VaultMedia,
  type VaultRole,
} from "@/lib/media-vault";
import { MediaAssignmentDialog } from "./MediaAssignmentDialog";
import { MemberVideoShareDialog } from "./MemberVideoShareDialog";
import {
  VaultActionButton as Action,
  VaultDeleteDialog,
  VaultLabelEditor,
  VaultMediaLabels,
  VaultNotesEditor,
  VaultStatus as Status,
  type LabelEditMode,
} from "./VaultMediaDialogs";
import { VaultVideoDialog, VaultVideoThumbnail } from "./VaultVideoDialog";

type Props = { vaultId: string; admin?: boolean; role?: VaultRole | null };

export function VaultReviewGrid({ vaultId, admin = false, role }: Props) {
  const effectiveRole: VaultRole = admin ? "admin" : (role ?? "curator");
  const canCurate = effectiveRole === "admin" || effectiveRole === "curator";

  const [items, setItems] = useState<VaultMedia[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 40;
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Filters & sort
  const [reviewFilter, setReviewFilter] = useState("all");
  const [consentFilter, setConsentFilter] = useState("all");
  const [mediaFilter, setMediaFilter] = useState("all");
  const [labelFilter, setLabelFilter] = useState("all");
  const [readyForSocialOnly, setReadyForSocialOnly] = useState(false);
  const [sortBy, setSortBy] = useState("newest");
  const [processingFilter, setProcessingFilter] = useState("ready");
  const [search, setSearch] = useState("");

  // Action states
  const [acting, setActing] = useState(false);
  const [editingLabels, setEditingLabels] = useState(false);
  const [labelMode, setLabelMode] = useState<LabelEditMode>("add");
  const [labelInput, setLabelInput] = useState("");
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesInput, setNotesInput] = useState("");
  const [sharing, setSharing] = useState(false);
  const [associating, setAssociating] = useState(false);
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  const [visibility, setVisibility] = useState<
    "private" | "selected_members" | "session_participants"
  >("selected_members");
  const [canClip, setCanClip] = useState(false);
  const [canDownload, setCanDownload] = useState(false);
  const [deleteMode, setDeleteMode] = useState<"vault" | "storage" | null>(
    null,
  );
  const [viewingItemId, setViewingItemId] = useState<string | null>(null);
  const [playerWorking, setPlayerWorking] = useState(false);
  const [playerError, setPlayerError] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve(mediaVaultApi.tags?.())
      .then((rows) => {
        if (active && Array.isArray(rows)) setAvailableTags(rows);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const loadItems = useCallback(
    async (background = false) => {
      if (!background) setLoading(true);
      try {
        const query = new URLSearchParams({
          page_size: String(pageSize),
          page: String(page),
        });
        if (reviewFilter !== "all") query.set("review_status", reviewFilter);
        if (consentFilter !== "all") query.set("consent_status", consentFilter);
        if (mediaFilter !== "all") query.set("media_type", mediaFilter);
        if (labelFilter !== "all") query.set("label", labelFilter);
        if (readyForSocialOnly) query.set("ready_for_social", "true");
        if (sortBy !== "newest") query.set("sort", sortBy);
        if (processingFilter !== "ready")
          query.set("processing_status", processingFilter);
        if (search.trim()) query.set("search", search.trim());
        const result = await mediaVaultApi.listItems(
          vaultId,
          `?${query.toString()}`,
        );
        if (page > Math.max(1, Math.ceil(result.total / pageSize))) {
          setPage(Math.max(1, Math.ceil(result.total / pageSize)));
          return;
        }
        setItems(result.items);
        setTotal(result.total);
        setError(null);
        setSelected((current) => {
          const available = new Set(result.items.map((item) => item.id));
          return new Set([...current].filter((id) => available.has(id)));
        });
      } catch (loadError) {
        setError(
          loadError instanceof Error ? loadError.message : "Could not load media",
        );
      } finally {
        if (!background) setLoading(false);
      }
    },
    [
      vaultId,
      reviewFilter,
      consentFilter,
      mediaFilter,
      labelFilter,
      readyForSocialOnly,
      sortBy,
      processingFilter,
      search,
      page,
    ],
  );

  useEffect(() => {
    const timeout = setTimeout(() => void loadItems(), search ? 350 : 0);
    return () => clearTimeout(timeout);
  }, [loadItems, search]);

  useEffect(() => {
    const previewsAreBuilding = items.some(
      (item) =>
        item.preview_status === "pending" ||
        item.preview_status === "processing",
    );
    if (!previewsAreBuilding) return;
    const interval = window.setInterval(() => void loadItems(true), 4000);
    return () => window.clearInterval(interval);
  }, [items, loadItems]);

  const chosen = useMemo(
    () => items.filter((item) => selected.has(item.id)),
    [items, selected],
  );
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const viewingIndex = useMemo(
    () => items.findIndex((item) => item.id === viewingItemId),
    [items, viewingItemId],
  );
  const viewingItem = viewingIndex >= 0 ? items[viewingIndex] : undefined;
  const selectionReady =
    chosen.length > 0 &&
    chosen.every((item) => item.processing_status === "ready");

  const allTagOptions = useMemo(() => {
    const set = new Set<string>([...CURATOR_PRESET_TAGS, ...availableTags]);
    for (const item of items) {
      for (const lbl of item.labels ?? []) set.add(lbl);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [availableTags, items]);

  const runBulk = async (
    body: Record<string, unknown>,
    successMessage: string,
    targetIds?: string[],
  ) => {
    const ids = targetIds ?? [...selected];
    if (!ids.length) return;
    setActing(true);
    try {
      await mediaVaultApi.review(vaultId, ids, body);
      toast.success(successMessage);
      await loadItems(Boolean(targetIds));
    } catch (actionError) {
      toast.error(
        actionError instanceof Error ? actionError.message : "Action failed",
      );
    } finally {
      setActing(false);
    }
  };

  const generatePreviews = async () => {
    if (!selected.size) return;
    setActing(true);
    try {
      await Promise.all(
        [...selected].map((itemId) =>
          mediaVaultApi.requestPreview(vaultId, itemId),
        ),
      );
      toast.success("Review previews queued. Originals remain untouched.");
      await loadItems(true);
    } catch (previewError) {
      toast.error(
        previewError instanceof Error
          ? previewError.message
          : "Could not generate previews",
      );
    } finally {
      setActing(false);
    }
  };

  const unreadyVideosOnPage = useMemo(
    () =>
      items.filter(
        (item) =>
          item.media_type === "VIDEO" &&
          item.processing_status === "ready" &&
          !item.preview_url &&
          item.preview_status !== "pending" &&
          item.preview_status !== "processing",
      ),
    [items],
  );

  const prepareAllPreviewsOnPage = async () => {
    if (!unreadyVideosOnPage.length) return;
    setActing(true);
    try {
      const targetIds = unreadyVideosOnPage.map((v) => v.id);
      setItems((prev) =>
        prev.map((item) =>
          targetIds.includes(item.id)
            ? { ...item, preview_status: "pending" }
            : item,
        ),
      );
      await Promise.all(
        targetIds.map((id) => mediaVaultApi.requestPreview(vaultId, id)),
      );
      toast.success(
        `Queued ${targetIds.length} video preview${targetIds.length === 1 ? "" : "s"} in the background — you can leave this page and come back once ready.`,
      );
      await loadItems(true);
    } catch (previewError) {
      toast.error(
        previewError instanceof Error
          ? previewError.message
          : "Could not queue previews",
      );
    } finally {
      setActing(false);
    }
  };

  const requestVideoPreview = async (itemId: string, force = false) => {
    setPlayerWorking(true);
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, preview_status: "pending" } : item,
      ),
    );
    try {
      await mediaVaultApi.requestPreview(vaultId, itemId, force);
      setPlayerError(false);
      toast.info(
        "Preview queued in the background — it keeps preparing even if you close this video or leave the page.",
      );
      await loadItems(true);
    } catch (previewError) {
      toast.error(
        previewError instanceof Error
          ? previewError.message
          : "Could not prepare video",
      );
    } finally {
      setPlayerWorking(false);
    }
  };

  const openMediaItem = (item: VaultMedia) => {
    setViewingItemId(item.id);
    setPlayerError(false);
    if (item.media_type === "VIDEO" && !item.preview_url) {
      void requestVideoPreview(item.id);
    }
  };

  const downloadSelection = async () => {
    if (!chosen.length) return;
    setActing(true);
    try {
      if (chosen.length === 1) {
        const authorization = await mediaVaultApi.authorizeDownload(
          vaultId,
          chosen[0].id,
        );
        const anchor = document.createElement("a");
        anchor.href = authorization.url;
        anchor.download = authorization.filename;
        anchor.rel = "noopener";
        anchor.click();
        toast.success("Full-quality download authorized and recorded");
      } else {
        await mediaVaultApi.createExport(
          vaultId,
          chosen.map((item) => item.id),
        );
        toast.success(
          "Full-quality ZIP export queued — open the Exports tab to download when ready",
        );
      }
    } catch (downloadError) {
      toast.error(
        downloadError instanceof Error ? downloadError.message : "Download failed",
      );
    } finally {
      setActing(false);
    }
  };

  const publishSelection = async () => {
    if (!selected.size) return;
    setActing(true);
    try {
      await mediaVaultApi.publish(vaultId, [...selected]);
      toast.success("Approved originals copied to the gallery album");
      await loadItems();
    } catch (publishError) {
      toast.error(
        publishError instanceof Error
          ? publishError.message
          : "Could not publish",
      );
    } finally {
      setActing(false);
    }
  };

  const buildSocialExport = async () => {
    if (!chosen.length) return;
    setActing(true);
    try {
      await mediaVaultApi.createExport(
        vaultId,
        chosen.map((item) => item.id),
        "social-portrait",
      );
      toast.success(
        "4:5 social derivatives queued — open the Exports tab to download when ready",
      );
    } catch (socialError) {
      toast.error(
        socialError instanceof Error
          ? socialError.message
          : "Could not build social export",
      );
    } finally {
      setActing(false);
    }
  };

  const openLabelEditor = () => {
    setEditingNotes(false);
    if (chosen.length === 1) {
      setLabelMode("replace");
      setLabelInput((chosen[0].labels ?? []).join(", "));
    } else {
      setLabelMode("add");
      setLabelInput("");
    }
    setEditingLabels(true);
  };

  const saveLabels = async () => {
    const labels = labelInput
      .split(",")
      .map((label) => label.trim())
      .filter(Boolean);
    if (labelMode === "add") {
      if (!labels.length) {
        setEditingLabels(false);
        return;
      }
      await runBulk({ add_labels: labels }, "Tags added to selected files");
    } else if (labelMode === "remove") {
      if (!labels.length) {
        setEditingLabels(false);
        return;
      }
      await runBulk(
        { remove_labels: labels },
        "Tags removed from selected files",
      );
    } else {
      await runBulk(
        { labels },
        labels.length ? "Media tags updated" : "Media tags cleared",
      );
    }
    setEditingLabels(false);
  };

  const openNotesEditor = () => {
    setEditingLabels(false);
    setNotesInput(chosen.length === 1 ? (chosen[0].review_notes ?? "") : "");
    setEditingNotes(true);
  };

  const saveNotes = async () => {
    await runBulk(
      { review_notes: notesInput.trim() || null },
      notesInput.trim() ? "Curator notes saved" : "Curator notes cleared",
    );
    setEditingNotes(false);
  };

  const openVisibilityDialog = () => {
    const first = chosen[0];
    if (
      first?.session_visibility === "private" ||
      first?.session_visibility === "selected_members" ||
      first?.session_visibility === "session_participants"
    ) {
      setVisibility(first.session_visibility);
    } else {
      setVisibility("selected_members");
    }
    setCanClip(Boolean(first?.allow_member_clips));
    setCanDownload(Boolean(first?.allow_member_downloads));
    setVisibilityOpen(true);
  };

  const deleteSelection = async () => {
    if (!deleteMode || !selected.size) return;
    const permanent = deleteMode === "storage";
    setActing(true);
    try {
      const result = await mediaVaultApi.deleteItems(
        vaultId,
        [...selected],
        permanent,
      );
      toast.success(
        permanent
          ? `${result.storage_deleted_count} file${result.storage_deleted_count === 1 ? "" : "s"} permanently deleted from the vault and AWS storage`
          : `${result.removed_count} file${result.removed_count === 1 ? "" : "s"} removed from the vault; stored originals were retained`,
      );
      setSelected(new Set());
      setDeleteMode(null);
      await loadItems();
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete media",
      );
    } finally {
      setActing(false);
    }
  };

  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {/* Filter & sort bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search filename, tag, or curator notes…"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
          />
          <button
            type="button"
            aria-pressed={readyForSocialOnly}
            onClick={() => {
              setReadyForSocialOnly((prev) => !prev);
              setPage(1);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              readyForSocialOnly
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Ready for social
          </button>
          <div className="flex items-center gap-2">
            {unreadyVideosOnPage.length > 0 && (
              <button
                type="button"
                disabled={acting}
                onClick={() => void prepareAllPreviewsOnPage()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-900 hover:bg-cyan-100 disabled:opacity-50"
              >
                <Eye className="h-3.5 w-3.5" />
                Prepare {unreadyVideosOnPage.length} preview
                {unreadyVideosOnPage.length === 1 ? "" : "s"}
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadItems()}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Refresh media"
            >
              <RefreshCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setSelected((current) =>
                  current.size === items.length
                    ? new Set()
                    : new Set(items.map((item) => item.id)),
                )
              }
              disabled={!items.length}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {selected.size === items.length && items.length
                ? "Clear"
                : "Select page"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by review status"
            value={reviewFilter}
            onChange={(event) => {
              setReviewFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">All review states</option>
            <option value="unreviewed">Unreviewed</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="published">Published</option>
          </select>

          <select
            aria-label="Filter by consent status"
            value={consentFilter}
            onChange={(event) => {
              setConsentFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">All consent states</option>
            <option value="unreviewed">Consent unreviewed</option>
            <option value="cleared">Consent cleared</option>
            <option value="restricted">Restricted</option>
            <option value="takedown">Takedown</option>
          </select>

          <select
            aria-label="Filter by media type"
            value={mediaFilter}
            onChange={(event) => {
              setMediaFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">Photos and videos</option>
            <option value="IMAGE">Photos</option>
            <option value="VIDEO">Videos</option>
          </select>

          <select
            aria-label="Filter by tag"
            value={labelFilter}
            onChange={(event) => {
              setLabelFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">All tags</option>
            {allTagOptions.map((tag) => (
              <option key={tag} value={tag}>
                Tag: {tag}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort media"
            value={sortBy}
            onChange={(event) => {
              setSortBy(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="rating_desc">Sort: Highest rated</option>
            <option value="duration_desc">Sort: Longest video</option>
            <option value="filename">Sort: Filename A–Z</option>
          </select>

          {admin && (
            <select
              aria-label="Filter by upload state"
              value={processingFilter}
              onChange={(event) => {
                setProcessingFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
            >
              <option value="ready">Ready uploads</option>
              <option value="all">All upload states</option>
              <option value="uploading">Incomplete uploads</option>
              <option value="failed">Failed uploads</option>
              <option value="aborted">Aborted uploads</option>
            </select>
          )}
        </div>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="sticky top-3 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900 p-3 text-white shadow-xl">
          <span className="mr-2 text-sm font-semibold">
            {selected.size} selected
          </span>
          <Action
            label="Preview"
            icon={Eye}
            onClick={generatePreviews}
            disabled={acting || !selectionReady}
          />
          <Action
            label="Labels"
            icon={Tags}
            onClick={openLabelEditor}
            disabled={acting}
          />
          <Action
            label="Notes"
            icon={MessageSquare}
            onClick={openNotesEditor}
            disabled={acting}
          />
          <Action
            label="Shortlist"
            icon={Star}
            onClick={() =>
              runBulk({ review_status: "shortlisted" }, "Items shortlisted")
            }
            disabled={acting || !selectionReady}
          />
          <Action
            label="Approve"
            icon={Check}
            onClick={() =>
              runBulk({ review_status: "approved" }, "Items approved")
            }
            disabled={acting || !selectionReady}
          />
          <Action
            label="Consent clear"
            icon={ShieldCheck}
            onClick={() =>
              runBulk({ consent_status: "cleared" }, "Consent status updated")
            }
            disabled={acting}
          />
          <Action
            label="Restrict"
            icon={ShieldCheck}
            onClick={() =>
              runBulk(
                { consent_status: "restricted" },
                "Items restricted from publication",
              )
            }
            disabled={acting}
          />
          <Action
            label="5★"
            icon={Star}
            onClick={() => runBulk({ rating: 5 }, "Rating updated")}
            disabled={acting}
          />
          <Action
            label="Reject"
            icon={X}
            onClick={() =>
              runBulk({ review_status: "rejected" }, "Items rejected")
            }
            disabled={acting}
          />
          <Action
            label={selected.size === 1 ? "Download" : "Build ZIP"}
            icon={selected.size === 1 ? Download : FileArchive}
            onClick={downloadSelection}
            disabled={acting || !selectionReady}
          />
          <Action
            label="Social 4:5"
            icon={ImageIcon}
            onClick={buildSocialExport}
            disabled={acting || !selectionReady}
          />
          <Action
            label="Publish"
            icon={Send}
            onClick={publishSelection}
            disabled={acting || !selectionReady}
          />
          {canCurate && (
            <Action
              label="Visibility"
              icon={ShieldCheck}
              onClick={openVisibilityDialog}
              disabled={acting || !selectionReady}
            />
          )}
          {canCurate && (
            <Action
              label="Associate swimmers / session"
              icon={Users}
              onClick={() => setAssociating(true)}
              disabled={acting || !selectionReady}
            />
          )}
          {canCurate && (
            <Action
              label="Share with member"
              icon={Share2}
              onClick={() => setSharing(true)}
              disabled={acting || !selectionReady}
            />
          )}
          {admin && (
            <Action
              label="Delete"
              icon={Trash2}
              onClick={() => setDeleteMode("vault")}
              disabled={acting}
            />
          )}
        </div>
      )}

      {editingLabels && (
        <VaultLabelEditor
          selectedCount={selected.size}
          value={labelInput}
          mode={labelMode}
          suggestedTags={allTagOptions}
          saving={acting}
          onChange={setLabelInput}
          onModeChange={setLabelMode}
          onCancel={() => setEditingLabels(false)}
          onSave={() => void saveLabels()}
        />
      )}

      {editingNotes && (
        <VaultNotesEditor
          selectedCount={selected.size}
          value={notesInput}
          saving={acting}
          onChange={setNotesInput}
          onCancel={() => setEditingNotes(false)}
          onSave={() => void saveNotes()}
        />
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => (
            <div
              key={index}
              className="aspect-square animate-pulse rounded-2xl bg-slate-200"
            />
          ))}
        </div>
      ) : !items.length ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <ImageIcon className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 font-semibold text-slate-900">
            No files match this view
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Uploads appear here after S3 verifies every multipart chunk.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {items.map((item) => (
            <div
              key={item.id}
              className={`group relative overflow-hidden rounded-2xl border-2 bg-white text-left shadow-sm transition ${
                selected.has(item.id)
                  ? "border-cyan-500 ring-2 ring-cyan-100"
                  : "border-transparent hover:border-slate-300"
              }`}
            >
              <div className="relative aspect-square bg-slate-100">
                {item.media_type === "VIDEO" ? (
                  <VaultVideoThumbnail
                    item={item}
                    onWatch={() => openMediaItem(item)}
                  />
                ) : item.preview_url || item.thumbnail_url ? (
                  <button
                    type="button"
                    onClick={() => openMediaItem(item)}
                    aria-label={`View ${item.original_filename ?? "photo"}`}
                    className="h-full w-full"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.preview_url || item.thumbnail_url || ""}
                      alt={item.original_filename ?? "Vault media"}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-slate-400">
                    {item.preview_status === "pending" ||
                    item.preview_status === "processing" ? (
                      <Loader2 className="h-9 w-9 animate-spin" />
                    ) : (
                      <ImageIcon className="h-9 w-9" />
                    )}
                    <span className="mt-2 px-3 text-center text-xs">
                      {item.preview_status === "failed"
                        ? "Preview unavailable · select Preview to retry"
                        : "Preparing preview…"}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  aria-label={
                    selected.has(item.id)
                      ? `Deselect ${item.original_filename}`
                      : `Select ${item.original_filename}`
                  }
                  className={`absolute left-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                    selected.has(item.id)
                      ? "border-cyan-500 bg-cyan-500 text-white"
                      : "border-white bg-slate-900/40"
                  }`}
                >
                  {selected.has(item.id) && <Check className="h-4 w-4" />}
                </button>

                <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
                  {item.duplicate_of_id && (
                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      DUPLICATE?
                    </span>
                  )}
                  {item.source_media_id && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      <Scissors className="h-2.5 w-2.5" />
                      CLIP
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {item.original_filename}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {formatBytes(item.size_bytes ?? 0)}
                  {item.media_type === "VIDEO" &&
                    ` · ${formatDuration(item.duration_seconds)}`}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {item.processing_status !== "ready" && (
                    <Status value={item.processing_status} />
                  )}
                  <Status value={item.review_status} />
                  <Status value={item.consent_status} />
                  {item.rating ? (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      {item.rating}★
                    </span>
                  ) : null}
                  {item.featured_member_ids &&
                    item.featured_member_ids.length > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800">
                        <Users className="h-2.5 w-2.5" />
                        {item.featured_member_ids.length}
                      </span>
                    )}
                  {item.session_visibility === "session_participants" && (
                    <span className="rounded bg-cyan-50 px-2 py-0.5 text-[10px] text-cyan-800">
                      Session attendees
                    </span>
                  )}
                  {item.allow_member_downloads && (
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] text-amber-800">
                      Full downloads allowed
                    </span>
                  )}
                  {item.allow_member_clips && (
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-[10px] text-teal-800">
                      Clips allowed
                    </span>
                  )}
                </div>
                {item.review_notes && (
                  <p
                    title={item.review_notes}
                    className="mt-1.5 truncate text-[11px] italic text-slate-500"
                  >
                    &ldquo;{item.review_notes}&rdquo;
                  </p>
                )}
                <VaultMediaLabels labels={item.labels ?? []} />
              </div>
            </div>
          ))}
        </div>
      )}

      {total > 0 && (
        <nav
          aria-label="Media pages"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
          <p className="text-sm text-slate-600">
            {total.toLocaleString()} files · page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </nav>
      )}

      {visibilityOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manage video visibility"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
        >
          <div className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">
              Who can view these {selected.size} files?
            </h2>
            <p className="text-sm text-slate-600">
              Session participants means verified attendees, not everyone who
              booked. Only approved, consent-cleared photos or videos may be
              shared.
            </p>
            <label className="block text-sm font-medium text-slate-800">
              Visibility
              <select
                className="mt-2 w-full rounded-lg border p-3"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as typeof visibility)
                }
              >
                <option value="private">Curators &amp; admins only — private</option>
                <option value="selected_members">
                  Individually shared members
                </option>
                <option value="session_participants">
                  Verified session participants
                </option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={
                  canClip && chosen.every((item) => item.media_type === "VIDEO")
                }
                onChange={(e) => setCanClip(e.target.checked)}
                disabled={
                  visibility === "private" ||
                  chosen.some((item) => item.media_type !== "VIDEO")
                }
              />
              Allow approved viewers to save 1–90 second clips
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-800">
              <input
                type="checkbox"
                checked={canDownload && visibility !== "private"}
                onChange={(e) => setCanDownload(e.target.checked)}
                disabled={visibility === "private"}
              />
              Allow approved viewers to download full files (up to 512 MiB)
            </label>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setVisibilityOpen(false)}
                className="rounded-lg border px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={acting}
                onClick={async () => {
                  setActing(true);
                  try {
                    await apiPatch(
                      `/api/v1/media/vaults/${vaultId}/items/visibility`,
                      {
                        media_item_ids: [...selected],
                        session_visibility: visibility,
                        allow_member_clips:
                          visibility !== "private" &&
                          canClip &&
                          chosen.every((item) => item.media_type === "VIDEO"),
                        allow_member_downloads:
                          visibility !== "private" && canDownload,
                      },
                      { auth: true },
                    );
                    toast.success("Visibility updated");
                    setVisibilityOpen(false);
                    await loadItems();
                  } catch (e) {
                    toast.error(
                      e instanceof Error
                        ? e.message
                        : "Unable to update visibility",
                    );
                  } finally {
                    setActing(false);
                  }
                }}
                className="rounded-lg bg-cyan-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
              >
                Save access policy
              </button>
            </div>
          </div>
        </div>
      )}

      {associating && (
        <MediaAssignmentDialog
          vaultId={vaultId}
          items={chosen}
          admin={admin}
          onClose={() => setAssociating(false)}
          onSaved={() => loadItems()}
        />
      )}

      {sharing && (
        <MemberVideoShareDialog
          vaultId={vaultId}
          videos={chosen}
          admin={admin}
          onClose={() => setSharing(false)}
        />
      )}

      {deleteMode && (
        <VaultDeleteDialog
          selectedCount={selected.size}
          mode={deleteMode}
          deleting={acting}
          onModeChange={setDeleteMode}
          onCancel={() => setDeleteMode(null)}
          onConfirm={() => void deleteSelection()}
        />
      )}

      {viewingItem && (
        <VaultVideoDialog
          canEditClip={canCurate}
          canCurate={canCurate}
          availableTags={allTagOptions}
          onCustomTagCreated={(tag) =>
            setAvailableTags((prev) =>
              prev.some((t) => t.toLowerCase() === tag.toLowerCase())
                ? prev
                : [...prev, tag],
            )
          }
          item={viewingItem}
          working={playerWorking}
          error={playerError}
          onError={() => setPlayerError(true)}
          onRequest={(force) => void requestVideoPreview(viewingItem.id, force)}
          onClose={() => setViewingItemId(null)}
          onQuickReview={(body, msg) => runBulk(body, msg, [viewingItem.id])}
          onSavedToVault={() => void loadItems(true)}
          hasPrev={viewingIndex > 0}
          hasNext={viewingIndex >= 0 && viewingIndex < items.length - 1}
          onPrev={() => {
            if (viewingIndex > 0) openMediaItem(items[viewingIndex - 1]);
          }}
          onNext={() => {
            if (viewingIndex >= 0 && viewingIndex < items.length - 1) {
              openMediaItem(items[viewingIndex + 1]);
            }
          }}
          positionLabel={
            items.length > 1
              ? `${viewingIndex + 1} / ${items.length}`
              : undefined
          }
        />
      )}
    </div>
  );
}
