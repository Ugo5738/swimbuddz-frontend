"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPatch } from "@/lib/api";
import { mediaVaultApi, type VaultMedia } from "@/lib/media-vault";
import { SessionsApi, type Session } from "@/lib/sessions";
import { toast } from "sonner";

type Member = { id: string; first_name: string; last_name: string; email?: string | null };

export function MediaAssignmentDialog({
  vaultId, items, admin = true, onClose, onSaved,
}: {
  vaultId: string; items: VaultMedia[]; admin?: boolean; onClose: () => void; onSaved: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Member[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [changeSession, setChangeSession] = useState(false);
  const [replaceFeatured, setReplaceFeatured] = useState(false);
  const [grantAccess, setGrantAccess] = useState(false);
  const shareEligible = items.every(item =>
    item.processing_status === "ready" &&
    ["approved", "published"].includes(item.review_status) &&
    item.consent_status === "cleared" &&
    item.session_visibility !== "session_participants"
  );
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    SessionsApi.listAllSessions({ include_drafts: false })
      .then(rows => setSessions(rows.filter(s => s.status !== "cancelled")))
      .catch(() => setSessions([]));
  }, []);
  useEffect(() => {
    if (search.trim().length < 2) { setMatches([]); return; }
    let active = true;
    const timeout = setTimeout(() => {
      const lookup = admin
        ? apiGet<Member[]>(`/api/v1/members/?limit=20&search=${encodeURIComponent(search.trim())}`, { auth: true })
        : mediaVaultApi.searchVaultMembers(vaultId, search.trim(), 15);
      lookup
        .then(rows => { if (active) setMatches(rows.slice(0, 10)); })
        .catch(() => { if (active) setMatches([]); });
    }, 250);
    return () => { active = false; clearTimeout(timeout); };
  }, [search, admin, vaultId]);
  const save = async () => {
    if (!members.length && !(changeSession && sessionId) && !replaceFeatured) return;
    setBusy(true);
    try {
      await apiPatch(
        `/api/v1/media/vaults/${vaultId}/items/assignment`,
        {
          media_item_ids: items.map(item => item.id),
          member_ids: members.map(member => member.id),
          session_id: changeSession ? sessionId || null : null,
          replace_featured: replaceFeatured,
          grant_access_to_featured: grantAccess,
        },
        { auth: true }
      );
      toast.success(grantAccess ? "Media assigned and privately shared with selected swimmers" : "Media associations saved; viewing access remains unchanged");
      await onSaved();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save media assignment");
    } finally { setBusy(false); }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Associate media with swimmers and sessions"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="max-h-[90dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Tag swimmers &amp; session ({items.length}{" "}
            {items.length === 1 ? "file" : "files"})
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Identify which swimmers appear in{" "}
            {items.length === 1 ? "this file" : "these files"} so it is easy to
            find later. Tagging a swimmer does <strong>not</strong> share the
            footage with them unless you enable viewing below.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700">
            1. Swimmers featured
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search members by name or email"
              className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
          </label>
          {matches.length > 0 && (
            <div className="mt-1 max-h-36 overflow-y-auto rounded-lg border">
              {matches.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setMembers((old) =>
                      old.some((m) => m.id === member.id)
                        ? old
                        : [...old, member],
                    );
                    setSearch("");
                    setMatches([]);
                  }}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  {member.first_name} {member.last_name}
                  {member.email ? ` · ${member.email}` : ""}
                </button>
              ))}
            </div>
          )}
          {members.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {members.map((member) => (
                <button
                  type="button"
                  key={member.id}
                  className="rounded-full bg-cyan-50 px-3 py-1.5 text-xs font-medium text-cyan-900 hover:bg-cyan-100"
                  onClick={() =>
                    setMembers((old) => old.filter((m) => m.id !== member.id))
                  }
                >
                  {member.first_name} {member.last_name} ×
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
              shareEligible && members.length > 0
                ? "border-cyan-200 bg-cyan-50 text-slate-900"
                : "border-slate-200 bg-slate-50 text-slate-500"
            }`}
          >
            <input
              type="checkbox"
              checked={grantAccess}
              disabled={!shareEligible || !members.length}
              onChange={(e) => setGrantAccess(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <strong className="text-slate-900">
                2. Also let these swimmers view{" "}
                {items.length === 1 ? "this file" : "these files"} (optional)
              </strong>
              <span className="mt-1 block text-xs text-slate-600">
                Adds it to their <em>My Media</em> gallery once approved and
                consent-cleared.
              </span>
            </span>
          </label>
          {!shareEligible && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <strong>Locked for safety:</strong> You can still tag swimmers now.
              To unlock member viewing here, first mark{" "}
              {items.length === 1 ? "the file" : "the files"} as{" "}
              <strong>Approved</strong> and <strong>Consent cleared</strong>{" "}
              (with Private or Selected Members visibility).
            </p>
          )}
        </div>

        <details className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm">
          <summary className="cursor-pointer font-medium text-slate-700">
            More options (replace existing tags or link a different swim session)
          </summary>
          <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={replaceFeatured}
                onChange={(e) => setReplaceFeatured(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Replace existing featured-swimmer tags instead of adding to them
              </span>
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={changeSession}
                onChange={(e) => setChangeSession(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                Link {items.length === 1 ? "this file" : "these files"} to a
                different scheduled swim session
              </span>
            </label>
            {changeSession && (
              <>
                <select
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
                >
                  <option value="">Select session</option>
                  {sessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.title} ·{" "}
                      {new Date(session.starts_at).toLocaleDateString("en-NG")}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-amber-800">
                  If session-participant visibility is moved to another session,
                  viewing access resets to private until you review it.
                </p>
              </>
            )}
          </div>
        </details>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void save()}
            disabled={
              busy ||
              (!members.length &&
                !(changeSession && sessionId) &&
                !replaceFeatured)
            }
            className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-40"
          >
            {busy ? "Saving…" : "Save tags"}
          </button>
        </div>
      </div>
    </div>
  );
}
