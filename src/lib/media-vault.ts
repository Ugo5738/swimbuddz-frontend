import { apiDelete, apiGet, apiPatch, apiPost } from "./api";

export type VaultRole = "viewer" | "contributor" | "curator" | "admin";

export type MediaVault = {
  id: string;
  session_id: string | null;
  event_id: string | null;
  owner_member_id?: string | null;
  title: string;
  description: string | null;
  capture_date: string;
  starts_at: string | null;
  ends_at: string | null;
  timezone: string;
  location_name: string | null;
  status: "scheduled" | "open" | "review" | "published" | "archived";
  upload_opens_at: string;
  upload_closes_at: string;
  max_file_bytes: number;
  max_total_bytes: number;
  used_bytes: number;
  auto_transcode: false;
  retention_days: number;
  consent_notice: string | null;
  opt_out_count: number;
  shot_checklist: string[];
  settings_json: Record<string, unknown>;
  default_session_visibility: "private" | "selected_members" | "session_participants" | "community";
  attendee_can_view: boolean;
  attendee_can_contribute: boolean;
  default_allow_member_clips: boolean;
  default_allow_member_downloads: boolean;
  published_album_id: string | null;
  created_at: string;
  updated_at: string;
  effective_role: VaultRole | null;
  is_assigned?: boolean;
  item_count: number;
  pending_review_count: number;
  video_count?: number;
  photo_count?: number;
  shortlisted_count?: number;
  approved_count?: number;
  social_ready_count?: number;
  session_type?: string | null;
  programme_label?: string | null;
  location_area?: string | null;
  cohort_id?: string | null;
};

export type VaultAssignmentSummary = {
  has_assignments: boolean;
  assigned_vault_count: number;
  non_empty_vault_count: number;
  pending_review_count: number;
  is_standing_curator: boolean;
  highest_role: VaultRole | null;
};

export type StandingGrant = {
  id: string;
  member_id: string;
  member_name?: string | null;
  member_email?: string | null;
  role: "viewer" | "contributor" | "curator";
  starts_at: string;
  expires_at: string | null;
  can_download_originals: boolean;
  notes: string | null;
  revoked_at: string | null;
  created_at: string;
};

export type CuratorMemberOption = {
  id: string;
  first_name: string;
  last_name: string;
  email?: string | null;
};

export type GuestVault = {
  vault_id: string;
  title: string;
  capture_date: string;
  location_name: string | null;
  upload_closes_at: string;
  max_file_bytes: number;
  remaining_bytes: number;
  consent_notice: string | null;
  shot_checklist: string[];
  link_label: string;
};

export type VaultMedia = {
  id: string;
  vault_id: string;
  source_media_id?: string | null;
  source_session_id?: string | null;
  upload_batch_id: string | null;
  media_type: "IMAGE" | "VIDEO";
  original_filename: string | null;
  content_type: string | null;
  size_bytes: number | null;
  duration_seconds?: number | null;
  captured_at: string | null;
  processing_status: string;
  review_status: "unreviewed" | "shortlisted" | "approved" | "rejected" | "published";
  consent_status: "unreviewed" | "cleared" | "restricted" | "takedown";
  rating: number | null;
  review_notes: string | null;
  rejection_reason: string | null;
  duplicate_of_id: string | null;
  published_media_id: string | null;
  published_at: string | null;
  uploaded_by: string;
  created_at: string;
  preview_url: string | null;
  thumbnail_url: string | null;
  preview_status: "pending" | "processing" | "thumbnail_ready" | "ready" | "failed" | "unavailable";
  labels: string[];
  featured_member_ids?: string[];
  session_visibility?: "private" | "selected_members" | "session_participants" | "community";
  allow_member_clips?: boolean;
  allow_member_downloads?: boolean;
};

export type VaultList = { items: MediaVault[]; total: number };
export type VaultMediaList = {
  items: VaultMedia[];
  total: number;
  page: number;
  page_size: number;
};

export type UploadBatch = {
  id: string;
  vault_id: string;
  status: string;
  expected_files: number;
  expected_bytes: number;
  completed_files: number;
  completed_bytes: number;
};

