"use client";
import { useId } from "react";

export type CheckoutPaymentMethod = "paystack" | "manual_transfer";

export function PaymentMethodChoice({
  value,
  onChange,
  disabled = false,
  onlineProcessingFeeKobo = 0,
}: {
  value: CheckoutPaymentMethod;
  onChange: (method: CheckoutPaymentMethod) => void;
  disabled?: boolean;
  /** When > 0, renders a subtle caption noting bank transfers carry no extra fee. */
  onlineProcessingFeeKobo?: number;
}) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="text-sm font-semibold text-slate-800">Payment method</legend>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ["paystack", "Pay online"],
            ["manual_transfer", "Bank transfer"],
          ] as const
        ).map(([method, label]) => (
          <label
            key={method}
            className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${value === method ? "border-cyan-600 bg-cyan-50" : "border-slate-300"}`}
          >
            <input
              type="radio"
              name={name}
              checked={value === method}
              onChange={() => onChange(method)}
            />
            {label}
          </label>
        ))}
      </div>
      {onlineProcessingFeeKobo > 0 && (
        <p className="text-[11px] text-slate-400">
          Online payments include a processing fee · Bank transfer has no extra charge.
        </p>
      )}
      {value === "manual_transfer" && (
        <p className="text-sm text-amber-800">
          Bank details and receipt upload are on the next screen. Your order remains
          pending until the transfer is verified. Bubbles cannot be combined with bank transfer.
        </p>
      )}
    </fieldset>
  );
}
