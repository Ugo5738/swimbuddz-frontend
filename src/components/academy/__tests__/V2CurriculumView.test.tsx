import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { V2CurriculumView } from "../V2CurriculumView";
import type {
  V2SyllabusMilestone,
  V2SyllabusModule,
} from "@/lib/academy/curriculum-library";

const sampleModules: V2SyllabusModule[] = [
  {
    assignment_id: "assign-1",
    order_index: 0,
    module_id: "mod-1",
    module_version_id: "mod-v1",
    code: "MOD-BEG-S1-COMFORT",
    title: "Beginner Stage 1: Comfort with the Water",
    description: "Safe entry/exit and calm nasal exhalation.",
    version: 1,
    outcomes: ["Enter and exit safely without panic"],
    lessons: [
      {
        lesson_id: "lsn-1",
        lesson_version_id: "lsn-v1",
        code: "LSN-BEG-S1-COMFORT",
        title: "Comfort with the Water",
        description: "Foundational breathing and orientation",
        version: 1,
        duration_minutes: 60,
        order_index: 0,
        blocks: [],
        drills: [
          {
            drill_id: "drl-1",
            drill_version_id: "drl-v1",
            code: "DRL-BEG-MOUTH-NOSE-BREATHING",
            title: "Rhythmic Mouth-Inhale / Nose-Exhale",
            description: "Mouth inhale above water, nose exhale underwater",
            version: 1,
            primary_focal_cue: "Exhale steadily through your nose underwater.",
            steps: ["Inhale through mouth above surface", "Exhale steadily through nose"],
            order_index: 0,
            sets: 3,
            distance_m: null,
            requires_supervision: true,
          },
        ],
      },
    ],
    milestones: [
      {
        definition_id: "ms-1",
        version_id: "ms-v1",
        code: "MS-BEG-S1-COMFORT",
        title: "Stage 1 Water Comfort",
        description: null,
        version: 1,
        rubric_goal: "Complete 15 calm breathing cycles",
        criteria: ["nose-exhale"],
        evidence_policy: "video",
        safety_gate: true,
        required_for_completion: true,
        order_index: 0,
      },
    ],
    quizzes: [
      {
        quiz_id: "qz-1",
        quiz_version_id: "qz-v1",
        code: "QZ-F1-SAFETY",
        title: "Water Safety Check",
        description: null,
        version: 1,
        passing_percent: 80,
        question_count: 2,
        required_for_completion: true,
      },
    ],
  },
  {
    assignment_id: "assign-2",
    order_index: 1,
    module_id: "mod-2",
    module_version_id: "mod-v2",
    code: "MOD-COACH-L1-FOUNDATIONS",
    title: "Coach L1 Block 1: Etiquette & Teach-Back",
    description: "Mandatory Why -> Show -> Hear Back loop.",
    version: 1,
    outcomes: ["Verify student teach-back before every drill"],
    lessons: [],
    milestones: [],
    quizzes: [],
  },
];

const standalone: V2SyllabusMilestone[] = [
  {
    assignment_id: "direct-1",
    definition_id: "ms-2",
    version_id: "ms-v2",
    code: "MS-COACH-L1-FINAL",
    title: "Final Live Teaching Exam",
    description: null,
    version: 1,
    rubric_goal: "Pass observed live exam",
    criteria: ["teach-back"],
    evidence_policy: "video",
    safety_gate: true,
    required_for_completion: true,
    target_week: 12,
  },
];

describe("V2CurriculumView", () => {
  it("renders null when empty", () => {
    const { container } = render(<V2CurriculumView modules={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders stacked modules, drill cues, safety gates, standalone milestones, and expands all", () => {
    render(
      <V2CurriculumView
        modules={sampleModules}
        standaloneMilestones={standalone}
      />,
    );

    // Module 1 is expanded by default
    expect(screen.getByText(/Beginner Stage 1: Comfort with the Water/i)).toBeInTheDocument();
    expect(screen.getByText(/Exhale steadily through your nose underwater/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Safety Gate/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Final Live Teaching Exam/i)).toBeInTheDocument();

    // Module 2 starts collapsed, opens on Expand all
    expect(screen.queryByText(/Verify student teach-back before every drill/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /expand all/i }));
    expect(screen.getByText(/Verify student teach-back before every drill/i)).toBeInTheDocument();
  });
});
