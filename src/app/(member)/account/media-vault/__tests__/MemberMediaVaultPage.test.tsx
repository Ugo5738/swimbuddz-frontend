import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import MemberMediaVaultPage from "../page";
import { mediaVaultApi } from "@/lib/media-vault";

const navMocks = vi.hoisted(() => ({
  params: new URLSearchParams(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => navMocks.params,
  useRouter: () => ({ replace: navMocks.replace, push: vi.fn() }),
}));

vi.mock("@/lib/media-vault", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/media-vault")>();
  return {
    ...actual,
    mediaVaultApi: {
      ...actual.mediaVaultApi,
      myAssignmentSummary: vi.fn(),
    },
  };
});

vi.mock("@/components/media-vault/MySessionVideos", () => ({
  MySessionVideos: () => <div data-testid="my-session-videos">My Videos View</div>,
}));
vi.mock("@/components/media-vault/UploadMySwim", () => ({
  UploadMySwim: () => <div data-testid="upload-my-swim">Upload View</div>,
}));
vi.mock("@/components/media-vault/MyCollections", () => ({
  MyCollections: () => <div data-testid="my-collections">Collections View</div>,
}));
vi.mock("@/components/media-vault/SessionMediaHistory", () => ({
  SessionMediaHistory: () => <div data-testid="session-history">Session History View</div>,
}));
vi.mock("@/components/media-vault/SessionMediaWorkspace", () => ({
  SessionMediaWorkspace: ({ sessionId }: { sessionId: string }) => (
    <div data-testid="session-workspace">Session {sessionId}</div>
  ),
}));
vi.mock("@/components/media-vault/VolunteerMediaWorkspace", () => ({
  VolunteerMediaWorkspace: ({ library }: { library?: boolean }) => (
    <div data-testid={library ? "curator-library" : "assigned-vaults"}>
      {library ? "Curator Library View" : "Assigned Vaults View"}
    </div>
  ),
}));

describe("MemberMediaVaultPage query reactivity and curator tabs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navMocks.params = new URLSearchParams();
    vi.mocked(mediaVaultApi.myAssignmentSummary).mockResolvedValue({
      has_assignments: true,
      assigned_vault_count: 4,
      non_empty_vault_count: 3,
      pending_review_count: 7,
      is_standing_curator: true,
      highest_role: "curator",
    });
  });

  it("shows Assigned Vaults and Curator Library tabs and reacts to URL changes without reload", async () => {
    navMocks.params = new URLSearchParams("view=assignments");
    const { rerender } = render(<MemberMediaVaultPage />);

    expect(screen.getByTestId("assigned-vaults")).toBeInTheDocument();
    expect(await screen.findByText("Standing Curator")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Assigned Vaults (7)" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Curator Library" }),
    ).toBeInTheDocument();

    // Simulate client-side sidebar navigation to Curator Library without page reload
    navMocks.params = new URLSearchParams("view=volunteer");
    rerender(<MemberMediaVaultPage />);
    expect(screen.getByTestId("curator-library")).toBeInTheDocument();

    // Clicking back to Assigned Vaults updates both view and URL
    fireEvent.click(screen.getByRole("button", { name: "Assigned Vaults (7)" }));
    expect(navMocks.replace).toHaveBeenCalledWith(
      "/account/media-vault?view=assignments",
      { scroll: false },
    );
  });
});
