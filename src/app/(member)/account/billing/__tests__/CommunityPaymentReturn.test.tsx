import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BillingPage from "../page";
import type { ServerFinancialOverview } from "../_billing/serverFinancialOverview";
import type { PaymentRecord } from "../types";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  returnedPayment: null as PaymentRecord | null,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams("provider=paystack&reference=PAY-COMMUNITY"),
}));
vi.mock("@/lib/api", () => ({
  apiGet: vi.fn(async (path: string) => {
    if (path.endsWith("/membership-history")) return { periods: [] };
    if (path.endsWith("/obligations")) return {
      items: [],
      optional_purchases: [],
      unpriced: [],
      due_kobo: 0,
      upcoming_kobo: 0,
      checking_kobo: 0,
      sources_unavailable: [],
      complete: true,
      as_of: "2026-11-30T09:00:00Z",
    } satisfies ServerFinancialOverview;
    if (path === "/api/v1/members/me") return { id: "member" };
    return [];
  }),
}));
vi.mock("../_billing/usePaystackReturn", () => ({
  usePaystackReturn: () => ({ returnedPayment: mocks.returnedPayment }),
}));

describe("Community payment return", () => {
  beforeEach(() => {
    mocks.replace.mockClear();
    sessionStorage.clear();
    mocks.returnedPayment = {
      id: "payment",
      reference: "PAY-COMMUNITY",
      purpose: "community",
      status: "paid",
      entitlement_applied_at: "2026-11-30T09:00:00Z",
      amount: 20000,
      currency: "NGN",
      created_at: "2026-11-30T09:00:00Z",
    };
  });

  it("continues to the dashboard once the matching payment is paid and active", async () => {
    render(<BillingPage />);
    await waitFor(() => expect(mocks.replace.mock.calls).toEqual([["/account"]]));
  });

  it("holds the member on payment confirmation while activation is processing", async () => {
    mocks.returnedPayment!.entitlement_applied_at = null;
    render(<BillingPage />);
    expect(await screen.findByRole("heading", { name: "Confirming Payment" })).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("resumes a saved destination after activation", async () => {
    sessionStorage.setItem("swimbuddz:membership-return-to", "/account/swims?view=upcoming");
    render(<BillingPage />);
    await waitFor(() =>
      expect(mocks.replace.mock.calls).toEqual([["/account/swims?view=upcoming"]])
    );
    expect(sessionStorage.getItem("swimbuddz:membership-return-to")).toBeNull();
  });

  it("keeps a confirmed non-Community payment in billing by default", async () => {
    mocks.returnedPayment!.purpose = "club";
    render(<BillingPage />);
    expect(await screen.findByRole("heading", { name: "Payments & Credits" })).toBeInTheDocument();
    expect(mocks.replace).not.toHaveBeenCalled();
  });
});
