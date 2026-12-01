"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  Download,
  FileArchive,
  Loader2,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { useApi } from "@/hooks/useApi";
import {
  formatBytes,
  mediaVaultApi,
  type ExportJob,
} from "@/lib/media-vault";

function presetLabel(preset: string): string {
  if (preset === "social-portrait") return "Social 4:5 pack";
  if (preset === "social-square") return "Social 1:1 pack";
  return "Full-quality ZIP";
}

export function VaultExportsPanel({ vaultId }: { vaultId: string }) {
  const exportsQuery = useApi<ExportJob[]>(
    `/api/v1/media/vaults/${vaultId}/exports`,
  );

  const hasInFlight = (exportsQuery.data ?? []).some((job) =>
    ["pending", "processing"].includes(job.status),
  );

  useEffect(() => {
    if (!hasInFlight) return;
    const interval = window.setInterval(() => {
      void exportsQuery.refetch();
    }, 4000);
    return () => window.clearInterval(interval);
  }, [hasInFlight, exportsQuery]);

  const downloadExport = async (job: ExportJob) => {
    try {
      const authorization = await mediaVaultApi.downloadExport(vaultId, job.id);
      const anchor = document.createElement("a");
      anchor.href = authorization.url;
      anchor.download = authorization.filename;
      anchor.rel = "noopener";
      anchor.click();
      toast.success("Export download authorized and recorded");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not download export",
      );
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-slate-950">
            <FileArchive className="h-5 w-5 text-indigo-600" />
            Vault exports &amp; social packs
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            ZIP downloads and 4:5 social packs build in the background and stay
            available for 24 hours.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void exportsQuery.refetch()}
          disabled={exportsQuery.loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCcw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {exportsQuery.loading ? (
        <div className="mt-8 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Loading exports…
        </div>
      ) : exportsQuery.error ? (
        <p className="mt-5 text-sm text-red-600">{exportsQuery.error}</p>
      ) : !exportsQuery.data?.length ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">No exports yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Select files in the Review tab and click <strong>Build ZIP</strong>{" "}
            or <strong>Social 4:5</strong> to generate a downloadable pack here.
          </p>
        </div>
      ) : (
        <div className="mt-5 divide-y divide-slate-100">
          {exportsQuery.data.map((job) => {
            const isSocial = job.preset.startsWith("social");
            const isBuilding = ["pending", "processing"].includes(job.status);
            return (
              <div key={job.id} className="flex items-center gap-3 py-3.5">
                <div
                  className={`rounded-lg p-2 ${
                    isSocial ? "bg-emerald-50" : "bg-indigo-50"
                  }`}
                >
                  {job.status === "ready" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : isBuilding ? (
                    <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                  ) : isSocial ? (
                    <Sparkles className="h-5 w-5 text-emerald-700" />
                  ) : (
                    <FileArchive className="h-5 w-5 text-indigo-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {presetLabel(job.preset)}
                    </p>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                      {job.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {job.media_item_ids.length} file
                    {job.media_item_ids.length === 1 ? "" : "s"} ·{" "}
                    {job.size_bytes ? formatBytes(job.size_bytes) : "Preparing"}{" "}
                    · expires{" "}
                    {new Date(job.expires_at).toLocaleString("en-NG")}
                  </p>
                  {job.error_message && (
                    <p className="mt-1 truncate text-xs text-red-600">
                      {job.error_message}
                    </p>
                  )}
                </div>
                {job.status === "ready" && (
                  <button
                    type="button"
                    onClick={() => void downloadExport(job)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-600 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
                    aria-label="Download export"
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
