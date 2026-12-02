"use client";

import {
  salesAgentApi,
  setActiveSalesTenantId,
  type ChannelAccount,
  type ConversationDetail,
  type DraftReply,
  type EvalCase,
  type EvalRun,
  type KnowledgeDoc,
  type McpServer,
  type ResolvedTool,
  type SalesTenant,
  type Skill,
} from "@/lib/salesAgent";
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  Database,
  FlaskConical,
  Mail,
  MessageSquare,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { KnowledgeBaseTab } from "./KnowledgeBaseTab";
import { NewBrandModal } from "./NewBrandModal";
import { ToolsAndMcpTab } from "./ToolsAndMcpTab";

type TabId = "inbox" | "knowledge" | "tools" | "skills" | "evals" | "settings";

export default function AdminSalesAgentPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading Sales Copilot...</div>}>
      <AdminSalesAgentContent />
    </Suspense>
  );
}

function AdminSalesAgentContent() {
  const searchParams = useSearchParams();
  const initialDraftId = searchParams.get("draft");

  const [tab, setTab] = useState<TabId>("inbox");
  const [tenants, setTenants] = useState<SalesTenant[]>([]);
  const [tenant, setTenant] = useState<SalesTenant | null>(null);
  const [newBrandOpen, setNewBrandOpen] = useState(false);
  const [drafts, setDrafts] = useState<DraftReply[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(initialDraftId);
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [editedText, setEditedText] = useState<string>("");
  const [editReason, setEditReason] = useState<string>("");
  const [promoteToEval, setPromoteToEval] = useState<boolean>(false);

  const [knowledgeDocs, setKnowledgeDocs] = useState<KnowledgeDoc[]>([]);
  const [resolvedTools, setResolvedTools] = useState<ResolvedTool[]>([]);
  const [mcpServers, setMcpServers] = useState<McpServer[]>([]);

  const [skills, setSkills] = useState<Skill[]>([]);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [skillDraftBody, setSkillDraftBody] = useState<string>("");
  const [skillChangeNote, setSkillChangeNote] = useState<string>("");

  const [channels, setChannels] = useState<ChannelAccount[]>([]);
  const [evalCases, setEvalCases] = useState<EvalCase[]>([]);
  const [evalRuns, setEvalRuns] = useState<EvalRun[]>([]);

  // Simulator inputs
  const [simHandle, setSimHandle] = useState("@lagos_swimmer");
  const [simName, setSimName] = useState("Lagos Prospect");
  const [simMessage, setSimMessage] = useState("");
  const [simBusy, setSimBusy] = useState(false);

  // Settings form state
  const [brandSummaryText, setBrandSummaryText] = useState("");
  const [currencyText, setCurrencyText] = useState("NGN");
  const [timezoneText, setTimezoneText] = useState("Africa/Lagos");
  const [customForbiddenText, setCustomForbiddenText] = useState("");
  const [alertEmailsText, setAlertEmailsText] = useState("");
  const [n8nWebhookUrl, setN8nWebhookUrl] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");

  // Channel form state
  const [igAccountId, setIgAccountId] = useState("");
  const [igHandle, setIgHandle] = useState("@swimbuddz");
  const [igAccessToken, setIgAccessToken] = useState("");
  const [igApiHost, setIgApiHost] = useState("graph.facebook.com");

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const selectedDraft = useMemo(
    () => drafts.find((d) => d.id === selectedDraftId) || drafts[0] || null,
    [drafts, selectedDraftId]
  );

  const selectedSkill = useMemo(
    () => skills.find((s) => s.id === selectedSkillId) || skills[0] || null,
    [skills, selectedSkillId]
  );

  const syncTenantForm = (t: SalesTenant) => {
    setTenant(t);
    setBrandSummaryText(t.brand_summary || "");
    setCurrencyText(t.currency || "NGN");
    setTimezoneText(t.timezone || "Africa/Lagos");
    const forbidden = Array.isArray(t.policy_config_json?.custom_forbidden_patterns)
      ? (t.policy_config_json.custom_forbidden_patterns as string[])
      : [];
    setCustomForbiddenText(forbidden.join("\n"));
    setAlertEmailsText((t.alert_emails_json || []).join(", "));
    setN8nWebhookUrl(t.n8n_webhook_url || "");
    setTelegramChatId(t.telegram_chat_id || "");
  };

  const loadCore = useCallback(async () => {
    setLoading(true);
    try {
      const [allTenants, t, d] = await Promise.all([
        salesAgentApi.listTenants(),
        salesAgentApi.getTenant(),
        salesAgentApi.listDrafts(statusFilter),
      ]);
      setTenants(allTenants);
      syncTenantForm(t);
      setDrafts(d);
      if (d.length > 0 && (!selectedDraftId || !d.some((x) => x.id === selectedDraftId))) {
        setSelectedDraftId(initialDraftId && d.some((x) => x.id === initialDraftId) ? initialDraftId : d[0].id);
      } else if (d.length === 0) {
        setSelectedDraftId(null);
      }
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to load Sales Copilot data.",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, initialDraftId, selectedDraftId]);

  useEffect(() => {
    void loadCore();
  }, [statusFilter]);

  useEffect(() => {
    if (!selectedDraft) {
      setConversation(null);
      setEditedText("");
      return;
    }
    setEditedText(selectedDraft.final_sent_text || selectedDraft.proposed_text);
    setEditReason("");
    setPromoteToEval(false);
    void salesAgentApi
      .getConversation(selectedDraft.conversation_id)
      .then(setConversation)
      .catch(() => setConversation(null));
  }, [selectedDraft?.id]);

  const loadSecondaryTab = useCallback(async (nextTab: TabId) => {
    setTab(nextTab);
    try {
      if (nextTab === "knowledge") {
        const docs = await salesAgentApi.listKnowledge();
        setKnowledgeDocs(docs);
      } else if (nextTab === "tools") {
        const [tools, srvs] = await Promise.all([
          salesAgentApi.listResolvedTools(),
          salesAgentApi.listMcpServers(),
        ]);
        setResolvedTools(tools);
        setMcpServers(srvs);
      } else if (nextTab === "skills") {
        const list = await salesAgentApi.listSkills();
        setSkills(list);
        if (list.length > 0) {
          const first = list[0];
          setSelectedSkillId(first.id);
          setSkillDraftBody(first.active_version?.markdown_body || "");
        }
      } else if (nextTab === "evals") {
        const [cases, runs] = await Promise.all([
          salesAgentApi.listEvalCases(),
          salesAgentApi.listEvalRuns(),
        ]);
        setEvalCases(cases);
        setEvalRuns(runs);
      } else if (nextTab === "settings") {
        const ch = await salesAgentApi.listChannels();
        setChannels(ch);
      }
    } catch (err) {
      setFeedback({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to load tab data.",
      });
    }
  }, []);

  const handleSwitchTenant = async (nextTenantId: string) => {
    setActiveSalesTenantId(nextTenantId);
    setSelectedDraftId(null);
    setConversation(null);
    setFeedback(null);
    await loadCore();
    if (tab !== "inbox") {
      await loadSecondaryTab(tab);
    }
  };

  const handleToggleAutonomy = async (mode: "copilot" | "selective_auto") => {
    if (!tenant) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      const updated = await salesAgentApi.updateTenant({ autonomy_mode: mode });
      setTenant(updated);
      setFeedback({
        kind: "ok",
        text:
          mode === "copilot"
            ? "Switched to Copilot Mode (100% owner review required before sending)."
            : "Switched to Selective Auto-Send (allowlisted clean intents send automatically; flagged/risky drafts still wait for you).",
      });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Update failed." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedDraft) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      const res = await salesAgentApi.approveDraft(selectedDraft.id, {
        edited_text: editedText,
        owner_edit_reason: editReason.trim() || undefined,
        promote_to_eval: promoteToEval,
      });
      setFeedback({
        kind: res.approval_status === "send_failed" ? "err" : "ok",
        text:
          res.approval_status === "send_failed"
            ? `Approved but channel dispatch failed: ${res.send_error}`
            : `Reply sent (${res.approval_status})${promoteToEval ? " & saved as golden eval case" : ""}.`,
      });
      await loadCore();
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Approval failed." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleResumeAi = async (conversationId: string) => {
    setBusyAction(true);
    setFeedback(null);
    try {
      const updated = await salesAgentApi.resumeConversationAi(conversationId);
      setConversation(updated);
      await loadCore();
      setFeedback({
        kind: "ok",
        text: "AI resumed on this thread. Any queued inbound messages will be drafted shortly.",
      });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Failed to resume AI." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleReject = async (pauseMinutes?: number) => {
    if (!selectedDraft) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      await salesAgentApi.rejectDraft(selectedDraft.id, {
        reason: editReason.trim() || "Rejected by owner",
        pause_ai_minutes: pauseMinutes,
      });
      setFeedback({
        kind: "ok",
        text: pauseMinutes
          ? `Draft rejected and AI paused on this thread for ${pauseMinutes} mins.`
          : "Draft rejected (nothing sent).",
      });
      await loadCore();
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Reject failed." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSimulate = async () => {
    if (!simMessage.trim()) return;
    setSimBusy(true);
    setFeedback(null);
    try {
      const created = await salesAgentApi.simulateTurn({
        prospect_handle: simHandle.trim() || "@test_prospect",
        prospect_name: simName.trim() || "Test Prospect",
        message_text: simMessage.trim(),
      });
      setSimMessage("");
      setStatusFilter("pending");
      setSelectedDraftId(created.id);
      await loadCore();
      setFeedback({
        kind: "ok",
        text: `Simulated turn generated draft (${created.intent}, ${Math.round(created.confidence * 100)}%).`,
      });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Simulation failed." });
    } finally {
      setSimBusy(false);
    }
  };

  const handleSaveSkillVersion = async (activateImmediately: boolean) => {
    if (!selectedSkill || !skillDraftBody.trim()) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      await salesAgentApi.createSkillVersion(selectedSkill.id, {
        markdown_body: skillDraftBody,
        change_summary: skillChangeNote.trim() || "Updated in Copilot dashboard",
        activate_immediately: activateImmediately,
      });
      setSkillChangeNote("");
      const refreshed = await salesAgentApi.listSkills();
      setSkills(refreshed);
      setFeedback({
        kind: "ok",
        text: activateImmediately
          ? `Saved and activated new version of ${selectedSkill.slug}.`
          : `Saved draft version of ${selectedSkill.slug} (run Evals before activating).`,
      });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Skill save failed." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleRunEvals = async () => {
    setBusyAction(true);
    setFeedback(null);
    try {
      const run = await salesAgentApi.runEvals();
      setEvalRuns((prev) => [run, ...prev]);
      setFeedback({
        kind: "ok",
        text: `Eval run complete: ${run.passed_cases}/${run.total_cases} passed (${run.pass_rate}%).`,
      });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Eval run failed." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!tenant) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      const emails = alertEmailsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const customForbidden = customForbiddenText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await salesAgentApi.updateTenant({
        brand_summary: brandSummaryText.trim() || null,
        currency: currencyText.trim().toUpperCase() || "NGN",
        timezone: timezoneText.trim() || "Africa/Lagos",
        policy_config_json: {
          ...(tenant.policy_config_json || {}),
          custom_forbidden_patterns: customForbidden,
        },
        alert_emails_json: emails,
        n8n_webhook_url: n8nWebhookUrl.trim() || null,
        telegram_chat_id: telegramChatId.trim() || null,
      });
      syncTenantForm(updated);
      setFeedback({ kind: "ok", text: "Saved brand identity, guardrails, and integration settings." });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Save failed." });
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddInstagramChannel = async () => {
    if (!igAccountId.trim()) return;
    setBusyAction(true);
    setFeedback(null);
    try {
      await salesAgentApi.upsertChannel({
        platform: "instagram",
        external_account_id: igAccountId.trim(),
        handle: igHandle.trim() || "@swimbuddz",
        display_name: "SwimBuddz Instagram",
        access_token: igAccessToken.trim() || undefined,
        api_host: igApiHost,
        is_active: true,
      });
      setIgAccessToken("");
      const ch = await salesAgentApi.listChannels();
      setChannels(ch);
      setFeedback({ kind: "ok", text: "Instagram channel saved and linked to Tenant #1." });
    } catch (err) {
      setFeedback({ kind: "err", text: err instanceof Error ? err.message : "Channel save failed." });
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Autonomy Dial */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Bot className="h-5 w-5 text-cyan-600" />
            <h1 className="text-xl font-bold text-slate-900">
              Sales Copilot Harness
            </h1>
            {tenants.length > 0 && tenant && (
              <select
                value={tenant.id}
                onChange={(e) => void handleSwitchTenant(e.target.value)}
                aria-label="Active Brand Tenant"
                className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.slug} · {t.currency})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setNewBrandOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 hover:bg-cyan-100"
            >
              <Plus className="h-3.5 w-3.5" />
              New Brand
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Review, edit, and approve AI sales drafts before they hit Instagram DMs. Every edit builds your golden eval dataset.
          </p>
          {tenant && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  tenant.email_alerts_enabled && tenant.brevo_configured
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                <Mail className="h-3 w-3" />
                Email Alerts: {tenant.email_alerts_enabled ? "Active" : "Off"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  tenant.telegram_enabled
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                Telegram: {tenant.telegram_enabled ? "Active" : "Dormant (Wired)"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  tenant.langfuse_configured
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                Langfuse: {tenant.langfuse_configured ? "Connected" : "Awaiting Keys"}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${
                  tenant.meta_configured
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                Meta Webhook: {tenant.meta_configured ? "Ready" : "Awaiting Keys"}
              </span>
            </div>
          )}
        </div>

        {/* Autonomy Mode Toggle */}
        {tenant && (
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Autonomy Mode
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => handleToggleAutonomy("copilot")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  tenant.autonomy_mode === "copilot"
                    ? "bg-cyan-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Copilot (Approve All)
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => handleToggleAutonomy("selective_auto")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  tenant.autonomy_mode === "selective_auto"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Selective Auto-Send
              </button>
            </div>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.kind === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {(
          [
            { id: "inbox", label: "Copilot Inbox", icon: MessageSquare },
            { id: "knowledge", label: "Knowledge Base", icon: Database },
            { id: "tools", label: "Tools & MCP", icon: Plug },
            { id: "skills", label: "Skills (SKILL.md)", icon: BookOpen },
            { id: "evals", label: "Eval Suite", icon: FlaskConical },
            { id: "settings", label: "Channels, Guardrails & n8n", icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => void loadSecondaryTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                tab === item.id
                  ? "bg-cyan-50 text-cyan-800 ring-1 ring-cyan-200"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: COPILOT INBOX */}
      {tab === "inbox" && (
        <div className="space-y-4">
          {/* Quick Simulator Bar */}
          <div className="rounded-xl border border-dashed border-cyan-300 bg-cyan-50/40 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-cyan-800">
              <Sparkles className="h-3.5 w-3.5" />
              Test Simulator (Try real Lagos IG DMs right now before Meta App Review)
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
              <input
                value={simHandle}
                onChange={(e) => setSimHandle(e.target.value)}
                placeholder="@handle"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2"
              />
              <input
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                placeholder="Name"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-2"
              />
              <input
                value={simMessage}
                onChange={(e) => setSimMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleSimulate();
                }}
                placeholder='e.g. "I live in VI, how much for beginner lessons? Can it be 1 month?"'
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm md:col-span-6"
              />
              <button
                type="button"
                disabled={simBusy || !simMessage.trim()}
                onClick={() => void handleSimulate()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50 md:col-span-2"
              >
                <Play className="h-4 w-4" />
                {simBusy ? "Drafting..." : "Simulate DM"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left Queue */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium"
                >
                  <option value="pending">Pending Approval</option>
                  <option value="send_failed">Send Failed (Retry)</option>
                  <option value="all">All Drafts</option>
                  <option value="approved">Approved</option>
                  <option value="edited_and_approved">Edited &amp; Approved</option>
                  <option value="auto_sent">Auto-Sent</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button
                  type="button"
                  onClick={() => void loadCore()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
              </div>

              {loading ? (
                <p className="py-8 text-center text-sm text-slate-500">Loading drafts...</p>
              ) : drafts.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No drafts in this queue. Use the simulator above or wait for an inbound IG DM.
                </p>
              ) : (
                <div className="space-y-2">
                  {drafts.map((d) => {
                    const active = selectedDraft?.id === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDraftId(d.id)}
                        className={`w-full rounded-lg border p-3 text-left transition ${
                          active
                            ? "border-cyan-500 bg-cyan-50/50"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {d.prospect_name ||
                                d.prospect_handle ||
                                (d.prospect_external_user_id
                                  ? `IG #${d.prospect_external_user_id.slice(-6)}`
                                  : "Prospect")}
                            </span>
                            {d.prospect_name && d.prospect_handle && (
                              <span className="block truncate text-[11px] text-slate-500">
                                {d.prospect_handle}
                              </span>
                            )}
                          </div>
                          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {d.intent}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {d.last_inbound_preview || d.proposed_text}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                            {d.approval_status}
                          </span>
                          <span className="text-slate-500">
                            {Math.round(d.confidence * 100)}% conf
                          </span>
                          <span className="text-slate-400">
                            · {new Date(d.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          {d.policy_flags_json.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                              <AlertTriangle className="h-3 w-3" />
                              {d.policy_flags_json.length} flag(s)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Draft Review & Thread */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
              {!selectedDraft ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  Select a draft on the left to inspect thread history, skills, policy checks, and approve.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {conversation?.prospect.display_name ||
                          selectedDraft.prospect_name ||
                          conversation?.prospect.handle ||
                          selectedDraft.prospect_handle ||
                          (conversation?.prospect.external_user_id
                            ? `IG #${conversation.prospect.external_user_id}`
                            : "Prospect")}{" "}
                        {(conversation?.prospect.handle || selectedDraft.prospect_handle) &&
                          (conversation?.prospect.display_name || selectedDraft.prospect_name) && (
                            <span className="text-sm font-medium text-cyan-700">
                              {conversation?.prospect.handle || selectedDraft.prospect_handle}
                            </span>
                          )}{" "}
                        <span className="text-sm font-normal text-slate-500">
                          ({selectedDraft.channel_platform || "instagram"} · stage:{" "}
                          {selectedDraft.prospect_stage || "new"})
                        </span>
                      </h2>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        {Object.entries(selectedDraft.prospect_facts || {}).map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700"
                          >
                            {k}: <strong>{String(v)}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                    {selectedDraft.langfuse_trace_id && (
                      <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                        Langfuse: {selectedDraft.langfuse_trace_id.slice(0, 14)}…
                      </span>
                    )}
                  </div>

                  {/* Send Error Alert (Retryable) */}
                  {selectedDraft.approval_status === "send_failed" && selectedDraft.send_error && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                      <div className="font-semibold">Previous Send Failed (you can edit &amp; retry)</div>
                      <p className="mt-1">{selectedDraft.send_error}</p>
                    </div>
                  )}

                  {/* Policy Flags */}
                  {selectedDraft.policy_flags_json.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <div className="mb-1 flex items-center gap-1.5 font-semibold">
                        <ShieldAlert className="h-4 w-4 text-amber-700" />
                        Deterministic Policy Gate Flags (Auto-send blocked)
                      </div>
                      <ul className="list-disc pl-5">
                        {selectedDraft.policy_flags_json.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Human Takeover Banner */}
                  {conversation?.human_takeover_until &&
                    new Date(conversation.human_takeover_until).getTime() > Date.now() && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        <span>
                          AI paused (human takeover) until{" "}
                          <strong>
                            {new Date(conversation.human_takeover_until).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </strong>
                          .
                        </span>
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() => void handleResumeAi(conversation.id)}
                          className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                        >
                          Resume AI Now
                        </button>
                      </div>
                    )}

                  {/* Conversation History */}
                  <div className="max-h-60 space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3">
                    {(conversation?.messages || []).map((m) => {
                      const senderLabel =
                        m.direction === "inbound"
                          ? conversation?.prospect.handle ||
                            conversation?.prospect.display_name ||
                            "Prospect"
                          : m.sender_type === "human_owner"
                            ? "Owner"
                            : "SwimBuddz AI";
                      const timeLabel = m.created_at
                        ? new Date(m.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "";
                      return (
                        <div
                          key={m.id}
                          className={`flex ${
                            m.direction === "outbound" ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                              m.direction === "outbound"
                                ? "bg-cyan-600 text-white"
                                : "border border-slate-200 bg-white text-slate-800"
                            }`}
                          >
                            <div className="mb-0.5 flex items-center justify-between gap-3 text-[10px] opacity-75">
                              <span>{senderLabel}</span>
                              {timeLabel && <span>{timeLabel}</span>}
                            </div>
                            <p className="whitespace-pre-wrap">{m.text || `[${m.media_type}]`}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Skills & Tools Used */}
                  <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                    <span>
                      <strong>Skills:</strong>{" "}
                      {selectedDraft.skills_used_json
                        .map((s) => `${s.slug}@v${s.version}`)
                        .join(", ") || "none"}
                    </span>
                    <span>·</span>
                    <span>
                      <strong>Tools:</strong>{" "}
                      {selectedDraft.tools_called_json.map((t) => t.name).join(", ") || "none"}
                    </span>
                  </div>

                  {/* Draft Editor */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Proposed Reply (Edit freely before sending)
                      </label>
                      <span
                        className={`text-[11px] font-medium ${
                          editedText.length > 950 ? "text-amber-700" : "text-slate-400"
                        }`}
                      >
                        {editedText.length} chars
                        {editedText.length > 950 ? " · auto-splits into multiple IG DMs" : " / 1,000"}
                      </span>
                    </div>
                    <textarea
                      rows={5}
                      value={editedText}
                      onChange={(e) => setEditedText(e.target.value)}
                      disabled={
                        selectedDraft.approval_status !== "pending" &&
                        selectedDraft.approval_status !== "send_failed"
                      }
                      className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-cyan-500 focus:outline-none disabled:bg-slate-50"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        value={editReason}
                        onChange={(e) => setEditReason(e.target.value)}
                        placeholder="Optional 1-line note: why I edited / rejected this"
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                      <label className="flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={promoteToEval}
                          onChange={(e) => setPromoteToEval(e.target.checked)}
                        />
                        Promote this interaction into Golden Eval Suite
                      </label>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {(selectedDraft.approval_status === "pending" ||
                    selectedDraft.approval_status === "send_failed") && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        disabled={busyAction || !editedText.trim()}
                        onClick={() => void handleApprove()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" />
                        {editedText.trim() !== selectedDraft.proposed_text.trim()
                          ? "Edit & Send"
                          : "Approve & Send"}
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleReject()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => void handleReject(120)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Reject &amp; Pause AI (2h Takeover)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: KNOWLEDGE BASE (LAYER 1) */}
      {tab === "knowledge" && (
        <KnowledgeBaseTab
          docs={knowledgeDocs}
          onRefresh={async () => {
            const docs = await salesAgentApi.listKnowledge();
            setKnowledgeDocs(docs);
          }}
          onFeedback={setFeedback}
        />
      )}

      {/* TAB: TOOLS & UNIVERSAL MCP SERVERS (LAYER 2) */}
      {tab === "tools" && (
        <ToolsAndMcpTab
          tools={resolvedTools}
          mcpServers={mcpServers}
          onRefresh={async () => {
            const [tools, srvs] = await Promise.all([
              salesAgentApi.listResolvedTools(),
              salesAgentApi.listMcpServers(),
            ]);
            setResolvedTools(tools);
            setMcpServers(srvs);
          }}
          onFeedback={setFeedback}
        />
      )}

      {/* TAB 2: VERSIONED SKILLS */}
      {tab === "skills" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4">
            <h2 className="text-sm font-bold text-slate-900">Modular Skills (`SKILL.md`)</h2>
            {skills.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedSkillId(s.id);
                  setSkillDraftBody(s.active_version?.markdown_body || "");
                }}
                className={`w-full rounded-lg border p-3 text-left ${
                  selectedSkill?.id === s.id
                    ? "border-cyan-500 bg-cyan-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">{s.slug}</span>
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    v{s.active_version?.version ?? 0}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{s.title}</p>
              </button>
            ))}
          </div>
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
            {selectedSkill && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{selectedSkill.title}</h3>
                    <p className="text-xs text-slate-500">
                      Production never auto-mutates skills. Save a new version, run Evals, then promote.
                    </p>
                  </div>
                </div>
                <textarea
                  rows={14}
                  value={skillDraftBody}
                  onChange={(e) => setSkillDraftBody(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
                />
                <input
                  value={skillChangeNote}
                  onChange={(e) => setSkillChangeNote(e.target.value)}
                  placeholder="Change summary (e.g. Clarify Island vs Mainland objection response)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleSaveSkillVersion(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Save Draft Version
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleSaveSkillVersion(true)}
                    className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
                  >
                    Save &amp; Promote Active
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: EVAL SUITE */}
      {tab === "evals" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Offline Golden Eval Suite ({evalCases.length} cases)
              </h2>
              <p className="text-xs text-slate-600">
                Tests active skills against real Lagos SwimBuddz objections &amp; policy gates before promoting changes.
              </p>
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleRunEvals()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {busyAction ? "Running..." : "Run Eval Suite"}
            </button>
          </div>

          {evalRuns.length > 0 && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-bold text-slate-900">
                Latest Run: {evalRuns[0].passed_cases}/{evalRuns[0].total_cases} passed (
                {evalRuns[0].pass_rate}%)
              </h3>
              <div className="space-y-2">
                {evalRuns[0].results_json.map((r) => (
                  <div
                    key={r.case_id}
                    className="rounded-lg border border-slate-200 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{r.title}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                          r.passed
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {r.passed ? "PASS" : "FAIL"}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{r.proposed_text}</p>
                    {r.fatal_flags.length > 0 && (
                      <p className="mt-1 font-medium text-rose-700">
                        Violations: {r.fatal_flags.join(", ")}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CHANNELS, n8n & ALERTS */}
      {tab === "settings" && tenant && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Brand Identity, Guardrails &amp; n8n Webhook
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Brand Summary (system identity for {tenant.name})
              </label>
              <textarea
                rows={2}
                value={brandSummaryText}
                onChange={(e) => setBrandSummaryText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Currency</label>
                <input
                  value={currencyText}
                  onChange={(e) => setCurrencyText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Timezone</label>
                <input
                  value={timezoneText}
                  onChange={(e) => setTimezoneText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Custom Forbidden Phrases / Regexes (one per line — triggers Policy Gate)
              </label>
              <textarea
                rows={2}
                value={customForbiddenText}
                onChange={(e) => setCustomForbiddenText(e.target.value)}
                placeholder="e.g. guaranteed cure"
                className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Alert Emails (comma-separated — Brevo HTTPS active)
              </label>
              <input
                value={alertEmailsText}
                onChange={(e) => setAlertEmailsText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Self-Hosted n8n Webhook URL (receives signed domain events)
              </label>
              <input
                value={n8nWebhookUrl}
                onChange={(e) => setN8nWebhookUrl(e.target.value)}
                placeholder="https://n8n.swimbuddz.com/webhook/sales-agent-events"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Telegram Chat ID (Dormant — flip SALES_AGENT_TELEGRAM_ENABLED=true when ready)
              </label>
              <input
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="Numeric Telegram chat ID"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => void handleSaveSettings()}
              className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700"
            >
              Save Integration Settings
            </button>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">
              Connect Instagram Business Account
            </h2>
            <p className="text-xs text-slate-600">
              Webhook Callback URL:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5">
                https://api.swimbuddz.com/api/v1/sales-agent/webhooks/meta
              </code>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                value={igAccountId}
                onChange={(e) => setIgAccountId(e.target.value)}
                placeholder="Instagram Account ID (numeric)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={igHandle}
                onChange={(e) => setIgHandle(e.target.value)}
                placeholder="@swimbuddz"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="password"
              value={igAccessToken}
              onChange={(e) => setIgAccessToken(e.target.value)}
              placeholder="Long-lived Meta Access Token (optional if set via env)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={igApiHost}
              onChange={(e) => setIgApiHost(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="graph.facebook.com">graph.facebook.com (Unified / Facebook Login)</option>
              <option value="graph.instagram.com">graph.instagram.com (Instagram Login)</option>
            </select>
            <button
              type="button"
              disabled={busyAction || !igAccountId.trim()}
              onClick={() => void handleAddInstagramChannel()}
              className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
            >
              Save Instagram Channel
            </button>

            <div className="pt-2">
              <div className="mb-1.5 text-xs font-semibold text-slate-600">
                Connected Channels ({channels.length})
              </div>
              <div className="space-y-1.5">
                {channels.map((ch) => (
                  <div
                    key={ch.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{ch.platform}</strong> · {ch.handle || ch.external_account_id}
                    </span>
                    <span className="text-slate-500">{ch.api_host}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <NewBrandModal
        open={newBrandOpen}
        onClose={() => setNewBrandOpen(false)}
        onCreated={async (created) => {
          setFeedback({
            kind: "ok",
            text: `Onboarded "${created.name}" (${created.slug}) — switched workspace! Add Knowledge docs or MCP servers next.`,
          });
          await handleSwitchTenant(created.id);
        }}
        onFeedback={setFeedback}
      />
    </div>
  );
}
