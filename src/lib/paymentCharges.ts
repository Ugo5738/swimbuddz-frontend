import { useEffect, useState } from "react";
import { apiGet, apiPatch, apiPost } from "./api";

export type ChargePolicy = {
  id: string;
  purpose: string;
  payment_method: string | null;
  label: string;
  calculation_mode: "additive" | "gross_up";
  rate_basis_points: number;
  fixed_amount_kobo: number;
  cap_amount_kobo: number | null;
  waive_fixed_below_kobo: number | null;
  is_active: boolean;
};

export type AdditionalChargeLine = {
  policy_id?: string;
  label: string;
  calculation_mode?: "additive" | "gross_up";
  amount_kobo: number;
  rate_basis_points?: number;
  fixed_amount_kobo?: number;
};

export type ChargeEstimateResponse = {
  currency: string;
  subtotal_kobo: number;
  cash_subtotal_kobo: number;
  additional_charges: AdditionalChargeLine[];
  additional_charges_total_kobo: number;
  total_kobo: number;
  paystack_additional_charges_total_kobo: number;
};

export function listChargePolicies(): Promise<ChargePolicy[]> {
  return apiGet<ChargePolicy[]>("/api/v1/payments/charges", { auth: true });
}

export function createChargePolicy(input: Omit<ChargePolicy, "id">): Promise<ChargePolicy> {
  return apiPost<ChargePolicy>("/api/v1/payments/charges", input, { auth: true });
}

export function updateChargePolicy(
  id: string,
  patch: Partial<Omit<ChargePolicy, "id" | "purpose" | "payment_method">>,
): Promise<ChargePolicy> {
  return apiPatch<ChargePolicy>(`/api/v1/payments/charges/${id}`, patch, { auth: true });
}

export function estimateAdditionalCharges(input: {
  purpose: string;
  payment_method: "paystack" | "manual_transfer";
  subtotal_kobo: number;
  bubbles_to_apply?: number;
}): Promise<ChargeEstimateResponse> {
  return apiPost<ChargeEstimateResponse>("/api/v1/payments/charges/estimate", input);
}

/**
 * Live stateless estimate of active payment-processing charges for any checkout.
 * Fails silently to zero charges when offline or in unit tests that do not mock
 * the estimate endpoint, so checkout never blocks on preview errors.
 */
export function usePaymentChargeEstimate({
  purpose,
  paymentMethod,
  subtotalKobo,
  bubblesToApply = 0,
  enabled = true,
}: {
  purpose: string;
  paymentMethod: "paystack" | "manual_transfer";
  subtotalKobo: number;
  bubblesToApply?: number;
  enabled?: boolean;
}) {
  const safeSubtotal = Math.max(0, Math.round(subtotalKobo));
  const safeBubbles =
    paymentMethod === "paystack" ? Math.max(0, Math.floor(bubblesToApply)) : 0;
  const fallbackCashKobo = Math.max(0, safeSubtotal - safeBubbles * 10_000);

  const [estimate, setEstimate] = useState<ChargeEstimateResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || safeSubtotal <= 0) {
      setEstimate(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      estimateAdditionalCharges({
        purpose,
        payment_method: paymentMethod,
        subtotal_kobo: safeSubtotal,
        bubbles_to_apply: safeBubbles,
      })
        .then((res) => {
          if (!cancelled && res && typeof res.additional_charges_total_kobo === "number") {
            setEstimate(res);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setEstimate(null);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [purpose, paymentMethod, safeSubtotal, safeBubbles, enabled]);

  const isFresh =
    estimate !== null &&
    estimate.subtotal_kobo === safeSubtotal &&
    estimate.cash_subtotal_kobo === fallbackCashKobo;

  const additionalCharges = isFresh ? estimate.additional_charges : [];
  const additionalChargesTotalKobo = isFresh ? estimate.additional_charges_total_kobo : 0;
  const totalKobo = fallbackCashKobo + additionalChargesTotalKobo;
  const paystackFeeKobo = isFresh
    ? estimate.paystack_additional_charges_total_kobo
    : (estimate?.paystack_additional_charges_total_kobo ?? 0);

  return {
    additionalCharges,
    additionalChargesTotalKobo,
    additionalChargesTotalNgn: additionalChargesTotalKobo / 100,
    totalKobo,
    totalNgn: totalKobo / 100,
    paystackFeeKobo,
    loading,
  };
}
