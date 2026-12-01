import { apiDelete, apiGet, apiPatch, apiPost } from "./api";

export type SalesTenant = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
  currency: string;
  timezone: string;
  brand_summary: string | null;
  link_destinations_json: Record<string, string>;
  policy_config_json: Record<string, unknown>;
  tool_adapter: string;
  tool_base_url: string;
  public_web_url: string;
  autonomy_mode: "copilot" | "selective_auto";
  auto_send_intents_json: string[];
  auto_send_min_confidence: number;
  human_takeover_cooldown_minutes: number;
  model_name: string;
  debounce_seconds: number;
  alert_emails_json: string[];
  email_alerts_enabled: boolean;
  telegram_enabled: boolean;
  telegram_chat_id: string | null;
  n8n_webhook_url: string | null;
  langfuse_configured: boolean;
  meta_configured: boolean;
  brevo_configured: boolean;
  telegram_token_configured: boolean;
};

export type TenantCreatePayload = {
  name: string;
  slug: string;
  public_web_url: string;
  brand_summary?: string;
  currency?: string;
  timezone?: string;
  tool_adapter?: "mcp_only" | "knowledge_only" | "swimbuddz_http";
  alert_emails_json?: string[];
};

export type ChannelAccount = {
  id: string;
  tenant_id: string;
  platform: "instagram" | "whatsapp" | "simulator";
  external_account_id: string;
  handle: string | null;
  display_name: string | null;
  has_access_token: boolean;
  api_host: string;
  is_active: boolean;
  created_at: string;
};

export type DraftReply = {
  id: string;
  tenant_id: string;
  conversation_id: string;
  proposed_text: string;
  final_sent_text: string | null;
  intent: string;
  confidence: number;
  reasoning_summary: string | null;
  skills_used_json: Array<{ slug: string; version: number; title?: string }>;
  tools_called_json: Array<{ name: string; arguments?: Record<string, unknown>; result?: unknown }>;
  extracted_facts_json: Record<string, unknown>;
  policy_flags_json: string[];
  approval_status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  owner_edit_reason: string | null;
  outbound_message_id: string | null;
  send_error: string | null;
  langfuse_trace_id: string | null;
  alert_sent_at: string | null;
  created_at: string;
  prospect_external_user_id?: string | null;
  prospect_handle: string | null;
  prospect_name: string | null;
  prospect_stage: string | null;
  prospect_facts: Record<string, unknown>;
  channel_platform: string | null;
  last_inbound_preview: string | null;
  window_expires_at: string | null;
  human_takeover_until: string | null;
};

export type ConversationDetail = {
  id: string;
  status: string;
  external_thread_id: string;
  last_inbound_at: string | null;
  window_expires_at: string | null;
  human_takeover_until: string | null;
  prospect: {
    id: string;
    platform: string;
    external_user_id: string;
    handle: string | null;
    display_name: string | null;
    phone: string | null;
    email: string | null;
    stage: string;
    facts_json: Record<string, unknown>;
  };
  messages: Array<{
    id: string;
    direction: string;
    sender_type: string;
    text: string | null;
    media_type: string | null;
    media_url: string | null;
    transcript_text: string | null;
    created_at: string;
  }>;
  drafts: DraftReply[];
};

export type SkillVersion = {
  id: string;
  skill_id: string;
  version: number;
  status: string;
  markdown_body: string;
  change_summary: string | null;
  created_by: string | null;
  created_at: string;
};

export type Skill = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  always_include: boolean;
  trigger_intents_json: string[];
  active_version_id: string | null;
  active_version: SkillVersion | null;
  versions: SkillVersion[];
};

export type EvalCase = {
  id: string;
  title: string;
  category: string;
  prospect_message: string;
  context_facts_json: Record<string, unknown>;
  expected_behaviors_json: string[];
  forbidden_behaviors_json: string[];
  reference_reply: string | null;
  is_active: boolean;
  created_at: string;
};

export type EvalRun = {
  id: string;
  status: string;
  model_name: string;
  skill_versions_json: Array<{ slug: string; version: number }>;
  total_cases: number;
  passed_cases: number;
  pass_rate: number;
  results_json: Array<{
    case_id: string;
    title: string;
    category: string;
    passed: boolean;
    intent: string;
    confidence: number;
    fatal_flags: string[];
    advisory_flags: string[];
    proposed_text: string;
    reference_reply: string | null;
  }>;
  created_by: string | null;
  created_at: string;
  completed_at: string | null;
};

