"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Film, FolderOpen, MapPin, Search, Sparkles } from "lucide-react";

import { useApi } from "@/hooks/useApi";
import {
  formatVaultCaptureDate,
  formatVaultFileBreakdown,
  vaultProgrammeBadgeClass,
  type MediaVault,
  type VaultList,
} from "@/lib/media-vault";
import { VaultLibrary } from "./VaultLibrary";

const privileged = new Set(["contributor", "curator", "admin"]);

function isAssigned(vault: MediaVault): boolean {
  if (typeof vault.is_assigned === "boolean") {
    return vault.is_assigned && privileged.has(vault.effective_role || "");
  }
  if (vault.owner_member_id) return false;
  return privileged.has(vault.effective_role || "");
}

type QuickViewFilter = "has_media" | "needs_review" | "all" | "empty";
type VaultSort = "newest" | "pending" | "files";

function vaultProgramme(vault: MediaVault): string {
  if (vault.programme_label) return vault.programme_label;
  if (vault.event_id) return "Event";
  if (vault.session_id) return "Session";
  return "Standalone";
}

function vaultLocationLabel(vault: MediaVault): string {
  if (vault.location_area && vault.location_name) {
    if (
      vault.location_name.toLowerCase().includes(vault.location_area.toLowerCase())
    ) {
      return vault.location_name;
    }
    return `${vault.location_area} · ${vault.location_name}`;
  }
  return vault.location_area || vault.location_name || "";
}

function roleLabel(role: MediaVault["effective_role"]): string {
  if (role === "admin") return "Admin";
  if (role === "curator") return "Curator";
  if (role === "contributor") return "Contributor";
  return "Viewer";
}

