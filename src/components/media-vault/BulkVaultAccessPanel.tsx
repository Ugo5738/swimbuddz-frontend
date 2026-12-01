"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, apiPost } from "@/lib/api";
import {
  mediaVaultApi,
  type MediaVault,
  type StandingGrant,
} from "@/lib/media-vault";
import {
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

type Member = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
};
type BulkResult = { granted_count: number; vault_ids: string[] };

export function StandingCuratorsPanel() {
  const [grants, setGrants] = useState<StandingGrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Member[]>([]);
  const [member, setMember] = useState<Member | null>(null);
  const [role, setRole] = useState<"curator" | "contributor" | "viewer">(
    "curator",
  );
  const [durationDays, setDurationDays] = useState<string>("ongoing");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const loadGrants = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await mediaVaultApi.listStandingGrants(false);
      setGrants(Array.isArray(rows) ? rows : []);
    } catch {
      setGrants([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGrants();
  }, [loadGrants]);

  useEffect(() => {
    if (member || search.trim().length < 2) {
      setMatches([]);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      apiGet<Member[]>(
        `/api/v1/members/?limit=20&search=${encodeURIComponent(search.trim())}`,
        { auth: true },
      )
        .then((rows) => {
          if (live) setMatches(rows.slice(0, 10));
        })
        .catch(() => {
          if (live) setMatches([]);
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [search, member]);

  const assignStanding = async () => {
    if (!member) return;
    setSaving(true);
    try {
      const now = new Date();
      const expiresAt =
        durationDays === "ongoing"
          ? null
          : new Date(
              now.getTime() + Number(durationDays) * 24 * 60 * 60 * 1000,
            ).toISOString();
      await mediaVaultApi.createStandingGrant({
        member_id: member.id,
        role,
        starts_at: now.toISOString(),
        expires_at: expiresAt,
        can_download_originals: role === "curator",
        notes: notes.trim() || null,
      });
      toast.success(
        `Assigned ${member.first_name} ${member.last_name} as a standing ${role}`,
      );
      setMember(null);
      setSearch("");
      setNotes("");
      await loadGrants();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not assign standing role",
      );
    } finally {
      setSaving(false);
    }
  };

  const revoke = async (grant: StandingGrant) => {
    setRevokingId(grant.id);
    try {
      await mediaVaultApi.revokeStandingGrant(grant.id);
      toast.success(
        `Revoked standing ${grant.role} access for ${grant.member_name || "member"}`,
      );
      await loadGrants();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not revoke standing role",
      );
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <section
      className="space-y-4 rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/60 via-white to-white p-5 shadow-sm"
      aria-label="Standing media curators"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-cyan-600 p-2 text-white">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-semibold text-slate-950">
            Standing Media Curators (all existing &amp; future operational vaults)
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Standing curators automatically receive editorial access to every
            current and newly created Academy, Club, Community, Event, and
            Standalone vault — without manually reassigning each session.
            Member-owned personal swim vaults remain strictly private.
          </p>
        </div>
      </div>

      {/* Active standing grants */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Active standing roles ({grants.length})
        </div>
        {loading ? (
          <p className="p-4 text-sm text-slate-500">
            Loading standing curators…
          </p>
        ) : grants.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">
            No standing curators assigned yet. Add a volunteer media curator
            below.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {grants.map((grant) => (
              <div
                key={grant.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {grant.member_name || grant.member_id}
                    </span>
                    <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-cyan-800">
                      Standing {grant.role}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {grant.expires_at
                        ? `Expires ${new Date(grant.expires_at).toLocaleDateString("en-NG")}`
                        : "Ongoing"}
                    </span>
                  </div>
                  {(grant.member_email || grant.notes) && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {[grant.member_email, grant.notes]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void revoke(grant)}
                  disabled={revokingId === grant.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {revokingId === grant.id ? "Revoking…" : "Revoke"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Assign form */}
      <div className="grid gap-3 lg:grid-cols-4">
        <div className="relative lg:col-span-2">
          <label
            htmlFor="standing-curator-member"
            className="block text-xs font-medium text-slate-700"
          >
            Member
          </label>
          <input
            id="standing-curator-member"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setMember(null);
            }}
            placeholder="Search volunteer by name or email"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          {matches.length > 0 && !member && (
            <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {matches.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  onClick={() => {
                    setMember(entry);
                    setSearch(
                      `${entry.first_name} ${entry.last_name} (${entry.email})`,
                    );
                    setMatches([]);
                  }}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-cyan-50"
                >
                  {entry.first_name} {entry.last_name} · {entry.email}
                </button>
              ))}
            </div>
          )}
          {member && (
            <p className="mt-1 text-xs text-emerald-700">
              Selected: {member.email}
            </p>
          )}
        </div>

        <label className="block text-xs font-medium text-slate-700">
          Standing role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as typeof role)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="curator">Curator — full editorial &amp; clip access</option>
            <option value="contributor">Contributor — upload access</option>
            <option value="viewer">Viewer — cleared media only</option>
          </select>
        </label>

        <label className="block text-xs font-medium text-slate-700">
          Duration
          <select
            value={durationDays}
            onChange={(e) => setDurationDays(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ongoing">Ongoing (until revoked)</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
            <option value="180">180 days</option>
            <option value="365">1 year</option>
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-xs font-medium text-slate-700">
          Notes (optional)
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Volunteer lead curator for social media clips"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => void assignStanding()}
          disabled={saving || !member}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <UserCheck className="h-4 w-4" />
          {saving ? "Assigning…" : "Assign standing role"}
        </button>
      </div>
    </section>
  );
}

export function BulkVaultAccessPanel({ vaults }: { vaults: MediaVault[] }) {
  const [search, setSearch] = useState("");
  const [matches, setMatches] = useState<Member[]>([]);
  const [member, setMember] = useState<Member | null>(null);
  const [scope, setScope] = useState<"all_current" | "selected">("selected");
  const [selected, setSelected] = useState<string[]>([]);
  const [role, setRole] = useState<"curator" | "contributor">("curator");
  const [days, setDays] = useState(90);
  const [busy, setBusy] = useState(false);
  const eligible = useMemo(
    () => vaults.filter((vault) => vault.status !== "archived"),
    [vaults],
  );

  useEffect(() => {
    if (member || search.trim().length < 2) {
      setMatches([]);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      apiGet<Member[]>(
        `/api/v1/members/?limit=20&search=${encodeURIComponent(search.trim())}`,
        { auth: true },
      )
        .then((rows) => {
          if (live) setMatches(rows.slice(0, 10));
        })
        .catch(() => {
          if (live) setMatches([]);
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [search, member]);

  const grantAccess = async () => {
    if (!member || (scope === "selected" && selected.length === 0)) return;
    setBusy(true);
    try {
      const now = new Date();
      const expiry = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
      const result = await apiPost<BulkResult>(
        "/api/v1/media/vaults/grants/bulk",
        {
          member_id: member.id,
          role,
          scope,
          vault_ids: scope === "selected" ? selected : [],
          starts_at: now.toISOString(),
          expires_at: expiry.toISOString(),
          can_download_originals: role === "curator",
        },
        { auth: true },
      );
      toast.success(`Granted ${role} access to ${result.granted_count} vaults`);
      setSelected([]);
      setSearch("");
      setMember(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not grant access",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      aria-label="Bulk vault access"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-1 h-5 w-5 text-cyan-700" />
        <div>
          <h2 className="font-semibold text-slate-900">
            Grant temporary access to specific vaults
          </h2>
          <p className="text-sm text-slate-600">
            Give a volunteer access to selected existing vaults without setting
            up a standing role.
          </p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="relative lg:col-span-2">
          <label
            htmlFor="bulk-vault-member"
            className="block text-sm font-medium text-slate-700"
          >
            Member
          </label>
          <input
            id="bulk-vault-member"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setMember(null);
            }}
            placeholder="Search by name or email"
            autoComplete="off"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
          {matches.length > 0 && !member && (
            <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg">
              {matches.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  onClick={() => {
                    setMember(entry);
                    setSearch(
                      `${entry.first_name} ${entry.last_name} (${entry.email})`,
                    );
                    setMatches([]);
                  }}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-cyan-50"
                >
                  {entry.first_name} {entry.last_name} · {entry.email}
                </button>
              ))}
            </div>
          )}
          {member && (
            <p className="mt-1 text-xs text-emerald-700">
              Selected: {member.email}
            </p>
          )}
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Permission
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as typeof role)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
          >
            <option value="curator">Curator — review and download</option>
            <option value="contributor">Contributor — upload own media</option>
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="radio"
            name="vault-access-scope"
            checked={scope === "selected"}
            onChange={() => setScope("selected")}
          />
          Selected vaults
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="radio"
            name="vault-access-scope"
            checked={scope === "all_current"}
            onChange={() => setScope("all_current")}
          />
          All existing vaults ({eligible.length})
        </label>
        <label className="ml-auto flex items-center gap-2 text-sm text-slate-700">
          Access expires in
          <select
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-2 py-2"
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={90}>90 days</option>
            <option value={180}>180 days</option>
          </select>
        </label>
      </div>
      {role === "contributor" && (
        <p className="text-xs text-amber-800">
          Contributor access also opens the selected vault upload windows until
          this access expires.
        </p>
      )}
      {scope === "selected" && (
        <div
          className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2"
          role="group"
          aria-label="Choose vaults"
        >
          {eligible.map((vault) => (
            <label
              key={vault.id}
              className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={selected.includes(vault.id)}
                onChange={(event) =>
                  setSelected((old) =>
                    event.target.checked
                      ? [...old, vault.id]
                      : old.filter((id) => id !== vault.id),
                  )
                }
              />
              <span className="min-w-0 flex-1 truncate">{vault.title}</span>
              <span className="text-xs text-slate-500">
                {vault.capture_date}
              </span>
            </label>
          ))}
          {!eligible.length && (
            <p className="p-2 text-sm text-slate-500">No eligible vaults.</p>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Applies to chosen existing vaults only. Use Standing Media Curators
          above for ongoing access to future vaults.
        </p>
        <button
          type="button"
          onClick={grantAccess}
          disabled={
            busy ||
            !member ||
            !eligible.length ||
            (scope === "selected" && !selected.length)
          }
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Users className="h-4 w-4" />
          {busy
            ? "Granting…"
            : `Grant access to ${scope === "all_current" ? eligible.length : selected.length} vaults`}
        </button>
      </div>
    </section>
  );
}
