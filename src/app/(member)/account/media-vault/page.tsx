"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CloudUpload } from "lucide-react";
import Link from "next/link";

import { VolunteerMediaWorkspace } from "@/components/media-vault/VolunteerMediaWorkspace";
import { SessionMediaHistory } from "@/components/media-vault/SessionMediaHistory";
import { MySessionVideos } from "@/components/media-vault/MySessionVideos";
import { UploadMySwim } from "@/components/media-vault/UploadMySwim";
import { MyCollections } from "@/components/media-vault/MyCollections";
import { SessionMediaWorkspace } from "@/components/media-vault/SessionMediaWorkspace";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { LoadingPage } from "@/components/ui/LoadingSpinner";
import {
  mediaVaultApi,
  type VaultAssignmentSummary,
} from "@/lib/media-vault";

type MediaVaultTab =
  | "videos"
  | "upload"
  | "collections"
  | "session"
  | "vaults"
  | "all";

const SESSION_UUID_RE = /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i;

function resolveTabFromParams(
  viewParam: string | null,
  sessionParam: string,
): MediaVaultTab {
  if (SESSION_UUID_RE.test(sessionParam)) return "session";
  if (viewParam === "assignments" || viewParam === "vaults") return "vaults";
  if (viewParam === "volunteer" || viewParam === "library" || viewParam === "all")
    return "all";
  if (viewParam === "upload") return "upload";
  if (viewParam === "collections") return "collections";
  if (viewParam === "session") return "session";
  return "videos";
}

function tabToHref(tab: MediaVaultTab): string {
  switch (tab) {
    case "vaults":
      return "/account/media-vault?view=assignments";
    case "all":
      return "/account/media-vault?view=volunteer";
    case "upload":
      return "/account/media-vault?view=upload";
    case "collections":
      return "/account/media-vault?view=collections";
    case "session":
      return "/account/media-vault?view=session";
    default:
      return "/account/media-vault";
  }
}

function MemberMediaVaultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const viewParam = searchParams.get("view");
  const sessionParam = searchParams.get("session") || "";
  const actionParam = searchParams.get("action");

  const [view, setView] = useState<MediaVaultTab>(() =>
    resolveTabFromParams(viewParam, sessionParam),
  );
  const [session, setSession] = useState<string>(() =>
    SESSION_UUID_RE.test(sessionParam) ? sessionParam : "",
  );
  const [sessionAction, setSessionAction] = useState<"view" | "contribute">(
    () => (actionParam === "contribute" ? "contribute" : "view"),
  );
  const [assignmentSummary, setAssignmentSummary] =
    useState<VaultAssignmentSummary | null>(null);

  useEffect(() => {
    const nextTab = resolveTabFromParams(viewParam, sessionParam);
    setView(nextTab);
    if (SESSION_UUID_RE.test(sessionParam)) {
      setSession(sessionParam);
      setSessionAction(actionParam === "contribute" ? "contribute" : "view");
    } else if (nextTab !== "session") {
      setSession("");
      setSessionAction("view");
    }
  }, [viewParam, sessionParam, actionParam]);

  useEffect(() => {
    let active = true;
    mediaVaultApi
      .myAssignmentSummary()
      .then((summary) => {
        if (
          active &&
          summary &&
          typeof summary === "object" &&
          "has_assignments" in summary
        ) {
          setAssignmentSummary(summary);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const showCuratorTabs = Boolean(
    assignmentSummary?.has_assignments || view === "vaults" || view === "all",
  );

  const tabOptions = useMemo(() => {
    const base: { value: MediaVaultTab; label: string }[] = [
      { value: "videos", label: "My Media" },
      { value: "upload", label: "Upload My Swim" },
      { value: "collections", label: "My Collections" },
      { value: "session", label: "By Swim Session" },
    ];
    if (showCuratorTabs) {
      const pending = assignmentSummary?.pending_review_count ?? 0;
      base.push(
        {
          value: "vaults",
          label: pending > 0 ? `Assigned Vaults (${pending})` : "Assigned Vaults",
        },
        { value: "all", label: "Curator Library" },
      );
    }
    return base;
  }, [showCuratorTabs, assignmentSummary?.pending_review_count]);

  function handleTabChange(next: MediaVaultTab) {
    setView(next);
    if (next !== "session") {
      setSession("");
      setSessionAction("view");
    }
    router.replace(tabToHref(next), { scroll: false });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-600 p-3">
            <CloudUpload className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-950">My Media</h1>
              {assignmentSummary?.is_standing_curator && (
                <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-semibold text-cyan-800">
                  Standing Curator
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600">
              {showCuratorTabs
                ? "Browse your personal swim media or curate, clip, and tag footage across assigned vaults."
                : "Browse photos and videos from your swims, session history and personal uploads."}
            </p>
          </div>
        </div>
        <Link
          href="/community/volunteers"
          className="text-sm font-semibold text-cyan-700 hover:underline"
        >
          Volunteer Hub →
        </Link>
      </div>

      <FilterTabs
        options={tabOptions}
        value={view}
        onChange={handleTabChange}
      />

      {view === "videos" ? (
        <MySessionVideos />
      ) : view === "upload" ? (
        <UploadMySwim />
      ) : view === "collections" ? (
        <MyCollections />
      ) : view === "session" ? (
        session ? (
          <SessionMediaWorkspace sessionId={session} action={sessionAction} />
        ) : (
          <SessionMediaHistory
            onSelect={(id) => {
              setSession(id);
              setSessionAction("view");
            }}
          />
        )
      ) : view === "all" ? (
        <VolunteerMediaWorkspace library />
      ) : (
        <VolunteerMediaWorkspace />
      )}
    </div>
  );
}

export default function MemberMediaVaultPage() {
  return (
    <Suspense fallback={<LoadingPage text="Loading media workspace..." />}>
      <MemberMediaVaultContent />
    </Suspense>
  );
}
