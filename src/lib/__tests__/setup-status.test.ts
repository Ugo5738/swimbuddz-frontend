import { describe, expect, it } from "vitest";
import { getMemberSetupStatus } from "../setup-status";

const fullCoreProfile = {
  profile_photo_media_id: "media-photo-1",
  profile: {
    phone: "+2348012345678",
    gender: "female",
    date_of_birth: "1995-04-12",
    country: "Nigeria",
    city: "Lagos",
    time_zone: "Africa/Lagos",
  },
};

const fullSafety = {
  emergency_contact: {
    name: "Ada Obi",
    contact_relationship: "Sister",
    phone: "+2348099999999",
  },
  availability: {
    preferred_locations: ["Yaba"],
    preferred_times: ["Saturday morning"],
  },
};

const fullSwim = {
  profile: {
    ...fullCoreProfile.profile,
    swim_level: "intermediate",
    deep_water_comfort: "comfortable",
    personal_goals: "Swim 1km continuously",
  },
};

describe("getMemberSetupStatus", () => {
  it("reports 0 of 3 steps complete for a fresh paid Community member", () => {
    const status = getMemberSetupStatus({
      membership: { tier_statuses: { community: { status: "active" } } },
    });

    expect(status.communityActive).toBe(true);
    expect(status.needsSetup).toBe(true);
    expect(status.completedCount).toBe(0);
    expect(status.totalCount).toBe(3);
    expect(status.remainingCount).toBe(3);
    expect(status.progressPercent).toBe(0);
    expect(status.nextStepHref).toBe("/account/onboarding?step=core");
  });

  it("advances step-by-step from 33% to 67% to 100%", () => {
    const step1Done = getMemberSetupStatus({
      ...fullCoreProfile,
      membership: { tier_statuses: { community: { status: "active" } } },
    });
    expect(step1Done.completedCount).toBe(1);
    expect(step1Done.remainingCount).toBe(2);
    expect(step1Done.progressPercent).toBe(33);
    expect(step1Done.nextStepHref).toBe("/account/onboarding?step=safety");

    const step2Done = getMemberSetupStatus({
      ...fullCoreProfile,
      ...fullSafety,
      membership: { tier_statuses: { community: { status: "active" } } },
    });
    expect(step2Done.completedCount).toBe(2);
    expect(step2Done.remainingCount).toBe(1);
    expect(step2Done.progressPercent).toBe(67);
    expect(step2Done.nextStepHref).toBe("/account/onboarding?step=swim");

    const allDone = getMemberSetupStatus({
      ...fullCoreProfile,
      ...fullSafety,
      ...fullSwim,
      membership: { tier_statuses: { community: { status: "active" } } },
    });
    expect(allDone.needsSetup).toBe(false);
    expect(allDone.completedCount).toBe(3);
    expect(allDone.remainingCount).toBe(0);
    expect(allDone.progressPercent).toBe(100);
  });

  it("adds Club availability step when member has Club context", () => {
    const status = getMemberSetupStatus({
      ...fullCoreProfile,
      ...fullSafety,
      ...fullSwim,
      membership: {
        tier_statuses: {
          community: { status: "active" },
          club: { status: "active" },
        },
      },
    });

    expect(status.clubContext).toBe(true);
    expect(status.totalCount).toBe(4);
    expect(status.completedCount).toBe(3);
    expect(status.needsSetup).toBe(true);
    expect(status.nextStepHref).toBe("/account/onboarding?step=club");
  });
});
