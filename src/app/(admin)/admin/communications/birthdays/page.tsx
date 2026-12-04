"use client";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LoadingCard } from "@/components/ui/LoadingCard";
import { useApi } from "@/hooks/useApi";
import { AlertTriangle, Cake, Check, Copy, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

type AdminBirthdayItem = {
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
  date_of_birth: string;
  age: number;
  is_adult: boolean;
  days_until: number;
  next_birthday: string;
};

type AdminBirthdaysOverview = {
  date: string;
  today: AdminBirthdayItem[];
  upcoming: AdminBirthdayItem[];
  missing_dob_count: number;
  suspicious_dob: AdminBirthdayItem[];
  whatsapp_shoutout_template?: string | null;
};

function formatDateLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("en-NG", {
    month: "short",
    day: "numeric",
  });
}

export default function AdminBirthdaysPage() {
  const overview = useApi<AdminBirthdaysOverview>("/api/v1/admin/members/birthdays?days=30");
  const [copied, setCopied] = useState(false);

  const copyShoutout = async () => {
    const text = overview.data?.whatsapp_shoutout_template;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("WhatsApp shoutout copied!");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  if (overview.loading) return <LoadingCard text="Loading member birthdays..." />;

  const data = overview.data;

  return (
    <div className="mx-auto max-w-5xl space-y-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold text-slate-900">
            <Cake className="h-7 w-7 text-cyan-600" />
            Member Birthdays
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Automated birthday emails run daily at 07:00 WAT for adult members (18+) who haven&apos;t
            opted out, alongside daily admin email reminders.
          </p>
        </div>
        {data?.date && (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Lagos date: {data.date}
          </span>
        )}
      </header>

      {overview.error && <Alert variant="error">{overview.error}</Alert>}

      {data && data.suspicious_dob.length > 0 && (
        <Alert variant="error" title="Birth dates needing review">
          <p className="text-sm">
            {data.suspicious_dob.length} active member
            {data.suspicious_dob.length === 1 ? " has" : "s have"} a birth date showing age under 5
            (usually caused by leaving the current year selected during onboarding). Under-18 DOBs
            skip automated birthday emails.
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {data.suspicious_dob.map((m) => (
              <li key={m.member_id} className="flex items-center gap-2">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <Link
                  href={`/admin/members/${m.member_id}`}
                  className="font-medium text-cyan-700 underline underline-offset-2"
                >
                  {m.first_name} {m.last_name}
                </Link>
                <span className="text-slate-600">
                  ({m.date_of_birth} · {m.email})
                </span>
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {/* Today's birthdays */}
      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Today&apos;s Birthdays ({data?.today.length ?? 0})
          </h2>
          {data?.whatsapp_shoutout_template && (
            <Button size="sm" onClick={() => void copyShoutout()}>
              {copied ? (
                <>
                  <Check className="mr-1.5 h-4 w-4" /> Copied
                </>
              ) : (
                <>
                  <Copy className="mr-1.5 h-4 w-4" /> Copy WhatsApp Shoutout
                </>
              )}
            </Button>
          )}
        </div>

        {!data?.today.length ? (
          <p className="text-sm text-slate-500">No active approved members have a birthday today.</p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {data.today.map((m) => (
                <div
                  key={m.member_id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {m.first_name} {m.last_name}
                    </p>
                    <p className="text-xs text-slate-500">{m.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        m.is_adult
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {m.is_adult
                        ? `Turning ${m.age} · Email eligible`
                        : `Age ${m.age} · Under-18 (email skipped)`}
                    </span>
                    <Link
                      href={`/admin/members/${m.member_id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-cyan-700 hover:underline"
                    >
                      Profile <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {data.whatsapp_shoutout_template && (
              <div className="rounded-xl border border-cyan-100 bg-cyan-50/60 p-4 text-sm text-slate-800 whitespace-pre-line">
                {data.whatsapp_shoutout_template}
              </div>
            )}
          </>
        )}
      </Card>

      {/* Upcoming 30 days */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            Upcoming Birthdays (Next 30 Days)
          </h2>
          {data && (
            <span className="text-xs text-slate-500">
              {data.missing_dob_count} active member{data.missing_dob_count === 1 ? "" : "s"}{" "}
              missing DOB
            </span>
          )}
        </div>
        {!data?.upcoming.length ? (
          <p className="p-6 text-sm text-slate-500">
            No upcoming birthdays in the next 30 days.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.upcoming.map((m) => (
              <div
                key={m.member_id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
              >
                <div>
                  <Link
                    href={`/admin/members/${m.member_id}`}
                    className="font-medium text-slate-900 hover:text-cyan-700 hover:underline"
                  >
                    {m.first_name} {m.last_name}
                  </Link>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-medium text-slate-700">
                    {formatDateLabel(m.next_birthday)}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                    In {m.days_until} day{m.days_until === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
