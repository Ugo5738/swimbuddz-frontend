"use client";

import { salesAgentApi, type SalesTenant } from "@/lib/salesAgent";
import { Building2, X } from "lucide-react";
import { useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (tenant: SalesTenant) => Promise<void>;
  onFeedback: (fb: { kind: "ok" | "err"; text: string }) => void;
};

export function NewBrandModal({ open, onClose, onCreated, onFeedback }: Props) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [publicWebUrl, setPublicWebUrl] = useState("https://");
  const [currency, setCurrency] = useState("NGN");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [toolAdapter, setToolAdapter] = useState<"mcp_only" | "knowledge_only">("mcp_only");
  const [brandSummary, setBrandSummary] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const derivedSlug =
        slug.trim() ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      const created = await salesAgentApi.createTenant({
        name: name.trim(),
        slug: derivedSlug,
        public_web_url: publicWebUrl.trim() || "https://example.com",
        brand_summary: brandSummary.trim() || undefined,
        currency,
        timezone,
        tool_adapter: toolAdapter,
        alert_emails_json: alertEmail.trim()
          ? alertEmail
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      });
      await onCreated(created);
      setName("");
      setSlug("");
      setBrandSummary("");
      setAlertEmail("");
      onClose();
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to onboard brand.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-cyan-600" />
            <h2 className="text-base font-bold text-slate-900">
              Onboard New Brand / Company
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600">
          Creates an isolated multi-tenant workspace with starter playbooks, simulator channel,
          Knowledge Base, and pluggable MCP tool support (starts safely in Copilot Mode).
        </p>

        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Brand Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. GlowLab Skincare"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Slug (optional)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="glowlab"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Website URL</label>
            <input
              value={publicWebUrl}
              onChange={(e) => setPublicWebUrl(e.target.value)}
              placeholder="https://glowlab.shop"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              >
                <option value="NGN">NGN (₦)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Timezone</label>
              <input
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Live Tools</label>
              <select
                value={toolAdapter}
                onChange={(e) => setToolAdapter(e.target.value as "mcp_only" | "knowledge_only")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              >
                <option value="mcp_only">MCP Servers + KB</option>
                <option value="knowledge_only">Knowledge Base Only</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Brand Summary (injected into agent identity + initial Knowledge doc)
            </label>
            <textarea
              rows={3}
              value={brandSummary}
              onChange={(e) => setBrandSummary(e.target.value)}
              placeholder="1–2 sentences describing what this brand offers, where it operates, and who it serves."
              className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Owner Alert Email (optional)
            </label>
            <input
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
              placeholder="founder@brand.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !name.trim()}
            onClick={() => void handleSubmit()}
            className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
          >
            {busy ? "Creating..." : "Create Brand Workspace"}
          </button>
        </div>
      </div>
    </div>
  );
}
