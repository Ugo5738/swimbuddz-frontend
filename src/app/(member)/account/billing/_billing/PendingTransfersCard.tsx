"use client";

import { FileUpload } from "@/components/ui/FileUpload";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { apiPost } from "@/lib/api";
import { BANK_TRANSFER_ACCOUNT } from "@/lib/bank-transfer";
import { uploadMedia } from "@/lib/media";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import type { PaymentRecord } from "../types";
import { formatCurrency } from "../utils";

const PURPOSE_LABELS: Record<string, string> = {
  community: "Annual Membership",
  community_annual: "Annual Membership",
  club: "Club Plan",
  club_bundle: "Club + Annual Membership",
  academy_cohort: "Academy Cohort Tuition",
  session_fee: "Session Fee",
  session_bundle: "Session Bundle",
  community_experience: "Community Experience",
  store_order: "Swim Store Order",
};

function formatTransferPurpose(purpose?: string | null): string {
  if (!purpose) return "Payment";
  const key = purpose.toLowerCase();
  if (PURPOSE_LABELS[key]) return PURPOSE_LABELS[key];
  return purpose
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

type Props = {
  pendingTransfers: PaymentRecord[];
  onReload: () => Promise<void> | void;
};

export function PendingTransfersCard({ pendingTransfers, onReload }: Props) {
  const [progress, setProgress] = useState(0);
  const [uploadingProof, setUploadingProof] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<{ [ref: string]: File | null }>({});

  if (pendingTransfers.length === 0) return null;

  const submitProof = async (payment: PaymentRecord) => {
    const file = proofFile[payment.reference];
    if (!file) return;

    setProgress(0);
    setUploadingProof(payment.reference);
    try {
      const mediaItem = await uploadMedia(
        file,
        "payment_proof",
        payment.reference,
        `Payment proof ${payment.reference}`,
        undefined,
        { onProgress: setProgress }
      );
      const proofMediaId = mediaItem.id;

      await apiPost(
        `/api/v1/payments/${payment.reference}/proof`,
        { proof_media_id: proofMediaId },
        { auth: true }
      );
      toast.success("Proof uploaded! Awaiting admin review.");
      await onReload();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      toast.error(msg);
    } finally {
      setUploadingProof(null);
    }
  };

  return (
    <Card
      id="bank-transfer-receipts"
      className="scroll-mt-24 p-4 md:p-6 space-y-3 md:space-y-4 border-amber-200 bg-amber-50"
    >
      <div>
        <h2 className="text-base md:text-lg font-semibold text-amber-900">
          🏦 Pending Bank Transfers
        </h2>
        <p className="text-xs md:text-sm text-amber-700 mt-0.5 md:mt-1">
          Complete your payment by uploading proof of transfer.
        </p>
      </div>

      <div className="space-y-3 md:space-y-4">
        {pendingTransfers.map((payment) => (
          <div
            key={payment.id}
            className="bg-white rounded-lg border border-amber-200 p-3 md:p-4 space-y-3"
          >
            {/* Payment info - stacked on mobile */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 text-sm">
                  {formatTransferPurpose(payment.purpose)}
                </p>
                <p className="text-xs text-slate-500 truncate">Ref: {payment.reference}</p>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-1">
                <p className="text-base md:text-lg font-bold text-slate-900">
                  {formatCurrency(payment.amount)}
                </p>
                <span
                  className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${
                    payment.status === "pending_review"
                      ? "bg-blue-100 text-blue-800"
                      : payment.status === "failed"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {payment.status === "pending_review"
                    ? "Under Review"
                    : payment.status === "failed"
                      ? "Rejected"
                      : "Awaiting Proof"}
                </span>
              </div>
            </div>

            {/* Rejection Note */}
            {payment.status === "failed" && payment.admin_review_note && (
              <Alert variant="error" className="text-xs md:text-sm">
                <strong>Rejection reason:</strong> {payment.admin_review_note}
              </Alert>
            )}

            {/* Upload Section */}
            {(payment.status === "pending" || payment.status === "failed") && (
              <div className="space-y-2">
                <p className="text-xs md:text-sm text-slate-600">
                  📤 Upload proof of payment (screenshot or receipt)
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <FileUpload
                    label="Payment receipt"
                    accept="image/*,.pdf"
                    filename={proofFile[payment.reference]?.name}
                    disabled={uploadingProof !== null}
                    uploading={uploadingProof === payment.reference}
                    progress={progress}
                    onFiles={([file]) => setProofFile((current) => ({ ...current, [payment.reference]: file }))}
                  />
                  <Button
                    size="sm"
                    className="w-full sm:w-auto flex-shrink-0"
                    disabled={!proofFile[payment.reference] || uploadingProof !== null}
                    onClick={() => submitProof(payment)}
                  >
                    {uploadingProof === payment.reference ? "Uploading..." : "Submit"}
                  </Button>
                </div>
              </div>
            )}

            {/* Under Review Message */}
            {payment.status === "pending_review" && (
              <div className="space-y-2 text-xs md:text-sm text-blue-700 bg-blue-50 p-2.5 md:p-3 rounded-lg">
                <div className="flex items-start gap-2">
                  <span className="flex-shrink-0">⏳</span>
                  <span>
                    Your proof is being reviewed by our team. You&apos;ll be notified once approved.
                  </span>
                </div>
                {["community", "community_annual"].includes((payment.purpose || "").toLowerCase()) && (
                  <p className="pl-6">
                    While we verify your transfer, you can{" "}
                    <Link
                      href="/account/onboarding"
                      className="font-semibold text-cyan-800 underline underline-offset-2 hover:text-cyan-950"
                    >
                      complete your swim setup →
                    </Link>
                  </p>
                )}
              </div>
            )}

            {/* Bank Details Reminder */}
            <details className="text-xs md:text-sm">
              <summary className="cursor-pointer text-amber-700 hover:text-amber-800">
                View bank transfer details
              </summary>
              <div className="mt-2 p-2.5 md:p-3 bg-amber-50 rounded-lg space-y-1 text-amber-800">
                <p>
                  <span className="text-amber-600">Bank:</span>{" "}
                  <strong>{BANK_TRANSFER_ACCOUNT.bankName}</strong>
                </p>
                <p>
                  <span className="text-amber-600">Account Number:</span>{" "}
                  <strong>{BANK_TRANSFER_ACCOUNT.accountNumber}</strong>
                </p>
                <p>
                  <span className="text-amber-600">Account Name:</span>{" "}
                  <strong>{BANK_TRANSFER_ACCOUNT.accountName}</strong>
                </p>
              </div>
            </details>
          </div>
        ))}
      </div>
    </Card>
  );
}