export type MultipartUpload = {
  media_item_id: string;
  object_key: string;
  upload_id: string;
  part_size: number;
  part_count: number;
  expires_in_seconds: number;
  duplicate_of_id: string | null;
};

export type ExportJob = {
  id: string;
  vault_id: string;
  preset: string;
  status: "pending" | "processing" | "ready" | "failed" | "expired";
  media_item_ids: string[];
  size_bytes: number;
  error_message: string | null;
  expires_at: string;
  created_at: string;
};

export type BandwidthSummary = {
  months: {
    month: string;
    upload_bytes: number;
    download_authorized_bytes: number;
    download_completed_bytes: number;
    download_reconciled_bytes: number;
    download_pending_estimate_bytes: number;
    download_effective_bytes: number;
  }[];
  current_month_download_bytes: number;
  global_free_allowance_bytes: number;
  allowance_remaining_bytes: number;
  reconciliation_enabled: boolean;
  reconciliation_last_processed_at: string | null;
  measurement_note: string;
};

/**
 * S3-measured derivative/preview traffic has no original-download grant.
 * The current stable API includes it in effective bytes; recover its
 * disjoint share without changing the existing response contract.
 */
export function unattributedPreviewBytes(
  month: BandwidthSummary["months"][number]
): number {
  return Math.max(
    0,
    month.download_effective_bytes -
      month.download_reconciled_bytes -
      month.download_pending_estimate_bytes
  );
}

export const MEDIA_VAULT_CONTRIBUTOR_REOPEN_DAYS = 7;

export const DEFAULT_MEDIA_VAULT_CHECKLIST = [
  "Establishing shot and preparation or arrival",
  "Featured member states their goal before the swim, with permission",
  "Warm-up wide shot and two drill close-ups",
  "Side-angle footage showing complete movement",
  "Coaching sequence: instruction, attempt, correction, improved attempt",
  "Two members completing meaningful parts of the main set",
  "One uninterrupted complete-length swim",
  "Cool-down or coach, peer, or pod review",
  "Featured member reflects on progress against their goal after the swim",
  "Progress, reaction, or encouragement moment",
  "Group or pod photo and a candid community moment",
  "At least two useful horizontal clips for the website or YouTube",
];

export const MEDIA_COVERAGE_STORY = [
  "Set a goal",
  "Prepare",
  "Practise",
  "Coach",
  "Reflect",
  "Progress",
  "Belong",
];

export const MEDIA_RECORDING_STANDARDS = [
  "Clean the lens and confirm battery and free storage.",
  "Use vertical 9:16 for most clips; capture at least two horizontal clips.",
  "Use 1080p routinely and reserve higher resolution for deliberate hero footage.",
  "Keep ordinary clips steady and about 8-15 seconds long.",
  "Start two seconds before the action and continue two seconds afterwards.",
  "Keep complete movement in frame; avoid unnecessary zooming and panning.",
];

