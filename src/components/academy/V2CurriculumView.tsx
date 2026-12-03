"use client";

import { useState } from "react";

import type {
  V2SyllabusMilestone,
  V2SyllabusModule,
} from "@/lib/academy/curriculum-library";

interface V2CurriculumViewProps {
  modules: V2SyllabusModule[];
  standaloneMilestones?: V2SyllabusMilestone[];
  heading?: string;
  subheading?: string;
  compact?: boolean;
}

const EVIDENCE_LABEL: Record<string, string> = {
  video: "Video evidence",
  time_trial: "Timed check",
  observation: "Observed assessment",
};

export function V2CurriculumView({
  modules,
  standaloneMilestones = [],
  heading = "Modular Curriculum & Drills",
  subheading = "Each module stacks reusable lessons, drills, knowledge checks, and verified milestones.",
  compact = false,
}: V2CurriculumViewProps) {
  const [openModuleIds, setOpenModuleIds] = useState<Set<string>>(
    () => new Set(modules[0] ? [modules[0].assignment_id] : []),
  );

  if (modules.length === 0 && standaloneMilestones.length === 0) {
    return null;
  }

  const toggleModule = (id: string) => {
    setOpenModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allOpen =
    modules.length > 0 && modules.every((m) => openModuleIds.has(m.assignment_id));

  const toggleAll = () => {
    if (allOpen) {
      setOpenModuleIds(new Set());
    } else {
      setOpenModuleIds(new Set(modules.map((m) => m.assignment_id)));
    }
  };

  return (
    <section className={compact ? "space-y-4" : "space-y-6"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            className={
              compact
                ? "text-lg font-semibold text-slate-900"
                : "text-2xl font-semibold text-slate-900"
            }
          >
            {heading}
          </h2>
          {subheading && (
            <p className="mt-1 text-sm text-slate-600">{subheading}</p>
          )}
        </div>
        {modules.length > 1 && (
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-semibold text-cyan-700 hover:underline"
          >
            {allOpen ? "Collapse all" : "Expand all"}
          </button>
        )}
      </div>

      {modules.length > 0 && (
        <div className="space-y-3">
          {modules.map((mod, idx) => {
            const isOpen = openModuleIds.has(mod.assignment_id);
            const drillCount = mod.lessons.reduce(
              (acc, l) => acc + l.drills.length,
              0,
            );

            return (
              <div
                key={mod.assignment_id}
                className={`overflow-hidden rounded-2xl border bg-white transition ${
                  isOpen ? "border-cyan-200 shadow-sm" : "border-slate-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleModule(mod.assignment_id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center gap-4 p-4 text-left hover:bg-slate-50/70"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100 text-sm font-bold text-cyan-800">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-700">
                        Module {idx + 1} · {mod.code}
                      </span>
                      {mod.lessons.length > 0 && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {mod.lessons.length} lesson{mod.lessons.length !== 1 ? "s" : ""}
                        </span>
                      )}
                      {drillCount > 0 && (
                        <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-medium text-cyan-800">
                          {drillCount} drill{drillCount !== 1 ? "s" : ""}
                        </span>
                      )}
                      {mod.milestones.length > 0 && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                          {mod.milestones.length} milestone
                          {mod.milestones.length !== 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-semibold text-slate-900">{mod.title}</p>
                  </div>
                  <svg
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {isOpen && (
                  <div className="space-y-5 border-t border-slate-100 px-4 pb-5 pt-4 sm:pl-[4.5rem]">
                    {mod.description && (
                      <p className="text-sm leading-relaxed text-slate-600">
                        {mod.description}
                      </p>
                    )}

                    {mod.outcomes.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Module Outcomes
                        </p>
                        <ul className="space-y-1 text-sm text-slate-700">
                          {mod.outcomes.map((outcome, oIdx) => (
                            <li key={oIdx} className="flex items-start gap-2">
                              <span className="mt-1 text-cyan-600">✓</span>
                              <span>{outcome}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {mod.lessons.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Lessons &amp; Drills
                        </p>
                        <div className="space-y-3">
                          {mod.lessons.map((lesson, lIdx) => (
                            <div
                              key={lesson.lesson_version_id}
                              className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 space-y-2.5"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="font-semibold text-sm text-slate-900">
                                  {lIdx + 1}. {lesson.title}
                                </p>
                                <span className="shrink-0 text-xs font-medium text-slate-500">
                                  {lesson.duration_minutes} min
                                </span>
                              </div>
                              {lesson.description && (
                                <p className="text-xs leading-relaxed text-slate-600">
                                  {lesson.description}
                                </p>
                              )}

                              {lesson.drills.length > 0 && (
                                <div className="space-y-2 pt-1">
                                  {lesson.drills.map((drill) => (
                                    <details
                                      key={drill.drill_version_id}
                                      className="rounded-lg border border-cyan-100 bg-white p-2.5 text-xs"
                                    >
                                      <summary className="cursor-pointer list-none">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="font-semibold text-slate-900">
                                            {drill.title}
                                          </span>
                                          <span className="text-[11px] text-slate-500">
                                            {drill.sets} set{drill.sets !== 1 ? "s" : ""}
                                            {drill.distance_m != null
                                              ? ` × ${drill.distance_m}m`
                                              : ""}
                                          </span>
                                        </div>
                                        <p className="mt-1 text-cyan-900">
                                          <strong className="font-semibold">Focus:</strong>{" "}
                                          {drill.primary_focal_cue}
                                        </p>
                                      </summary>
                                      {drill.steps.length > 0 && (
                                        <ol className="mt-2 list-inside list-decimal space-y-1 border-t border-slate-100 pt-2 text-slate-700">
                                          {drill.steps.map((step, sIdx) => (
                                            <li key={sIdx}>{step}</li>
                                          ))}
                                        </ol>
                                      )}
                                    </details>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {(mod.milestones.length > 0 || mod.quizzes.length > 0) && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {mod.milestones.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Assessment Milestones
                            </p>
                            <ul className="space-y-2">
                              {mod.milestones.map((ms) => (
                                <li
                                  key={ms.version_id}
                                  className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-2.5 text-xs"
                                >
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-semibold text-slate-900">
                                      {ms.title}
                                    </span>
                                    {ms.safety_gate && (
                                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                        Safety Gate
                                      </span>
                                    )}
                                  </div>
                                  {ms.rubric_goal && (
                                    <p className="mt-1 text-slate-600">{ms.rubric_goal}</p>
                                  )}
                                  <p className="mt-1 text-[11px] text-slate-500">
                                    {EVIDENCE_LABEL[ms.evidence_policy] ?? ms.evidence_policy}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {mod.quizzes.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Knowledge Checks
                            </p>
                            <ul className="space-y-2">
                              {mod.quizzes.map((qz) => (
                                <li
                                  key={qz.quiz_version_id}
                                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                                >
                                  <p className="font-semibold text-slate-900">{qz.title}</p>
                                  <p className="mt-0.5 text-[11px] text-slate-600">
                                    {qz.question_count} question
                                    {qz.question_count !== 1 ? "s" : ""} · {qz.passing_percent}%
                                    to pass
                                    {qz.required_for_completion ? " · Required" : " · Optional"}
                                  </p>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {standaloneMilestones.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Additional Programme Milestones
          </p>
          <ul className="space-y-2">
            {standaloneMilestones.map((ms) => (
              <li
                key={ms.version_id}
                className="rounded-lg border border-slate-200 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{ms.title}</span>
                  {ms.safety_gate && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      Safety Gate
                    </span>
                  )}
                  {ms.target_week && (
                    <span className="text-slate-500">Target week {ms.target_week}</span>
                  )}
                </div>
                {ms.rubric_goal && (
                  <p className="mt-1 text-slate-600">{ms.rubric_goal}</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
