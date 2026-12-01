"use client";

import {
  salesAgentApi,
  type McpServer,
  type ResolvedTool,
} from "@/lib/salesAgent";
import { Plug, RefreshCw, Trash2, Wrench } from "lucide-react";
import { useState } from "react";

type Props = {
  tools: ResolvedTool[];
  mcpServers: McpServer[];
  onRefresh: () => Promise<void>;
  onFeedback: (fb: { kind: "ok" | "err"; text: string }) => void;
};

export function ToolsAndMcpTab({ tools, mcpServers, onRefresh, onFeedback }: Props) {
  const [name, setName] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [authHeader, setAuthHeader] = useState("Authorization");
  const [authToken, setAuthToken] = useState("");
  const [allowedToolsText, setAllowedToolsText] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSaveServer = async () => {
    if (!name.trim() || !serverUrl.trim()) return;
    setBusy(true);
    try {
      const allowed = allowedToolsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const saved = await salesAgentApi.upsertMcpServer({
        name: name.trim(),
        server_url: serverUrl.trim(),
        auth_header_name: authHeader.trim() || "Authorization",
        auth_token: authToken.trim() || undefined,
        allowed_tools_json: allowed,
        is_active: true,
      });
      setName("");
      setServerUrl("");
      setAuthToken("");
      setAllowedToolsText("");
      await onRefresh();
      onFeedback({
        kind: saved.last_error ? "err" : "ok",
        text: saved.last_error
          ? `Saved "${saved.name}", but tool sync failed: ${saved.last_error}`
          : `Connected "${saved.name}" — discovered ${saved.cached_tools_json.length} MCP tool(s).`,
      });
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to connect MCP server.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async (srv: McpServer) => {
    setBusy(true);
    try {
      const synced = await salesAgentApi.syncMcpServer(srv.id);
      await onRefresh();
      onFeedback({
        kind: synced.last_error ? "err" : "ok",
        text: synced.last_error
          ? `Sync error on "${srv.name}": ${synced.last_error}`
          : `Synced "${srv.name}" — ${synced.cached_tools_json.length} tool(s) available.`,
      });
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Sync failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (srv: McpServer) => {
    setBusy(true);
    try {
      await salesAgentApi.deleteMcpServer(srv.id);
      await onRefresh();
      onFeedback({ kind: "ok", text: `Removed MCP server "${srv.name}".` });
    } catch (err) {
      onFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Active Resolved Agent Toolbox */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-cyan-600" />
          <h2 className="text-base font-bold text-slate-900">
            Active Agent Toolbox ({tools.length})
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          These are the exact read-only tools currently bound to the AI for this brand
          (Built-in Knowledge Base &amp; Safety + Catalog Adapter + Connected MCP Servers).
        </p>
        <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
          {tools.map((tool) => (
            <div
              key={`${tool.source}-${tool.name}`}
              className="rounded-lg border border-slate-200 p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <code className="font-semibold text-slate-900">{tool.name}</code>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    tool.source === "mcp"
                      ? "bg-purple-50 text-purple-700"
                      : tool.source === "swimbuddz_http"
                        ? "bg-cyan-50 text-cyan-700"
                        : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {tool.server_name ? `MCP · ${tool.server_name}` : tool.source}
                </span>
              </div>
              <p className="mt-1 text-slate-600">{tool.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Universal Streamable-HTTP MCP Servers */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
        <div className="flex items-center gap-2">
          <Plug className="h-4 w-4 text-purple-600" />
          <h2 className="text-base font-bold text-slate-900">
            Pluggable MCP Tool Servers ({mcpServers.length})
          </h2>
        </div>
        <p className="text-xs text-slate-600">
          Connect any Streamable-HTTP MCP server (Shopify MCP, Cal.com MCP, custom FastMCP, or a
          visual <strong>MCP Server Trigger</strong> workflow in your self-hosted{" "}
          <code>n8n.swimbuddz.com</code>) — tools are discovered dynamically with zero code edits.
        </p>

        <div className="space-y-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Server name (e.g. Shopify Catalog / n8n MCP)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="https://n8n.swimbuddz.com/mcp/..."
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={authHeader}
              onChange={(e) => setAuthHeader(e.target.value)}
              placeholder="Auth header (default: Authorization)"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <input
              type="password"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              placeholder="Optional Bearer / API token"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
          </div>
          <input
            value={allowedToolsText}
            onChange={(e) => setAllowedToolsText(e.target.value)}
            placeholder="Optional read-only tool allowlist (comma-separated; blank = allow all discovered)"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={busy || !name.trim() || !serverUrl.trim()}
            onClick={() => void handleSaveServer()}
            className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {busy ? "Connecting..." : "Connect & Discover Tools"}
          </button>
        </div>

        <div className="space-y-2">
          {mcpServers.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              No external MCP servers connected yet for this brand.
            </p>
          ) : (
            mcpServers.map((srv) => (
              <div
                key={srv.id}
                className="rounded-lg border border-slate-200 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900">{srv.name}</span>
                    <span className="ml-2 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700">
                      {srv.cached_tools_json.length} tool(s)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSync(srv)}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Sync
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDelete(srv)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete MCP server"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1 truncate text-slate-500">{srv.server_url}</p>
                {srv.last_error && (
                  <p className="mt-1 text-rose-600">Error: {srv.last_error}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
