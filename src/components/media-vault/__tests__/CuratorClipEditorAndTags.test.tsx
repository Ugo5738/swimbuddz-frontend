import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiGet, apiPost } from "@/lib/api";
import { mediaVaultApi, type VaultMedia } from "@/lib/media-vault";
import {
  formatClipTimestamp,
  MemberClipTool,
  parseClipTimestamp,
} from "../MemberClipTool";
import { VaultReviewGrid } from "../VaultReviewGrid";
import { VaultVideoDialog } from "../VaultVideoDialog";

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
      tags: vi.fn().mockResolvedValue(["Freestyle", "Reel"]),
      requestPreview: vi.fn(),
      review: vi.fn(),
    },
  };
});

const baseVideo: VaultMedia = {
  id: "vid-40min",
  vault_id: "vault-1",
  upload_batch_id: null,
  original_filename: "Full_40min_Session.mov",
  media_type: "VIDEO",
  content_type: "video/quicktime",
  size_bytes: 1200 * 1024 ** 2,
  duration_seconds: 2700, // 45 minutes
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
  uploaded_by: "member-1",
  created_at: "2026-12-03T10:00:00Z",
  thumbnail_url: "https://example.test/thumb.jpg",
  preview_url: "https://example.test/preview.mp4",
  preview_status: "ready",
  labels: ["Freestyle"],
};

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

describe("Timestamp formatting and parsing", () => {
  it("formats and parses sub-second MM:SS.dd and HH:MM:SS.dd timestamps", () => {
    expect(formatClipTimestamp(12.45)).toBe("00:12.45");
    expect(formatClipTimestamp(3665.25, true)).toBe("01:01:05.25");
    expect(parseClipTimestamp("12.45")).toBe(12.45);
    expect(parseClipTimestamp("30:05.80")).toBe(1805.8);
    expect(parseClipTimestamp("1:01:05.250")).toBe(3665.25);
    expect(parseClipTimestamp("bad-input")).toBeNull();
  });
});

describe("Curator Clip Editor (arbitrary duration, millisecond precision, custom tags, single CTA)", () => {
  it("allows curators to cut arbitrary multi-minute durations via millisecond timestamp inputs and custom tags with a single save button", async () => {
    vi.mocked(apiPost).mockResolvedValue({
      id: "clip-job-1",
      status: "pending",
      start_ms: 12450,
      end_ms: 1805800,
      expires_at: "2026-12-04T10:00:00Z",
      download_url: null,
      save_to_vault: true,
    });

    render(
      <MemberClipTool
        videoId={baseVideo.id}
        duration={2700}
        canSaveToVault
        isCuratorOrAdmin
        availableTags={["Freestyle", "Coaching"]}
      />,
    );

    // Sliders support fine 0.01s (10ms) granularity
    expect(screen.getByLabelText("Clip start")).toHaveAttribute("step", "0.01");
    expect(screen.getByLabelText("Clip end")).toHaveAttribute("step", "0.01");

    // Type exact sub-second timestamps spanning ~30 minutes (well above 90s)
    const startInput = screen.getByLabelText("Start timestamp");
    const endInput = screen.getByLabelText("End timestamp");
    fireEvent.change(startInput, { target: { value: "00:12.45" } });
    fireEvent.blur(startInput);
    fireEvent.change(endInput, { target: { value: "30:05.80" } });
    fireEvent.blur(endInput);

    // Add a brand new custom tag by typing inside the clip editor
    const tagInput = screen.getByLabelText("Add or search clip tag");
    fireEvent.change(tagInput, { target: { value: "Yaba Highlight" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Create & add.*Yaba Highlight/i }),
    );

    // Only ONE unmistakable primary CTA button (no duplicate "Save clip to vault" buttons)
    const saveButtons = screen.getAllByRole("button", {
      name: /Cut & Save Clip/i,
    });
    expect(saveButtons).toHaveLength(1);
    expect(saveButtons[0]).toBeEnabled();

    fireEvent.click(saveButtons[0]);

    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith(
        `/api/v1/media/vaults/my-videos/${baseVideo.id}/clips`,
        {
          start_ms: 12450,
          end_ms: 1805800,
          save_to_vault: true,
          labels: ["Yaba Highlight"],
        },
        { auth: true },
      ),
    );

    // Live queued status card appears immediately
    expect(await screen.findByText(/Clip queued/i)).toBeInTheDocument();
  });
});

describe("Curator in-player custom tagging & persistent background preview loading", () => {
  it("allows creating and attaching a brand-new custom tag inside the video lightbox", async () => {
    const onQuickReview = vi.fn().mockResolvedValue(undefined);
    render(
      <VaultVideoDialog
        item={baseVideo}
        working={false}
        error={false}
        onError={vi.fn()}
        onRequest={vi.fn()}
        onClose={vi.fn()}
        canEditClip
        canCurate
        availableTags={["Freestyle", "Reel"]}
        onQuickReview={onQuickReview}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Tags \(1\)/i }));
    const input = screen.getByLabelText("Add or search item tag");
    fireEvent.change(input, { target: { value: "Butterfly Kick" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() =>
      expect(onQuickReview).toHaveBeenCalledWith(
        { add_labels: ["Butterfly Kick"] },
        'Added tag "Butterfly Kick"',
      ),
    );
  });

  it("explains background server-side preview loading and offers batch preview queuing", async () => {
    vi.mocked(mediaVaultApi.listItems)
      .mockResolvedValueOnce({
        items: [
          {
            ...baseVideo,
            id: "fresh-vid-1",
            original_filename: "Fresh_Clip.mov",
            preview_url: null,
            preview_status: "thumbnail_ready",
          },
        ],
        total: 1,
        page: 1,
        page_size: 40,
      })
      .mockResolvedValue({
        items: [
          {
            ...baseVideo,
            id: "fresh-vid-1",
            original_filename: "Fresh_Clip.mov",
            preview_url: null,
            preview_status: "pending",
          },
        ],
        total: 1,
        page: 1,
        page_size: 40,
      });
    vi.mocked(mediaVaultApi.requestPreview).mockResolvedValue({
      status: "pending",
    });

    render(<VaultReviewGrid vaultId="vault-1" role="curator" />);

    const prepBatchBtn = await screen.findByRole("button", {
      name: /Prepare 1 preview/i,
    });
    fireEvent.click(prepBatchBtn);
    await waitFor(() =>
      expect(mediaVaultApi.requestPreview).toHaveBeenCalledWith(
        "vault-1",
        "fresh-vid-1",
      ),
    );

    // Card shows background preparing state
    expect(await screen.findByText(/Preparing preview/i)).toBeInTheDocument();

    // Opening while preparing reassures curator they can leave and come back
    fireEvent.click(
      screen.getByRole("button", { name: "Watch Fresh_Clip.mov" }),
    );
    expect(
      screen.getByText(/Preparing preview in the background on our servers/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Close & keep preparing/i }),
    ).toBeInTheDocument();
  });
});