export function accessWindowForRole(
  vault: Pick<MediaVault, "upload_opens_at" | "upload_closes_at">,
  role: "viewer" | "contributor" | "curator",
  now = new Date()
) {
  const opensAt = new Date(vault.upload_opens_at);
  const closesAt = new Date(vault.upload_closes_at);
  const contributorMinimum = new Date(
    now.getTime() + MEDIA_VAULT_CONTRIBUTOR_REOPEN_DAYS * 24 * 60 * 60 * 1000
  );
  return {
    startsAt: new Date(Math.min(opensAt.getTime(), now.getTime())).toISOString(),
    expiresAt:
      role === "curator" || role === "viewer"
        ? new Date(closesAt.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : new Date(Math.max(closesAt.getTime(), contributorMinimum.getTime())).toISOString(),
  };
}

export const formatDuration = (seconds: number | null | undefined): string => {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) return "Duration pending";
  const total = Math.max(1, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
};

export const formatBytes = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index > 2 ? 2 : 1)} ${units[index]}`;
};

export function vaultProgrammeBadgeClass(programme?: string | null): string {
  switch ((programme || "").toLowerCase()) {
    case "academy":
      return "bg-indigo-100 text-indigo-800 border-indigo-200";
    case "club":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "community":
      return "bg-cyan-100 text-cyan-800 border-cyan-200";
    case "event":
      return "bg-purple-100 text-purple-800 border-purple-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function formatVaultCaptureDate(
  captureDate?: string | null,
  startsAt?: string | null,
  timeZone?: string | null
): string {
  if (!captureDate && !startsAt) return "";
  try {
    if (startsAt) {
      const start = new Date(startsAt);
      if (!Number.isNaN(start.getTime())) {
        const tz = timeZone || undefined;
        const datePart = new Intl.DateTimeFormat("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: tz,
        }).format(start);
        const timePart = new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
          timeZone: tz,
        }).format(start);
        return `${datePart} · ${timePart}`;
      }
    }
    if (captureDate) {
      const parsed = new Date(`${captureDate}T12:00:00Z`);
      if (!Number.isNaN(parsed.getTime())) {
        return new Intl.DateTimeFormat("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }).format(parsed);
      }
      return captureDate;
    }
  } catch {
    return captureDate || "";
  }
  return captureDate || "";
}

export function formatVaultFileBreakdown(
  vault: Pick<MediaVault, "item_count" | "video_count" | "photo_count" | "used_bytes">
): string {
  const total = vault.item_count ?? 0;
  if (total === 0) return "Empty vault";
  const videos = vault.video_count ?? 0;
  const photos = vault.photo_count ?? 0;
  const parts: string[] = [];
  if (videos > 0) parts.push(`${videos} video${videos === 1 ? "" : "s"}`);
  if (photos > 0) parts.push(`${photos} photo${photos === 1 ? "" : "s"}`);
  if (parts.length === 0) {
    parts.push(`${total} file${total === 1 ? "" : "s"}`);
  }
  if (vault.used_bytes > 0) {
    parts.push(formatBytes(vault.used_bytes));
  }
  return parts.join(" · ");
}

export const CURATOR_PRESET_TAGS = [
  "Reel",
  "Social Ready",
  "Before & After",
  "Clip",
  "Freestyle",
  "Backstroke",
  "Breaststroke",
  "Butterfly",
  "Drills",
  "Coaching",
  "Water confidence",
  "Progress",
  "Member stories",
  "Academy",
  "Club",
  "Community",
  "Event",
];

export const mediaVaultApi = {
  list: () => apiGet<VaultList>("/api/v1/media/vaults", { auth: true }),
  myAssignmentSummary: () =>
    apiGet<VaultAssignmentSummary>("/api/v1/media/vaults/my-assignments/summary", {
      auth: true,
    }),
  listStandingGrants: (includeRevoked = false) =>
    apiGet<StandingGrant[]>(
      `/api/v1/media/vaults/standing-grants${includeRevoked ? "?include_revoked=true" : ""}`,
      { auth: true }
    ),
  createStandingGrant: (body: {
    member_id: string;
    role: "viewer" | "contributor" | "curator";
    starts_at?: string | null;
    expires_at?: string | null;
    can_download_originals?: boolean;
    notes?: string | null;
  }) => apiPost<StandingGrant>("/api/v1/media/vaults/standing-grants", body, { auth: true }),
  revokeStandingGrant: (grantId: string) =>
    apiDelete<void>(`/api/v1/media/vaults/standing-grants/${grantId}`, { auth: true }),
  searchVaultMembers: (vaultId: string, query: string, limit = 15) =>
    apiGet<CuratorMemberOption[]>(
      `/api/v1/media/vaults/${vaultId}/member-search?q=${encodeURIComponent(query)}&limit=${limit}`,
      { auth: true }
    ),
  library: (query: URLSearchParams) =>
    apiGet<VaultMediaList>(`/api/v1/media/vaults/library?${query.toString()}`, { auth: true }),
  tags: () => apiGet<string[]>("/api/v1/media/vaults/tags", { auth: true }),
  get: (vaultId: string) => apiGet<MediaVault>(`/api/v1/media/vaults/${vaultId}`, { auth: true }),
  create: (body: Record<string, unknown>) =>
    apiPost<MediaVault>("/api/v1/media/vaults", body, { auth: true }),
  update: (vaultId: string, body: Record<string, unknown>) =>
    apiPatch<MediaVault>(`/api/v1/media/vaults/${vaultId}`, body, {
      auth: true,
    }),
  deleteVault: (vaultId: string) =>
    apiDelete<void>(`/api/v1/media/vaults/${vaultId}`, { auth: true }),
  getGuest: (token: string) =>
    apiGet<GuestVault>(`/api/v1/media/vaults/guest/${token}`, {
      auth: false,
    }),
  createBatch: (
    scope: { vaultId: string } | { guestToken: string },
    body: Record<string, unknown>
  ) => {
    const path =
      "guestToken" in scope
        ? `/api/v1/media/vaults/guest/${scope.guestToken}/batches`
        : `/api/v1/media/vaults/${scope.vaultId}/batches`;
    return apiPost<UploadBatch>(path, body, {
      auth: !("guestToken" in scope),
    });
  },
  listItems: (vaultId: string, query = "") =>
    apiGet<VaultMediaList>(`/api/v1/media/vaults/${vaultId}/items${query}`, { auth: true }),
  review: (vaultId: string, mediaItemIds: string[], body: Record<string, unknown>) =>
    apiPatch<VaultMedia[]>(
      `/api/v1/media/vaults/${vaultId}/items`,
      { media_item_ids: mediaItemIds, ...body },
      { auth: true }
    ),
  deleteItems: (vaultId: string, mediaItemIds: string[], deleteFromStorage: boolean) =>
    apiPost<{
      removed_count: number;
      storage_deleted_count: number;
      bytes_deleted: number;
    }>(
      `/api/v1/media/vaults/${vaultId}/items/delete`,
      {
        media_item_ids: mediaItemIds,
        delete_from_storage: deleteFromStorage,
      },
      { auth: true }
    ),
  requestPreview: (vaultId: string, itemId: string, force = false) =>
    apiPost<{ status: string }>(
      `/api/v1/media/vaults/${vaultId}/items/${itemId}/preview/generate${force ? "?force=true" : ""}`,
      {},
      { auth: true }
    ),
  publish: (vaultId: string, mediaItemIds: string[], makePublic = false) =>
    apiPost<VaultMedia[]>(
      `/api/v1/media/vaults/${vaultId}/publish`,
      {
        media_item_ids: mediaItemIds,
        make_album_public: makePublic,
      },
      { auth: true }
    ),
  authorizeMemberDownload: (itemId: string) =>
    apiPost<{ url: string; filename: string; expires_in_seconds: number }>(
      `/api/v1/media/vaults/my-videos/${itemId}/download`, {}, { auth: true }
    ),
  authorizeDownload: (vaultId: string, itemId: string) =>
    apiPost<{
      transfer_id: string;
      url: string;
      expires_in_seconds: number;
      bytes_authorized: number;
      filename: string;
    }>(`/api/v1/media/vaults/${vaultId}/items/${itemId}/download`, {}, { auth: true }),
  createExport: (
    vaultId: string,
    mediaItemIds: string[],
    preset: "original" | "social-square" | "social-portrait" = "original"
  ) =>
    apiPost<ExportJob>(
      `/api/v1/media/vaults/${vaultId}/exports`,
      { media_item_ids: mediaItemIds, preset },
      { auth: true }
    ),
  listExports: (vaultId: string) =>
    apiGet<ExportJob[]>(`/api/v1/media/vaults/${vaultId}/exports`, {
      auth: true,
    }),
  downloadExport: (vaultId: string, exportId: string) =>
    apiPost<{
      transfer_id: string;
      url: string;
      bytes_authorized: number;
      filename: string;
    }>(`/api/v1/media/vaults/${vaultId}/exports/${exportId}/download`, {}, { auth: true }),
  bandwidth: () =>
    apiGet<BandwidthSummary>("/api/v1/media/vaults/admin/bandwidth", {
      auth: true,
    }),
  syncVolunteers: (vaultId: string) =>
    apiPost(`/api/v1/media/vaults/${vaultId}/grants/sync-volunteers`, {}, { auth: true }),
  revokeGrant: (vaultId: string, grantId: string) =>
    apiDelete<void>(`/api/v1/media/vaults/${vaultId}/grants/${grantId}`, { auth: true }),
};
