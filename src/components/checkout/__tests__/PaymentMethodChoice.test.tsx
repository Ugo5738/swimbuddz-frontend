import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PaymentMethodChoice } from "../PaymentMethodChoice";
import { isValidDateOfBirth } from "@/app/(member)/account/onboarding/_onboarding/CoreStep";

describe("PaymentMethodChoice zero-fee bank transfer cue", () => {
  it("hides the processing fee cue when online processing fee is zero", () => {
    render(
      <PaymentMethodChoice
        value="paystack"
        onChange={vi.fn()}
        onlineProcessingFeeKobo={0}
      />,
    );

    expect(screen.getByRole("radio", { name: "Pay online" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Bank transfer" })).toBeTruthy();
    expect(screen.queryByText(/Bank transfer has no extra charge/i)).toBeNull();
  });

  it("renders a subtle bank-transfer zero-fee cue without altering radio labels when fee > 0", () => {
    render(
      <PaymentMethodChoice
        value="paystack"
        onChange={vi.fn()}
        onlineProcessingFeeKobo={25381}
      />,
    );

    expect(screen.getByLabelText("Bank transfer")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Bank transfer" })).toBeTruthy();
    expect(
      screen.getByText(/Online payments include a processing fee · Bank transfer has no extra charge/i),
    ).toBeTruthy();
  });
});

describe("Onboarding DOB validation (ADR-030)", () => {
  it("rejects current-year, future, and pre-1900 dates while accepting real birth dates", () => {
    const thisYear = new Date().getFullYear();
    expect(isValidDateOfBirth(`${thisYear}-12-01`)).toBe(false);
    expect(isValidDateOfBirth(`${thisYear + 1}-01-01`)).toBe(false);
    expect(isValidDateOfBirth("1899-12-31")).toBe(false);
    expect(isValidDateOfBirth("")).toBe(false);
    expect(isValidDateOfBirth("1994-12-01")).toBe(true);
    expect(isValidDateOfBirth(`${thisYear - 10}-06-15`)).toBe(true);
  });
});
