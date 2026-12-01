import { safeReturnPath } from "./returnPath";

export type CachedPaymentIntent = {
  reference: string;
  checkout_url?: string | null;
  purpose?: string | null;
  created_at?: string | null;
  member_key?: string | null;
  saved_at?: number;
};

const PAYMENT_INTENT_CACHE_KEY = "swimbuddz:payment:last_intent";
const PAYMENT_INTENT_MAX_AGE_MS = 1000 * 60 * 60 * 6;
const MEMBERSHIP_RETURN_PATH_KEY = "swimbuddz:membership-return-to";
const COMMUNITY_WELCOME_KEY = "swimbuddz:community-activated-welcome";

export function markCommunityActivatedWelcome() {
  try {
    window.sessionStorage.setItem(COMMUNITY_WELCOME_KEY, "1");
  } catch {
    // Ignore private browsing storage restrictions.
  }
}

export function consumeCommunityActivatedWelcome(): boolean {
  try {
    const present = window.sessionStorage.getItem(COMMUNITY_WELCOME_KEY) === "1";
    if (present) window.sessionStorage.removeItem(COMMUNITY_WELCOME_KEY);
    return present;
  } catch {
    return false;
  }
}

export function saveMembershipReturnPath(path: string | null) {
  try {
    const safePath = safeReturnPath(path);
    if (safePath) window.sessionStorage.setItem(MEMBERSHIP_RETURN_PATH_KEY, safePath);
    else window.sessionStorage.removeItem(MEMBERSHIP_RETURN_PATH_KEY);
  } catch {
    // The payment can still return to its default destination.
  }
}

export function takeMembershipReturnPath(): string | null {
  try {
    const path = window.sessionStorage.getItem(MEMBERSHIP_RETURN_PATH_KEY);
    window.sessionStorage.removeItem(MEMBERSHIP_RETURN_PATH_KEY);
    return safeReturnPath(path);
  } catch {
    return null;
  }
}

export function savePaymentIntentCache(
  intent: CachedPaymentIntent,
  memberKey?: string,
) {
  if (typeof window === "undefined") return;
  if (!intent.reference) return;
  const payload: CachedPaymentIntent = {
    reference: intent.reference,
    checkout_url: intent.checkout_url ?? null,
    purpose: intent.purpose ?? null,
    created_at: intent.created_at ?? null,
    member_key: memberKey ?? null,
    saved_at: Date.now(),
  };
  try {
    window.localStorage.setItem(
      PAYMENT_INTENT_CACHE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    // Ignore localStorage failures.
  }
}

export function loadPaymentIntentCache(
  memberKey?: string,
  maxAgeMs = PAYMENT_INTENT_MAX_AGE_MS,
): CachedPaymentIntent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PAYMENT_INTENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPaymentIntent;
    if (memberKey) {
      if (!parsed.member_key || parsed.member_key !== memberKey) return null;
    }
    const savedAt = Number(parsed?.saved_at);
    if (!Number.isFinite(savedAt)) return null;
    if (Date.now() - savedAt > maxAgeMs) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPaymentIntentCache() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PAYMENT_INTENT_CACHE_KEY);
  } catch {
    // Ignore localStorage failures.
  }
}
