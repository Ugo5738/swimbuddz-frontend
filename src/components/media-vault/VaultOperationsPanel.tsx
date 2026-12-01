"use client";

import { useApi } from "@/hooks/useApi";
import {
  formatBytes,
  unattributedPreviewBytes,
  type BandwidthSummary,
} from "@/lib/media-vault";
import { Gauge, Loader2 } from "lucide-react";

import { VaultExportsPanel } from "./VaultExportsPanel";

export function VaultOperationsPanel({ vaultId }: { vaultId: string }) {
  const bandwidth = useApi<BandwidthSummary>("/api/v1/media/vaults/admin/bandwidth");
  const summary = bandwidth.data;
  const usedPercent = summary
    ? Math.min(
        100,
        (summary.current_month_download_bytes / summary.global_free_allowance_bytes) * 100
      )
    : 0;

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 font-bold text-slate-950">
          <Gauge className="h-5 w-5 text-cyan-600" />
          S3 vault download bandwidth
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Original downloads and S3 preview traffic, including unattributed derivative requests. This is not Supabase egress.
        </p>
        {bandwidth.loading ? (
          <Loader2 className="mt-8 h-6 w-6 animate-spin text-cyan-600" />
        ) : bandwidth.error ? (
          <p className="mt-5 text-sm text-red-600">{bandwidth.error}</p>
        ) : summary ? (
          <>
            <div className="mt-6 flex items-end justify-between">
              <div>
                <p className="text-3xl font-bold text-slate-950">
                  {formatBytes(summary.current_month_download_bytes)}
                </p>
                <p className="text-sm text-slate-500">effective download usage this month</p>
              </div>
              <p className="text-sm font-semibold text-emerald-700">
                {formatBytes(summary.allowance_remaining_bytes)} vault-only allowance comparison
              </p>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  usedPercent > 85 ? "bg-amber-500" : "bg-cyan-500"
                }`}
                style={{ width: `${usedPercent}%` }}
              />
            </div>
            <div
              className={`mt-4 rounded-xl px-3 py-2 text-xs ${
                summary.reconciliation_enabled
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              {summary.reconciliation_enabled
                ? summary.reconciliation_last_processed_at
                  ? `S3 logs last reconciled ${new Date(
                      summary.reconciliation_last_processed_at
                    ).toLocaleString("en-NG")}`
                  : "S3 reconciliation is enabled and awaiting its first delivered log."
                : "S3 reconciliation is not configured; totals remain conservative estimates."}
            </div>
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-100">
              {summary.months.slice(-6).map((month) => (
                <div
                  key={month.month}
                  className="grid grid-cols-2 gap-2 border-b border-slate-100 px-3 py-2 text-xs last:border-0 sm:grid-cols-5"
                >
                  <span className="col-span-2 font-medium text-slate-700 sm:col-span-1">{month.month}</span>
                  <span className="text-right text-slate-500">
                    {formatBytes(month.upload_bytes)} up
                  </span>
                  <span className="text-right text-slate-500">
                    {formatBytes(month.download_reconciled_bytes)} matched
                  </span>
                  <span className="text-right text-slate-500">
                    {formatBytes(unattributedPreviewBytes(month))} previews
                  </span>
                  <span className="text-right text-slate-500">
                    {formatBytes(month.download_pending_estimate_bytes)} pending
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              {summary.measurement_note}
            </p>
          </>
        ) : null}
      </section>

      <VaultExportsPanel vaultId={vaultId} />
    </div>
  );
}
