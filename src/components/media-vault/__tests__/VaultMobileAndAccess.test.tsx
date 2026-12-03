import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiGet, apiPost } from "@/lib/api";
import { mediaVaultApi, type MediaVault, type VaultMedia } from "@/lib/media-vault";
import { VaultAccessPanel } from "../VaultAccessPanel";
import { StandingCuratorsPanel } from "../BulkVaultAccessPanel";
import { VaultExportsPanel } from "../VaultExportsPanel";
import { VaultReviewGrid } from "../VaultReviewGrid";
import { VaultSettingsPanel } from "../VaultSettingsPanel";
import { VolunteerMediaWorkspace } from "../VolunteerMediaWorkspace";

const navigation = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => navigation }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiGet: vi.fn(),
  apiPost: vi.fn(),
}));
vi.mock("@/lib/media-vault", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/media-vault")>();
  return {
    ...actual,
    mediaVaultApi: {
      ...actual.mediaVaultApi,
      listItems: vi.fn(),
      review: vi.fn(),
      tags: vi.fn().mockResolvedValue(["Freestyle", "Reel"]),
      requestPreview: vi.fn(),
      deleteVault: vi.fn(),
      listStandingGrants: vi.fn(),
      createStandingGrant: vi.fn(),
      revokeStandingGrant: vi.fn(),
      searchVaultMembers: vi.fn(),
      downloadExport: vi.fn(),
    },
  };
});

const vault: MediaVault = {
  id: "vault-one",
  session_id: null,
  event_id: null,
  title: "Saturday Club Swim",
  description: null,
  capture_date: "2026-09-19",
  starts_at: null,
  ends_at: null,
  timezone: "Africa/Lagos",
  location_name: null,
  upload_opens_at: "2026-09-19T08:00:00Z",
  upload_closes_at: "2026-09-22T12:00:00Z",
  shot_checklist: [],
  max_file_bytes: 1024 ** 3,
  max_total_bytes: 10 * 1024 ** 3,
  used_bytes: 0,
  auto_transcode: false,
  retention_days: 730,
  status: "review",
  consent_notice: null,
  opt_out_count: 0,
  settings_json: {},
  default_session_visibility: "selected_members",
  attendee_can_view: true,
  attendee_can_contribute: true,
  default_allow_member_clips: false,
  default_allow_member_downloads: false,
  published_album_id: null,
  created_at: "2026-09-19T08:00:00Z",
  updated_at: "2026-09-19T08:00:00Z",
  effective_role: "admin",
  item_count: 1,
  pending_review_count: 1,
};

const video: VaultMedia = {
  id: "video-one",
  vault_id: vault.id,
  upload_batch_id: null,
  original_filename: "Main set.mov",
  media_type: "VIDEO",
  content_type: "video/quicktime",
  size_bytes: 200 * 1024 ** 2,
  captured_at: null,
  processing_status: "ready",
  review_status: "unreviewed",
  consent_status: "unreviewed",
  rating: null,
  review_notes: null,
  rejection_reason: null,
  duplicate_of_id: null,
  published_media_id: null,
  published_at: null,
  uploaded_by: "member-one",
  created_at: "2026-09-19T09:00:00Z",
  thumbnail_url: "https://example.test/poster.jpg",
  preview_url: "https://example.test/preview.mp4",
  preview_status: "ready",
  labels: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Media vault mobile playback", () => {
  it("opens a full-screen player from the video card and can rebuild an incompatible proxy", async () => {
    vi.mocked(mediaVaultApi.listItems).mockResolvedValue({
      items: [video], total: 1, page: 1, page_size: 200,
    });
    vi.mocked(mediaVaultApi.requestPreview).mockResolvedValue({ status: "pending" });
    render(<VaultReviewGrid vaultId={vault.id} admin />);

    fireEvent.click(await screen.findByRole("button", { name: "Watch Main set.mov" }));
    const dialog = screen.getByRole("dialog", { name: "Watch Main set.mov" });
    const player = within(dialog).getByLabelText("Main set.mov");
    expect(player.tagName).toBe("VIDEO");
    expect(player).toHaveAttribute("playsinline");

    fireEvent.error(player);
    fireEvent.click(within(dialog).getByRole("button", { name: "Rebuild mobile preview" }));
    await waitFor(() =>
      expect(mediaVaultApi.requestPreview).toHaveBeenCalledWith(vault.id, video.id, true)
    );
  });

  it("requests a playable proxy when only a thumbnail exists", async () => {
    vi.mocked(mediaVaultApi.listItems).mockResolvedValue({
      items: [{ ...video, preview_url: null, preview_status: "thumbnail_ready" }],
      total: 1, page: 1, page_size: 200,
    });
    vi.mocked(mediaVaultApi.requestPreview).mockResolvedValue({ status: "pending" });
    render(<VaultReviewGrid vaultId={vault.id} admin />);
    fireEvent.click(await screen.findByRole("button", { name: "Watch Main set.mov" }));
    await waitFor(() =>
      expect(mediaVaultApi.requestPreview).toHaveBeenCalledWith(vault.id, video.id, false)
    );
  });
});

