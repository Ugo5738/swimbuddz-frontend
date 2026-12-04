"use client";

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Layers,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type GuideTab = "blocks" | "tracks" | "workflow";

interface CurriculumGuideCardProps {
  /** Which tab opens first on this page. */
  defaultTab?: GuideTab;
}

const STORAGE_KEY = "swimbuddz:academy-v2-guide-collapsed:v1";

const PIPELINE_STEPS = [
  {
    label: "1. Drill",
    summary: "One exercise + 1 focal cue",
    detail: "e.g. 4-Step Side Breathing, Vertical Flutter Kick",
  },
  {
    label: "2. Lesson",
    summary: "Ordered drills + time blocks",
    detail: "One reusable 60–120 min class blueprint",
  },
  {
    label: "3. Module",
    summary: "Lessons + Milestones + Quizzes",
    detail: "One stackable learning stage (e.g. Stage 3)",
  },
  {
    label: "4. Programme",
    summary: "Your ordered stack of Modules",
    detail: "Beginner, Accelerated, or Coach Level 1",
  },
  {
    label: "5. Cohort",
    summary: "Live dates + Frozen Snapshot",
    detail: "Locks rubric & powers student dashboard",
  },
];

const BLOCK_CARDS = [
  {
    name: "Drill",
    badge: "DRL-*",
    desc: "One repeatable pool or coaching exercise with step-by-step instructions and ONE primary focal cue.",
  },
  {
    name: "Lesson",
    badge: "LSN-*",
    desc: "A reusable class blueprint combining timed blocks with an ordered list of published Drills.",
  },
  {
    name: "Milestone",
    badge: "MS-*",
    desc: "Pass/fail proof of real skill (video/observation rubric). Passed milestones carry forward on the Competency Passport.",
  },
  {
    name: "Quiz",
    badge: "QZ-*",
    desc: "Multiple-choice theory, safety, or etiquette check with a passing score (never replaces in-water proof).",
  },
  {
    name: "Module",
    badge: "MOD-*",
    desc: "One stackable chapter bundling Lessons, Milestones, and Quizzes. Attach Modules to any Programme in any order.",
  },
  {
    name: "Remedial Drill Mapping",
    badge: "Auto-suggest",
    desc: "Links a Milestone to practice Drills. Unpassed milestones automatically show those drills on the student's dashboard.",
  },
];

const TRACKS = [
  {
    name: "Beginner Method",
    pill: "*-BEG-*",
    accent: "border-cyan-200 bg-cyan-50/60",
    pillClass: "bg-cyan-100 text-cyan-900",
    what: "4 modules built from SwimBuddz's 18 proven Lagos adult drills (Comfort -> Glide & Vertical Kick -> 4-Step Side Breathing -> Snorkel 90° Rotation & Full Swim).",
    use: "Default stack for adult beginners, accelerated beginners (Stages 3–4), and reused inside Coach Level 1.",
  },
  {
    name: "Foundations (F1–A1)",
    pill: "*-F1..A1-*",
    accent: "border-indigo-200 bg-indigo-50/50",
    pillClass: "bg-indigo-100 text-indigo-900",
    what: "6 modules covering Total Immersion efficiency drills (Superman Glide, Skate, 6-Kick Switch, Shark Fin) + Deep Water Treading (MOD-A1) + Stroke Lab AI drills.",
    use: "Tack MOD-A1 onto Beginner for Club Readiness, or stack F4 + S1 for Intermediate / Stroke Refinement.",
  },
  {
    name: "Coach L1",
    pill: "*-COACH-*",
    accent: "border-emerald-200 bg-emerald-50/60",
    pillClass: "bg-emerald-100 text-emerald-900",
    what: "3 modules covering SwimBuddz etiquette, 30-min deck checks, the Why -> Show -> Hear Back loop, milestone filming honesty (ADR-013), and end-of-class register ops (ADR-004).",
    use: "Stack around the 4 Beginner Method modules to run the 12-class Level 1 Coach Certification.",
  },
];

const RECIPES = [
  {
    title: "Standard Adult Beginner",
    stack: "MOD-BEG-S1 -> MOD-BEG-S2 -> MOD-BEG-S3 -> MOD-BEG-S4 (+ MOD-A1 Deep Water)",
  },
  {
    title: "Accelerated Beginner",
    stack: "MOD-BEG-S3 -> MOD-BEG-S4 -> MOD-A1-DEEP-WATER",
  },
  {
    title: "Level 1 Coach Certification",
    stack:
      "MOD-COACH-L1-FOUNDATIONS -> MOD-BEG-S1..S4 -> MOD-COACH-L1-OPS-VIDEO -> MOD-COACH-L1-PRACTICUM",
  },
];