export function VolunteerMediaWorkspace({
  library = false,
}: {
  library?: boolean;
}) {
  const { data, loading, error } = useApi<VaultList>("/api/v1/media/vaults");
  const vaults = useMemo(() => (data?.items || []).filter(isAssigned), [data]);

  const [quickFilterOverride, setQuickFilterOverride] =
    useState<QuickViewFilter | null>(null);
  const [search, setSearch] = useState("");
  const [programmeFilter, setProgrammeFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [sortBy, setSortBy] = useState<VaultSort>("newest");

  const stats = useMemo(() => {
    let withMedia = 0;
    let empty = 0;
    let needsReview = 0;
    let totalFiles = 0;
    let totalPending = 0;
    for (const v of vaults) {
      const count = v.item_count ?? 0;
      const pending = v.pending_review_count ?? 0;
      if (count > 0) withMedia += 1;
      else empty += 1;
      if (pending > 0) needsReview += 1;
      totalFiles += count;
      totalPending += pending;
    }
    return { withMedia, empty, needsReview, totalFiles, totalPending };
  }, [vaults]);

  const effectiveQuickFilter: QuickViewFilter =
    quickFilterOverride ?? (stats.withMedia > 0 ? "has_media" : "all");

  const programmeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const v of vaults) {
      set.add(vaultProgramme(v));
    }
    return Array.from(set).sort();
  }, [vaults]);

  const locationOptions = useMemo(() => {
    const set = new Set<string>();
    for (const v of vaults) {
      const loc = v.location_area || v.location_name;
      if (loc) set.add(loc);
    }
    return Array.from(set).sort();
  }, [vaults]);

  const filteredVaults = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = vaults.filter((v) => {
      const count = v.item_count ?? 0;
      const pending = v.pending_review_count ?? 0;
      if (effectiveQuickFilter === "has_media" && count === 0) return false;
      if (effectiveQuickFilter === "empty" && count > 0) return false;
      if (effectiveQuickFilter === "needs_review" && pending === 0) return false;

      if (programmeFilter !== "all" && vaultProgramme(v) !== programmeFilter) {
        return false;
      }
      if (locationFilter !== "all") {
        const area = v.location_area || "";
        const name = v.location_name || "";
        if (area !== locationFilter && name !== locationFilter) {
          return false;
        }
      }
      if (q) {
        const haystack = [
          v.title,
          v.description,
          v.capture_date,
          v.programme_label,
          v.location_area,
          v.location_name,
          v.session_type,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "pending") {
        const diff = (b.pending_review_count ?? 0) - (a.pending_review_count ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === "files") {
        const diff = (b.item_count ?? 0) - (a.item_count ?? 0);
        if (diff !== 0) return diff;
      }
      const dateA = a.starts_at || a.capture_date || a.created_at || "";
      const dateB = b.starts_at || b.capture_date || b.created_at || "";
      return dateB.localeCompare(dateA);
    });
    return sorted;
  }, [vaults, effectiveQuickFilter, programmeFilter, locationFilter, search, sortBy]);

  if (loading) {
    return (
      <p role="status" className="p-4 text-sm text-slate-600">
        Loading your media assignments…
      </p>
    );
  }
  if (error) {
    return (
      <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        Could not load your assigned vaults: {error}
      </p>
    );
  }
  if (!vaults.length) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold text-slate-900">
          No volunteer media assignments
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          A vault must be assigned with contributor, curator, or admin access
          before volunteer media tools appear here. Attendee viewing access does
          not count as a volunteer assignment.
        </p>
        <Link
          href="/community/volunteers"
          className="mt-3 inline-block text-sm font-semibold text-cyan-700 underline"
        >
          Go to Volunteer Hub
        </Link>
      </section>
    );
  }
  if (library) return <VaultLibrary vaults={vaults} />;

  const quickButtons: { value: QuickViewFilter; label: string }[] = [
    { value: "has_media", label: `Has media (${stats.withMedia})` },
    { value: "needs_review", label: `Needs review (${stats.needsReview})` },
    { value: "all", label: `All (${vaults.length})` },
    { value: "empty", label: `Empty (${stats.empty})` },
  ];

  const hasActiveFacetFilter =
    search.trim().length > 0 ||
    programmeFilter !== "all" ||
    locationFilter !== "all";

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-950">
          My assigned vaults
        </h2>
        <p className="text-sm text-slate-600">
          Vaults with footage are shown first. Use filters to jump straight to
          Academy, Club, or a specific pool area like Yaba or Ago.
        </p>
      </div>

      {/* KPI summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Assigned vaults</p>
          <p className="mt-1 text-xl font-bold text-slate-950">
            {vaults.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Vaults with media</p>
          <p className="mt-1 text-xl font-bold text-slate-950">
            {stats.withMedia}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">Total files</p>
          <p className="mt-1 text-xl font-bold text-slate-950">
            {stats.totalFiles}
          </p>
        </div>
        <div
          className={`rounded-xl border px-4 py-3 ${
            stats.totalPending > 0
              ? "border-amber-200 bg-amber-50/70"
              : "border-slate-200 bg-white"
          }`}
        >
          <p className="text-xs font-medium text-slate-600">Awaiting review</p>
          <p
            className={`mt-1 text-xl font-bold ${
              stats.totalPending > 0 ? "text-amber-800" : "text-slate-950"
            }`}
          >
            {stats.totalPending}
          </p>
        </div>
      </div>

      {/* Quick filter pills + search / programme / location / sort */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap gap-2">
          {quickButtons.map((btn) => {
            const active = effectiveQuickFilter === btn.value;
            return (
              <button
                key={btn.value}
                type="button"
                aria-pressed={active}
                onClick={() => setQuickFilterOverride(btn.value)}
                className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-cyan-600 bg-cyan-600 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search assigned vaults"
              placeholder="Search title, pool, or date…"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>

          <select
            aria-label="Filter by programme"
            value={programmeFilter}
            onChange={(e) => setProgrammeFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="all">All programmes</option>
            {programmeOptions.map((prog) => (
              <option key={prog} value={prog}>
                {prog}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="all">All locations</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort vaults"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as VaultSort)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="newest">Sort: Newest date</option>
            <option value="pending">Sort: Most to review</option>
            <option value="files">Sort: Most files</option>
          </select>
        </div>
      </div>

      {/* Vault grid */}
      {filteredVaults.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 font-medium text-slate-800">
            No vaults match your current filter
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try switching to &ldquo;All&rdquo; or clearing your search and location
            filters.
          </p>
          {(effectiveQuickFilter !== "all" || hasActiveFacetFilter) && (
            <button
              type="button"
              onClick={() => {
                setQuickFilterOverride("all");
                setSearch("");
                setProgrammeFilter("all");
                setLocationFilter("all");
              }}
              className="mt-3 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Show all {vaults.length} vaults
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredVaults.map((vault) => {
            const canReview =
              vault.effective_role === "curator" ||
              vault.effective_role === "admin";
            const href =
              canReview || !vault.session_id
                ? `/account/media-vault/${encodeURIComponent(vault.id)}`
                : `/account/media-vault?session=${encodeURIComponent(vault.session_id)}&action=contribute`;
            const programme = vaultProgramme(vault);
            const location = vaultLocationLabel(vault);
            const formattedDate = formatVaultCaptureDate(
              vault.capture_date,
              vault.starts_at,
              vault.timezone,
            );
            const isEmpty = (vault.item_count ?? 0) === 0;
            const pendingCount = vault.pending_review_count ?? 0;
            const socialReadyCount = vault.social_ready_count ?? 0;

            return (
              <Link
                key={vault.id}
                href={href}
                className={`group flex flex-col justify-between rounded-xl border p-4 transition-all hover:border-cyan-400 hover:shadow-sm ${
                  isEmpty
                    ? "border-slate-200 bg-slate-50/60"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="space-y-2.5">
                  {/* Top metadata badges */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${vaultProgrammeBadgeClass(programme)}`}
                    >
                      {programme}
                    </span>
                    {location && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                        <MapPin className="h-3 w-3 text-slate-500" />
                        {location}
                      </span>
                    )}
                    <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                      {roleLabel(vault.effective_role)}
                    </span>
                  </div>

                  {/* Title & Date */}
                  <div>
                    <strong className="block text-base font-semibold text-slate-950 group-hover:text-cyan-800">
                      {vault.title}
                    </strong>
                    {formattedDate && (
                      <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formattedDate}
                      </span>
                    )}
                  </div>

                  {/* File counts & review progress */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        isEmpty ? "text-slate-400" : "text-slate-700"
                      }`}
                    >
                      <Film className="h-3.5 w-3.5 text-slate-400" />
                      {formatVaultFileBreakdown(vault)}
                    </span>
                    {pendingCount > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        {pendingCount} to review
                      </span>
                    )}
                    {socialReadyCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-900">
                        <Sparkles className="h-3 w-3" />
                        {socialReadyCount} social ready
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom CTA */}
                <span className="mt-3.5 inline-flex items-center text-sm font-semibold text-cyan-700 group-hover:text-cyan-800">
                  {canReview ? "Review vault" : "Open assigned media"} →
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