describe("Media vault management", () => {
  it("links a curator to Review and a contributor to the session upload workspace", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      items: [
        { ...vault, effective_role: "curator", session_id: "review-session" },
        {
          ...vault,
          id: "upload-vault",
          title: "Sunday Swim",
          effective_role: "contributor",
          session_id: "upload-session",
        },
      ],
    });
    render(<VolunteerMediaWorkspace />);
    expect(await screen.findByRole("link", { name: /Review vault/ }))
      .toHaveAttribute("href", "/account/media-vault/vault-one");
    expect(screen.getByRole("link", { name: /Open assigned media/ }))
      .toHaveAttribute("href", "/account/media-vault?session=upload-session&action=contribute");
  });

  it("keeps a newly created guest link visible and copyable", async () => {
    const uploadUrl = "https://example.test/guest/secret";
    vi.mocked(apiGet).mockImplementation(async (path) => {
      if (String(path).includes("/members/")) return [];
      return [];
    });
    vi.mocked(apiPost).mockResolvedValue({
      id: "link-one", label: "Guest", expires_at: vault.upload_closes_at,
      max_total_bytes: 100 * 1024 ** 3, used_bytes: 0,
      revoked_at: null, upload_url: uploadUrl,
    });
    const copied = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true, value: { writeText: copied },
    });
    const onVaultUpdated = vi.fn();
    render(<VaultAccessPanel vault={vault} onVaultUpdated={onVaultUpdated} />);

    fireEvent.click(screen.getByRole("button", { name: "Create 100 GB guest link" }));
    expect(await screen.findByDisplayValue(uploadUrl)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy guest upload link" }));
    await waitFor(() => expect(copied).toHaveBeenCalledWith(uploadUrl));
    expect(onVaultUpdated).not.toHaveBeenCalled();
  });

  it("requires the vault title before deleting and returns to the vault list", async () => {
    vi.mocked(mediaVaultApi.deleteVault).mockResolvedValue(undefined);
    render(<VaultSettingsPanel vault={vault} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Delete vault" }));
    const confirm = screen.getByRole("button", { name: "Confirm delete vault" });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Type Saturday Club Swim/), {
      target: { value: vault.title },
    });
    fireEvent.click(confirm);
    await waitFor(() => expect(mediaVaultApi.deleteVault).toHaveBeenCalledWith(vault.id));
    expect(navigation.push).toHaveBeenCalledWith("/admin/media-vault");
  });

  it("shows rich programme/location/date cards and hides empty vaults by default with quick toggles", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      items: [
        {
          ...vault,
          id: "vault-yaba",
          title: "Cohort 4 — Yaba Saturday",
          effective_role: "curator",
          programme_label: "Academy",
          location_area: "Yaba",
          location_name: "Rowe Park Pool",
          item_count: 5,
          video_count: 3,
          photo_count: 2,
          pending_review_count: 4,
          social_ready_count: 1,
          used_bytes: 500 * 1024 ** 2,
        },
        {
          ...vault,
          id: "vault-empty",
          title: "Ago Empty Practice",
          effective_role: "curator",
          programme_label: "Club",
          location_area: "Ago",
          location_name: "Sunfit Pool",
          item_count: 0,
          video_count: 0,
          photo_count: 0,
          pending_review_count: 0,
          social_ready_count: 0,
          used_bytes: 0,
        },
      ],
    });
    render(<VolunteerMediaWorkspace />);

    expect(await screen.findByText("Cohort 4 — Yaba Saturday")).toBeInTheDocument();
    expect(screen.getByText(/3 videos · 2 photos/)).toBeInTheDocument();
    expect(screen.getByText("4 to review")).toBeInTheDocument();
    expect(screen.getByText("1 social ready")).toBeInTheDocument();
    // Empty vault hidden under default "Has media" filter
    expect(screen.queryByText("Ago Empty Practice")).not.toBeInTheDocument();

    // Switching to Empty reveals the empty vault
    fireEvent.click(screen.getByRole("button", { name: "Empty (1)" }));
    expect(screen.getByText("Ago Empty Practice")).toBeInTheDocument();
    expect(screen.getByText("Empty vault")).toBeInTheDocument();
  });

  it("unlocks visibility, swimmer tagging, sharing, notes, and additive tags for curators while keeping delete admin-only", async () => {
    vi.mocked(mediaVaultApi.listItems).mockResolvedValue({
      items: [
        { ...video, id: "video-1", original_filename: "Clip A.mp4", labels: ["Freestyle"] },
        { ...video, id: "video-2", original_filename: "Clip B.mp4", labels: ["Coaching"] },
      ],
      total: 2,
      page: 1,
      page_size: 40,
    });
    vi.mocked(mediaVaultApi.review).mockResolvedValue([]);

    render(<VaultReviewGrid vaultId={vault.id} admin={false} role="curator" />);

    fireEvent.click(await screen.findByRole("button", { name: "Select Clip A.mp4" }));
    fireEvent.click(screen.getByRole("button", { name: "Select Clip B.mp4" }));

    expect(screen.getByRole("button", { name: "Visibility" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Associate swimmers / session" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Share with member" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Notes" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();

    // Multi-select Labels defaults to non-destructive Add mode (add_labels)
    fireEvent.click(screen.getByRole("button", { name: "Labels" }));
    fireEvent.click(screen.getByRole("button", { name: "+ Reel" }));
    const saveButtons = screen.getAllByRole("button", { name: "Add tags" });
    fireEvent.click(saveButtons[saveButtons.length - 1]);
    await waitFor(() =>
      expect(mediaVaultApi.review).toHaveBeenCalledWith(
        vault.id,
        ["video-1", "video-2"],
        { add_labels: ["Reel"] },
      ),
    );
  });

  it("lists and downloads vault exports without calling admin bandwidth", async () => {
    vi.mocked(apiGet).mockResolvedValue([
      {
        id: "exp-1",
        vault_id: vault.id,
        preset: "social-portrait",
        status: "ready",
        media_item_ids: ["v1", "v2"],
        size_bytes: 12 * 1024 ** 2,
        error_message: null,
        expires_at: "2026-12-02T12:00:00Z",
        created_at: "2026-12-01T12:00:00Z",
      },
    ]);
    vi.mocked(mediaVaultApi.downloadExport).mockResolvedValue({
      transfer_id: "tx-1",
      url: "https://example.test/export.zip",
      bytes_authorized: 12 * 1024 ** 2,
      filename: "social-pack.zip",
    });

    render(<VaultExportsPanel vaultId={vault.id} />);
    expect(await screen.findByText("Social 4:5 pack")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Download export" }));
    await waitFor(() =>
      expect(mediaVaultApi.downloadExport).toHaveBeenCalledWith(vault.id, "exp-1"),
    );
  });

  it("manages standing curators (list and revoke) in admin panel", async () => {
    vi.mocked(mediaVaultApi.listStandingGrants).mockResolvedValue([
      {
        id: "sg-1",
        member_id: "tricia-id",
        member_name: "Tricia Okoro",
        member_email: "tricia@swimbuddz.com",
        role: "curator",
        starts_at: "2026-12-01T00:00:00Z",
        expires_at: null,
        can_download_originals: true,
        notes: "Lead volunteer curator",
        revoked_at: null,
        created_at: "2026-12-01T00:00:00Z",
      },
    ]);
    vi.mocked(mediaVaultApi.revokeStandingGrant).mockResolvedValue(undefined);

    render(<StandingCuratorsPanel />);
    expect(await screen.findByText("Tricia Okoro")).toBeInTheDocument();
    expect(screen.getByText("Standing curator")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    await waitFor(() =>
      expect(mediaVaultApi.revokeStandingGrant).toHaveBeenCalledWith("sg-1"),
    );
  });

  it("excludes regular attendee sessions and personal vaults from Assigned Vaults when is_assigned is false", async () => {
    vi.mocked(apiGet).mockResolvedValue({
      items: [
        {
          ...vault,
          id: "vault-real-assignment",
          title: "Academy Cohort 5",
          effective_role: "curator",
          is_assigned: true,
          item_count: 3,
        },
        {
          ...vault,
          id: "vault-attended-only",
          title: "Saturday Club Swim (Attended)",
          effective_role: "contributor",
          is_assigned: false,
          item_count: 11,
        },
        {
          ...vault,
          id: "vault-personal",
          title: "My Swim Uploads",
          owner_member_id: "member-self",
          effective_role: "contributor",
          is_assigned: false,
          item_count: 1,
        },
      ],
    });
    render(<VolunteerMediaWorkspace />);
    expect(await screen.findByText("Academy Cohort 5")).toBeInTheDocument();
    expect(
      screen.queryByText("Saturday Club Swim (Attended)"),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("My Swim Uploads")).not.toBeInTheDocument();
  });
});
