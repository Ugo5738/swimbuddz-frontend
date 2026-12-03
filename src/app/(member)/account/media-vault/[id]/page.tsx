"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  FileArchive,
  Film,
  Images,
  LockKeyhole,
  MapPin,
  Sparkles,
  UploadCloud,
} from "lucide-react";

import { VaultExportsPanel } from "@/components/media-vault/VaultExportsPanel";
import { VaultLibrary } from "@/components/media-vault/VaultLibrary";
import { VaultReviewGrid } from "@/components/media-vault/VaultReviewGrid";
import { VaultUploader } from "@/components/media-vault/VaultUploader";
import { useApi } from "@/hooks/useApi";
import {
  formatVaultCaptureDate,
  formatVaultFileBreakdown,
  vaultProgrammeBadgeClass,
  type MediaVault,
} from "@/lib/media-vault";

export default function MemberMediaVaultDetailPage() {
  const params = useParams<{ id: string }>();
  const [mode, setMode] = useState<"review" | "upload" | "exports">("review");
  const { data, loading, error } = useApi<MediaVault>(
    params.id ? `/api/v1/media/vaults/${params.id}` : null,
  );

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-cyan-200 border-t-cyan-600" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <LockKeyhole className="mx-auto h-9 w-9 text-red-500" />
        <p className="mt-3 font-medium text-red-800">
          {error ?? "Vault not found"}
        </p>
      </div>
    );
  }

  const isCuratorOrAdmin =
    data.effective_role === "curator" || data.effective_role === "admin";
  const programme =
    data.programme_label ||
    (data.event_id ? "Event" : data.session_id ? "Session" : "Standalone");
  const locationText =
    data.location_area &&
    data.location_name &&
    !data.location_name.toLowerCase().includes(data.location_area.toLowerCase())
      ? `${data.location_area} · ${data.location_name}`
      : data.location_area || data.location_name || null;
  const formattedDate = formatVaultCaptureDate(
    data.capture_date,
    data.starts_at,
    data.timezone,
  );

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/account/media-vault?view=assignments"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-cyan-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to assigned vaults
      </Link>

      <div className="mb-6 mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${vaultProgrammeBadgeClass(programme)}`}
          >
            {programme}
          </span>
          <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-cyan-800">
            {data.effective_role}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-600">
            {data.status}
          </span>
          {data.pending_review_count > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              {data.pending_review_count} to review
            </span>
          )}
          {(data.social_ready_count ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
              <Sparkles className="h-3 w-3" />
              {data.social_ready_count} social ready
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-950 sm:text-3xl">
          {data.title}
        </h1>
        {data.description && (
          <p className="mt-1 text-sm text-slate-600">{data.description}</p>
        )}

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
          {formattedDate && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              {formattedDate}
            </span>
          )}
          {locationText && (
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {locationText}
            </span>
          )}
          <span className="flex items-center gap-1.5 font-medium text-slate-700">
            <Film className="h-4 w-4 text-slate-400" />
            {formatVaultFileBreakdown(data)}
          </span>
        </div>
      </div>

      {isCuratorOrAdmin ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950">
            Watch and shortlist footage, cut &amp; save clips directly to the
            vault, add tags &amp; curator notes, tag featured swimmers, and set
            member visibility. Use <strong>Upload / Add Edits</strong> anytime
            for externally edited videos, and download ZIP or 4:5 social packs
            from <strong>Exports</strong>.
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 w-fit">
            <ModeButton
              active={mode === "review"}
              label={
                data.pending_review_count > 0
                  ? `Review (${data.pending_review_count})`
                  : "Review"
              }
              icon={Images}
              onClick={() => setMode("review")}
            />
            <ModeButton
              active={mode === "upload"}
              label="Upload / Add Edits"
              icon={UploadCloud}
              onClick={() => setMode("upload")}
            />
            <ModeButton
              active={mode === "exports"}
              label="Exports"
              icon={FileArchive}
              onClick={() => setMode("exports")}
            />
          </div>
          {mode === "review" ? (
            <VaultReviewGrid
              vaultId={data.id}
              admin={data.effective_role === "admin"}
              role={data.effective_role}
            />
          ) : mode === "upload" ? (
            <VaultUploader
              vault={data}
              scope={{ kind: "member", vaultId: data.id }}
            />
          ) : (
            <VaultExportsPanel vaultId={data.id} />
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-sm text-cyan-950">
            You can browse approved, consent-cleared media from this Vault.
            Uploading is available when your permissions allow it; unreviewed
            footage from others stays private.
          </div>
          <VaultLibrary
            vaults={[data]}
            initialVaultId={data.id}
            emptyMessage={
              data.item_count > 0
                ? "No shared files are visible yet — other contributors' uploads remain private until a curator approves and clears consent."
                : "No media has been uploaded to this vault yet."
            }
          />
          {data.effective_role !== "viewer" && (
            <VaultUploader
              vault={data}
              scope={{ kind: "member", vaultId: data.id }}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ModeButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof Images;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
        active
          ? "bg-slate-900 text-white"
          : "text-slate-600 hover:bg-slate-50"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}
