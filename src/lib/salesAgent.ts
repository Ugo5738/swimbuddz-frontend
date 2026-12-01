import { apiGet, apiPatch, apiPost } from "./api";

export type SalesTenant = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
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

const BASE = "/api/v1/sales-agent/admin";

export const salesAgentApi = {
  getTenant: () => apiGet<SalesTenant>(`${BASE}/tenant`, { auth: true }),
  updateTenant: (payload: Partial<SalesTenant>) =>
    apiPatch<SalesTenant>(`${BASE}/tenant`, payload, { auth: true }),

  listChannels: () => apiGet<ChannelAccount[]>(`${BASE}/channels`, { auth: true }),
  upsertChannel: (payload: {
    platform: "instagram" | "whatsapp" | "simulator";
    external_account_id: string;
    handle?: string;
    display_name?: string;
    access_token?: string;
    api_host?: string;
    is_active?: boolean;
  }) => apiPost<ChannelAccount>(`${BASE}/channels`, payload, { auth: true }),

  listDrafts: (status?: string) =>
    apiGet<DraftReply[]>(
      `${BASE}/drafts${status ? `?approval_status=${encodeURIComponent(status)}` : ""}`,
      { auth: true }
    ),
  getConversation: (conversationId: string) =>
    apiGet<ConversationDetail>(`${BASE}/conversations/${conversationId}`, { auth: true }),
  resumeConversationAi: (conversationId: string) =>
    apiPost<ConversationDetail>(`${BASE}/conversations/${conversationId}/resume`, {}, { auth: true }),
  approveDraft: (
    draftId: string,
    payload: {
      edited_text?: string;
      owner_edit_reason?: string;
      promote_to_eval?: boolean;
      eval_title?: string;
    }
  ) => apiPost<DraftReply>(`${BASE}/drafts/${draftId}/approve`, payload, { auth: true }),
  rejectDraft: (draftId: string, payload: { reason?: string; pause_ai_minutes?: number }) =>
    apiPost<DraftReply>(`${BASE}/drafts/${draftId}/reject`, payload, { auth: true }),

  simulateTurn: (payload: {
    prospect_handle: string;
    prospect_name: string;
    message_text: string;
    media_type?: string;
  }) => apiPost<DraftReply>(`${BASE}/simulate`, payload, { auth: true }),

  listSkills: () => apiGet<Skill[]>(`${BASE}/skills`, { auth: true }),
  createSkillVersion: (
    skillId: string,
    payload: { markdown_body: string; change_summary?: string; activate_immediately?: boolean }
  ) => apiPost<SkillVersion>(`${BASE}/skills/${skillId}/versions`, payload, { auth: true }),
  activateSkillVersion: (skillId: string, versionId: string) =>
    apiPost<SkillVersion>(`${BASE}/skills/${skillId}/versions/${versionId}/activate`, {}, { auth: true }),

  listEvalCases: () => apiGet<EvalCase[]>(`${BASE}/evals/cases`, { auth: true }),
  listEvalRuns: () => apiGet<EvalRun[]>(`${BASE}/evals/runs`, { auth: true }),
  runEvals: () => apiPost<EvalRun>(`${BASE}/evals/run`, {}, { auth: true }),
};