const WORKFLOW_STEPS = [
  {
    num: 1,
    title: "Browse or create reusable blocks",
    detail:
      "All 35 drills, 18 lessons, 14 milestones, 6 quizzes, and 13 modules are already published. Only author new blocks when needed, then click Publish.",
    href: "/admin/academy/curriculum-library",
    cta: "Open Curriculum Library",
  },
  {
    num: 2,
    title: "Create your Programme shell (Draft first)",
    detail:
      "Enter Name, Slug, Level, Weeks, Price, and Membership Policy. Skip hand-typing legacy weeks — leave Published OFF while reviewing.",
    href: "/admin/academy/programs/new",
    cta: "New Programme",
  },
  {
    num: 3,
    title: "Stack Modules onto the Programme",
    detail:
      "Select your Programme, pick each published Module in order (order index auto-increments), and click Link. Public and member pages display them automatically.",
    href: "/admin/academy/requirements",
    cta: "Stack Modules",
  },
  {
    num: 4,
    title: "Publish Programme, open a Cohort & Freeze",
    detail:
      "Toggle Programme to Published, create a Cohort (Status = Open for Enrollment; turn on Require Approval to vet trainees), then click Freeze cohort requirements.",
    href: "/admin/academy/cohorts/new",
    cta: "New Cohort",
  },
];

export function CurriculumGuideCard({
  defaultTab = "blocks",
}: CurriculumGuideCardProps) {
  const [tab, setTab] = useState<GuideTab>(defaultTab);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore storage access issues
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore storage access issues
      }
      return next;
    });
  };

  if (collapsed) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-200/80 bg-cyan-50/60 px-4 py-2.5 text-sm">
        <div className="flex items-center gap-2 text-cyan-950">
          <HelpCircle className="h-4 w-4 text-cyan-700" aria-hidden="true" />
          <span className="font-medium">New to V2 Curriculum blocks?</span>
          <span className="hidden text-xs text-cyan-800 sm:inline">
            Hover or tap any <span className="font-semibold">ⓘ</span> icon for instant help, or open the quick guide.
          </span>
        </div>
        <button
          type="button"
          onClick={toggleCollapsed}
          className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-cyan-800 shadow-sm ring-1 ring-cyan-200 hover:bg-cyan-50"
        >
          Show quick guide
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Academy V2 Quick-Start Guide"
      className="overflow-hidden rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 via-white to-slate-50 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-600 text-white">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              How SwimBuddz V2 Curriculum Works
            </h2>
            <p className="text-xs text-slate-600">
              Tip: hover or tap any <span className="font-semibold text-cyan-800">ⓘ</span> icon anywhere on this page for instant context.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleCollapsed}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Hide guide
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Quick-start guide sections"
        className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-white/70 px-4 py-2 sm:px-5"
      >
        {(
          [
            { id: "blocks", label: "1. How Blocks Connect", icon: Layers },
            { id: "tracks", label: "2. 3 Track Toolkits & Recipes", icon: Sparkles },
            { id: "workflow", label: "3. Create & Launch Steps", icon: CheckCircle2 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-cyan-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-5">
        {tab === "blocks" && (
          <div className="space-y-4">
            {/* Visual pipeline */}
            <div className="flex flex-wrap items-center gap-2">
              {PIPELINE_STEPS.map((step, index) => (
                <div key={step.label} className="flex items-center gap-2">
                  <div className="rounded-xl border border-cyan-200/80 bg-white px-3 py-2 shadow-xs">
                    <p className="text-xs font-bold text-cyan-900">{step.label}</p>
                    <p className="text-[11px] font-medium text-slate-700">
                      {step.summary}
                    </p>
                    <p className="text-[10px] text-slate-500">{step.detail}</p>
                  </div>
                  {index < PIPELINE_STEPS.length - 1 && (
                    <ArrowRight
                      className="hidden h-4 w-4 shrink-0 text-cyan-500 sm:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </div>

            {/* 6 block glossary */}
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {BLOCK_CARDS.map((card) => (
                <div
                  key={card.name}
                  className="rounded-xl border border-slate-200/90 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{card.name}</p>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                      {card.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {card.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "tracks" && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              {TRACKS.map((track) => (
                <div
                  key={track.name}
                  className={`rounded-xl border p-3.5 ${track.accent}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{track.name}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${track.pillClass}`}
                    >
                      {track.pill}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    {track.what}
                  </p>
                  <p className="mt-2 border-t border-slate-200/70 pt-2 text-[11px] font-medium text-slate-800">
                    <span className="text-slate-500">Use for: </span>
                    {track.use}
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Ready-to-Stack Programme Recipes
              </p>
              <div className="mt-2 grid gap-2 md:grid-cols-3">
                {RECIPES.map((r) => (
                  <div
                    key={r.title}
                    className="rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{r.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-cyan-800">
                      {r.stack}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "workflow" && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.num}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-cyan-600 text-xs font-bold text-white">
                    {step.num}
                  </span>
                  <p className="mt-2 text-xs font-bold text-slate-900">
                    {step.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {step.detail}
                  </p>
                </div>
                <Link
                  href={step.href}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:underline"
                >
                  {step.cta}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