export type KnowledgeDoc = {
  id: string;
  tenant_id: string;
  title: string;
  category: string;
  source_type: string;
  source_url: string | null;
  content_markdown: string;
  chunk_count: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type KnowledgeSearchHit = {
  doc_id: string;
  title: string;
  category: string;
  heading: string | null;
  source_url: string | null;
  excerpt: string;
  score: number;
};

export type McpServer = {
  id: string;
  tenant_id: string;
  name: string;
  server_url: string;
  auth_header_name: string;
  has_auth_token: boolean;
  allowed_tools_json: string[];
  cached_tools_json: Array<{
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  }>;
  last_synced_at: string | null;
  last_error: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ResolvedTool = {
  name: string;
  description: string;
  source: "builtin" | "swimbuddz_http" | "mcp" | string;
  server_name: string | null;
  parameters: Record<string, unknown>;
};

const BASE = "/api/v1/sales-agent/admin";

let activeTenantId: string | null = null;

export function setActiveSalesTenantId(tenantId: string | null) {
  activeTenantId = tenantId;
}

export function getActiveSalesTenantId(): string | null {
  return activeTenantId;
}

function tenantOpts() {
  const headers: Record<string, string> = {};
  if (activeTenantId) {
    headers["X-Sales-Agent-Tenant-Id"] = activeTenantId;
  }
  return { auth: true, headers };
}

export const salesAgentApi = {
  listTenants: () => apiGet<SalesTenant[]>(`${BASE}/tenants`, { auth: true }),
  createTenant: (payload: TenantCreatePayload) =>
    apiPost<SalesTenant>(`${BASE}/tenants`, payload, { auth: true }),

  getTenant: () => apiGet<SalesTenant>(`${BASE}/tenant`, tenantOpts()),
  updateTenant: (payload: Partial<SalesTenant>) =>
    apiPatch<SalesTenant>(`${BASE}/tenant`, payload, tenantOpts()),

  listChannels: () => apiGet<ChannelAccount[]>(`${BASE}/channels`, tenantOpts()),
  upsertChannel: (payload: {
    platform: "instagram" | "whatsapp" | "simulator";
    external_account_id: string;
    handle?: string;
    display_name?: string;
    access_token?: string;
    api_host?: string;
    is_active?: boolean;
  }) => apiPost<ChannelAccount>(`${BASE}/channels`, payload, tenantOpts()),

  listDrafts: (status?: string) =>
    apiGet<DraftReply[]>(
      `${BASE}/drafts${status ? `?approval_status=${encodeURIComponent(status)}` : ""}`,
      tenantOpts()
    ),
  getConversation: (conversationId: string) =>
    apiGet<ConversationDetail>(`${BASE}/conversations/${conversationId}`, tenantOpts()),
  resumeConversationAi: (conversationId: string) =>
    apiPost<ConversationDetail>(`${BASE}/conversations/${conversationId}/resume`, {}, tenantOpts()),
  approveDraft: (
    draftId: string,
    payload: {
      edited_text?: string;
      owner_edit_reason?: string;
      promote_to_eval?: boolean;
      eval_title?: string;
    }
  ) => apiPost<DraftReply>(`${BASE}/drafts/${draftId}/approve`, payload, tenantOpts()),
  rejectDraft: (draftId: string, payload: { reason?: string; pause_ai_minutes?: number }) =>
    apiPost<DraftReply>(`${BASE}/drafts/${draftId}/reject`, payload, tenantOpts()),

  simulateTurn: (payload: {
    prospect_handle: string;
    prospect_name: string;
    message_text: string;
    media_type?: string;
  }) => apiPost<DraftReply>(`${BASE}/simulate`, payload, tenantOpts()),

  listSkills: () => apiGet<Skill[]>(`${BASE}/skills`, tenantOpts()),
  createSkillVersion: (
    skillId: string,
    payload: { markdown_body: string; change_summary?: string; activate_immediately?: boolean }
  ) => apiPost<SkillVersion>(`${BASE}/skills/${skillId}/versions`, payload, tenantOpts()),
  activateSkillVersion: (skillId: string, versionId: string) =>
    apiPost<SkillVersion>(
      `${BASE}/skills/${skillId}/versions/${versionId}/activate`,
      {},
      tenantOpts()
    ),

  listEvalCases: () => apiGet<EvalCase[]>(`${BASE}/evals/cases`, tenantOpts()),
  listEvalRuns: () => apiGet<EvalRun[]>(`${BASE}/evals/runs`, tenantOpts()),
  runEvals: () => apiPost<EvalRun>(`${BASE}/evals/run`, {}, tenantOpts()),

  // Layer 1: Knowledge Base
  listKnowledge: (category?: string) =>
    apiGet<KnowledgeDoc[]>(
      `${BASE}/knowledge${category && category !== "all" ? `?category=${encodeURIComponent(category)}` : ""}`,
      tenantOpts()
    ),
  createKnowledge: (payload: { title: string; category: string; content_markdown: string }) =>
    apiPost<KnowledgeDoc>(`${BASE}/knowledge`, payload, tenantOpts()),
  importKnowledgeUrl: (payload: { url: string; title?: string; category?: string }) =>
    apiPost<KnowledgeDoc>(`${BASE}/knowledge/import-url`, payload, tenantOpts()),
  updateKnowledge: (
    docId: string,
    payload: { title?: string; category?: string; content_markdown?: string; is_active?: boolean }
  ) => apiPatch<KnowledgeDoc>(`${BASE}/knowledge/${docId}`, payload, tenantOpts()),
  deleteKnowledge: (docId: string) =>
    apiDelete<{ deleted: boolean }>(`${BASE}/knowledge/${docId}`, tenantOpts()),
  searchKnowledge: (payload: { query: string; category?: string; limit?: number }) =>
    apiPost<KnowledgeSearchHit[]>(`${BASE}/knowledge/search`, payload, tenantOpts()),

  // Layer 2: Tools & Universal MCP Servers
  listResolvedTools: () => apiGet<ResolvedTool[]>(`${BASE}/tools`, tenantOpts()),
  listMcpServers: () => apiGet<McpServer[]>(`${BASE}/mcp-servers`, tenantOpts()),
  upsertMcpServer: (payload: {
    name: string;
    server_url: string;
    auth_header_name?: string;
    auth_token?: string;
    allowed_tools_json?: string[];
    is_active?: boolean;
  }) => apiPost<McpServer>(`${BASE}/mcp-servers`, payload, tenantOpts()),
  syncMcpServer: (serverId: string) =>
    apiPost<McpServer>(`${BASE}/mcp-servers/${serverId}/sync`, {}, tenantOpts()),
  deleteMcpServer: (serverId: string) =>
    apiDelete<{ deleted: boolean }>(`${BASE}/mcp-servers/${serverId}`, tenantOpts()),
};
