import type { HelpTipProps } from "@/components/ui/HelpTip";

type HelpEntry = Pick<HelpTipProps, "title" | "description" | "example" | "tip">;

/**
 * Centralized plain-English contextual help copy for SwimBuddz Academy V2.
 * Shared across Curriculum Library, Programme Requirements, Competency Admin,
 * and Programme/Cohort creation flows.
 */
export const ACADEMY_HELP: Record<string, HelpEntry> = {
  // ── 5 Core V2 Building Blocks + Remedial Mapping ──
  milestone: {
    title: "Milestones (Observable Proof)",
    description:
      "A pass/fail outcome proving what a learner can actually do in the water (or on deck for coaches), backed by a rubric and evidence policy. Passed milestones carry forward on the learner's Competency Passport as Prior Credit.",
    example: "Beginner Stage 3: 4-Step Side Breathing & 10m No-Board Trial (video evidence).",
    tip: "Safety Gate milestones can never be skipped or made optional on any programme or cohort.",
  },
  drill: {
    title: "Drills (Repeatable Exercises)",
    description:
      "A single structured pool or coaching exercise with step-by-step instructions, safe water depth, and ONE primary focal cue so learners focus on one habit at a time.",
    example: "4-Step Kickboard Quadrant Side-Breathing, Vertical Flutter Kick, or 5-Step Teach-Back Loop.",
  },
  lesson: {
    title: "Lessons (Reusable Class Blueprints)",
    description:
      "A reusable 60–120 minute teaching plan made of timed blocks plus an ordered list of published Drills (with sets and meters). Not tied to a calendar date — reuse the same lesson across Yaba, VI, Festac, or Coach Training.",
    example: "Stage 3A: Head Rotation — 4-Step Kickboard Side Breathing (60 min).",
  },
  quiz: {
    title: "Quizzes (Theory & Safety Checks)",
    description:
      "Multiple-choice questions with a passing percentage (e.g., 80%–100%). Tests understanding of physics, safety rules, SwimBuddz etiquette, or register procedures.",
    example: "SwimBuddz Coach Etiquette, Safeguarding & Golden Safety Rules (100% to pass).",
    tip: "Passing a quiz never replaces in-water practical proof.",
  },
  module: {
    title: "Modules (Stackable Chapters)",
    description:
      "A self-contained learning stage that bundles published Lessons, Milestones, and Quizzes together. Modules are the Lego blocks you stack onto any Programme in whatever sequence you want.",
    example: "MOD-BEG-S3-HEAD-ROTATION bundles Lessons 3A & 3B plus the Stage 3 Milestone.",
  },
  remedialDrills: {
    title: "Remedial Drill Mapping",
    description:
      "Links a Milestone to its top recommended practice Drills (with a short coach tip). On an enrolled student's page, any unverified milestone automatically surfaces these drills so learners know what to practice between classes.",
    example: "Unpassed Stage 3 Side Breathing automatically suggests the 4-Step Quadrant Drill.",
  },

  // ── 3 Seeded Track Toolkits ──
  trackBeginner: {
    title: "Beginner Method Track (BEG)",
    description:
      "4 stackable modules built from SwimBuddz's proven 18 Lagos adult beginner drills: Comfort -> Movement & Vertical Kick -> 4-Step Side Breathing -> Snorkel 90° Body Rotation & Full Swim.",
    example: "Stack MOD-BEG-S1 through S4 for Standard Adult Beginner, or S3–S4 for Accelerated Beginner.",
  },
  trackFoundations: {
    title: "Foundations & TI Track (F1–A1)",
    description:
      "6 stackable modules covering Total Immersion efficiency drills (Weightless Head, Superman Glide, Side-Lying Skate, 6-Kick Switch, Shark Fin) plus Deep Water Treading (MOD-A1) and Stroke Lab AI drill links.",
    example: "Add MOD-A1-DEEP-WATER to Beginner Method for Club Readiness, or stack F4 + S1 for Stroke Refinement.",
  },
  trackCoach: {
    title: "Coach L1 Track (COACH)",
    description:
      "3 coach-specific modules covering SwimBuddz etiquette, safeguarding, 30-min pre-pool checks, the mandatory Why -> Show -> Hear Back teach-back loop, consented milestone videos, end-of-class register ops (ADR-004), and 4–6 adult lane flow.",
    example: "Stack MOD-COACH-L1-FOUNDATIONS + MOD-BEG-S1..S4 + OPS-VIDEO + PRACTICUM for Level 1 Coach Certification.",
  },

  // ── Versioning & Lifecycle Controls ──
  stableCode: {
    title: "Stable Permanent Code",
    description:
      "A unique uppercase identifier that never changes across versions (v1, v2, v3). It keeps learner Competency Passport credits portable even if you publish an improved version later.",
    example: "DRL-BEG-VERTICAL-FLUTTER, MOD-BEG-S3-HEAD-ROTATION, or MS-COACH-L1-FINAL.",
  },
  draftVsPublished: {
    title: "Draft vs. Published Versions",
    description:
      "Draft versions can be edited and composed freely (adding drills, lessons, or milestones). Publishing locks that version forever so past cohorts and student certificates can never be silently altered.",
    tip: "Need to improve a published item later? Click 'New draft' to create v2, edit it, and publish v2.",
  },
  retireDefinition: {
    title: "Retire Definition",
    description:
      "Soft-hides an old block from future authoring while preserving every historical cohort snapshot and learner verification that used it.",
    tip: "Never delete used curriculum history — retire it instead.",
  },

  // ── Programme & Cohort Requirements Stacking ──
  programmeDefaults: {
    title: "Current Programme Defaults",
    description:
      "The ordered stack of Modules and direct Milestones inherited automatically by every new or unfrozen Cohort created under this Programme. Public and student pages display this exact stack.",
    tip: "Editing defaults never mutates cohorts that have already been frozen.",
  },
  cohortOverrides: {
    title: "Cohort-Specific Overrides",
    description:
      "Lets you customize a single Cohort (e.g., move a milestone's target week for a 6-week Accelerated batch or add an extra assessment) without changing the parent Programme.",
    tip: "Requires a clear audit reason (min 10 characters) and can only be changed before freezing.",
  },
  assignMilestone: {
    title: "Assign an Approved Milestone",
    description:
      "Attach an individual published Milestone directly to a Programme (all future cohorts) or just one Cohort. Useful when you want an extra outcome gate (like 50m Freestyle) without building a whole new Module.",
    example: "Add MS-S1-FREE-50M with Target Week 12 onto Standard Adult Beginner.",
  },
  requirementsPreview: {
    title: "Cohort Requirements Preview",
    description:
      "Shows the exact deduplicated list of Milestones resolved from all linked Programme Modules + Direct Milestones + Cohort Overrides before locking.",
    tip: "Verify this list carefully before clicking Freeze.",
  },
  freezeCohort: {
    title: "Freeze Cohort Requirements",
    description:
      "Locks an immutable SHA-256 snapshot of the cohort's milestones and rubrics. Once frozen, enrolled learners see every milestone + remedial drill on their dashboard, and coaches can record official V2 assessments.",
    tip: "Freeze before Week 1 starts. Already-frozen cohorts stay protected even if you later change the parent Programme.",
  },
  linkModuleToProgramme: {
    title: "Stack Published Module onto Programme",
    description:
      "Connects a published Module to the selected Programme in sequence (0, 1, 2…). The order index auto-increments so you can stack modules back-to-back with one click each.",
    example: "Order 0: Stage 1 Comfort -> Order 1: Stage 2 Movement -> Order 2: Stage 3 Side Breathing.",
  },

  // ── Programme & Cohort Creation Forms ──
  programPublished: {
    title: "Draft vs. Published Programme",
    description:
      "Leave OFF (Draft) while reviewing pricing, description, and stacking V2 modules. Turn ON (Published) only when you are ready for learners to view the programme and self-enroll.",
    tip: "Unpublished draft programmes return 404 to non-admins and block self-enrollment.",
  },
  membershipPolicy: {
    title: "Annual Membership Policy",
    description:
      "Controls how SwimBuddz's ₦20,000/yr Annual Community Membership interacts with this programme (ADR-001).",
    example:
      "'Open' = anyone can buy; 'Active Required' = adds annual membership if expired; 'Included' = tuition bundles 12 months of annual membership.",
  },
  v2VsLegacyCurriculum: {
    title: "V2 Stacked Modules vs. Legacy Weekly Builder",
    description:
      "When you stack reusable V2 Modules via 'Stack V2 Modules & Requirements', public landing pages, member pages, and student enrollment dashboards display them automatically — no need to hand-type duplicate weeks in the Legacy Weekly Builder.",
  },
  cohortApproval: {
    title: "Require Admin Approval",
    description:
      "Places every applicant into 'Pending Approval' before payment. Ideal for Level 1 Coach Certification (vetting candidates first) or when setting custom negotiated tuition/installments (ADR-002) before checkout.",
  },
  cohortStatus: {
    title: "Open vs. Active Cohort Status",
    description:
      "Set to 'Open for Enrollment' so learners can find and join the cohort. Switch to 'Active (In Progress)' once classes begin (unless Mid-Cohort Enrollment is enabled).",
  },

  // ── Competency Verification Admin Tabs ──
  tabPromoteLegacy: {
    title: "Promote Legacy Achievements",
    description:
      "Review historical V1 video-backed milestone approvals and explicitly promote them into verified V2 Competency Passport records with an audit trail.",
    tip: "Legacy achievements are never auto-promoted without human review.",
  },
  tabDiagnostic: {
    title: "Diagnostic Clinic Assessment",
    description:
      "Issue verified V2 Prior Credit during a free Intro-to-Water clinic so learners with existing skills enter at the right module boundary without repeating basics.",
  },
  tabVerifications: {
    title: "Issued Verifications",
    description:
      "Audit every evidence-backed competency verification issued across cohorts and diagnostics, or formally revoke one with a documented reason.",
  },
  tabParity: {
    title: "Graduation Parity (Shadow)",
    description:
      "Compares legacy V1 graduation readiness side-by-side with V2 frozen requirements before flipping ACADEMY_V2_GRADUATION_MODE from legacy to V2.",
  },

  // ── Academy Dashboard Navigation Shortcuts ──
  navCurriculumLibrary: {
    title: "Curriculum Library (Building Blocks)",
    description:
      "Where you browse, author, and publish reusable Drills, Lessons, Milestones, Quizzes, and Modules across Beginner Method, Foundations (F1–A1), and Coach L1.",
    tip: "All 35 drills, 18 lessons, 14 milestones, 6 quizzes, and 13 modules are pre-seeded and ready to stack.",
  },
  navProgrammeRequirements: {
    title: "Programme & Cohort Requirements (Stacking)",
    description:
      "Where you stack published V2 Modules onto any Programme in sequence, add Cohort overrides, and Freeze a Cohort's requirements before Week 1.",
  },
  navCompetencyVerification: {
    title: "Competency Verification & Passport",
    description:
      "Where admins record Diagnostic Clinic Prior Credit, review legacy video promotions, audit or revoke V2 verifications, and check Graduation Parity.",
  },
};
