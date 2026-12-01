import { hasAcademyReadiness as isAcademyReadinessComplete } from "@/lib/academy-readiness";
import { getRequestedTiers, hasTierContext, isTierPaid } from "@/lib/tiers";

export type SetupStepKey = "core" | "safety" | "swim" | "club" | "academy";

export type SetupStepStatus = {
  key: SetupStepKey;
  label: string;
  description: string;
  complete: boolean;
  href: string;
};

export type MemberSetupStatus = {
  needsSetup: boolean;
  communityActive: boolean;
  clubContext: boolean;
  academyContext: boolean;
  hasCoreProfile: boolean;
  hasSafetyLogistics: boolean;
  hasSwimBackground: boolean;
  hasClubReadiness: boolean;
  hasAcademyReadiness: boolean;
  steps: SetupStepStatus[];
  completedCount: number;
  totalCount: number;
  remainingCount: number;
  progressPercent: number;
  nextStepHref: string;
};

type SetupMemberLike = {
  profile_photo_media_id?: string | null;
  profile?: {
    phone?: string | null;
    gender?: string | null;
    date_of_birth?: string | null;
    country?: string | null;
    city?: string | null;
    time_zone?: string | null;
    swim_level?: string | null;
    deep_water_comfort?: string | null;
    personal_goals?: string | null;
  } | null;
  emergency_contact?: {
    name?: string | null;
    contact_relationship?: string | null;
    phone?: string | null;
  } | null;
  availability?: {
    preferred_locations?: string[] | null;
    preferred_times?: string[] | null;
    available_days?: string[] | null;
  } | null;
  membership?: Record<string, unknown> | null;
} | null | undefined;

/**
 * Single source of truth for member swim-setup completeness shared by
 * MemberLayout (sidebar badge + slim top nudge bar), Dashboard (/account),
 * and Billing (pending bank transfer setup prompt).
 */
export function getMemberSetupStatus(member: SetupMemberLike): MemberSetupStatus {
  if (!member) {
    const fallbackSteps: SetupStepStatus[] = [
      {
        key: "core",
        label: "Core profile & photo",
        description: "Photo, contact details, location, and time zone",
        complete: false,
        href: "/account/onboarding?step=core",
      },
      {
        key: "safety",
        label: "Emergency contact & preferred pools",
        description: "Safety contact plus your usual swim areas and times",
        complete: false,
        href: "/account/onboarding?step=safety",
      },
      {
        key: "swim",
        label: "Swimming background & goals",
        description: "Current swim level, deep-water comfort, and goals",
        complete: false,
        href: "/account/onboarding?step=swim",
      },
    ];
    return {
      needsSetup: true,
      communityActive: false,
      clubContext: false,
      academyContext: false,
      hasCoreProfile: false,
      hasSafetyLogistics: false,
      hasSwimBackground: false,
      hasClubReadiness: true,
      hasAcademyReadiness: true,
      steps: fallbackSteps,
      completedCount: 0,
      totalCount: fallbackSteps.length,
      remainingCount: fallbackSteps.length,
      progressPercent: 0,
      nextStepHref: "/account/onboarding",
    };
  }

  const profile = member.profile ?? {};
  const emergency = member.emergency_contact ?? {};
  const availability = member.availability ?? {};
  const membership = (member.membership ?? {}) as Parameters<typeof isAcademyReadinessComplete>[0];

  const communityActive = isTierPaid(member as Parameters<typeof isTierPaid>[0], "community");
  const requestedTiers = getRequestedTiers(member as Parameters<typeof getRequestedTiers>[0]);
  const wantsAcademy = requestedTiers.includes("academy");
  const wantsClub = requestedTiers.includes("club");

  const clubContext =
    wantsClub || hasTierContext(member as Parameters<typeof hasTierContext>[0], "club");
  const academyContext =
    wantsAcademy || hasTierContext(member as Parameters<typeof hasTierContext>[0], "academy");

  const hasCoreProfile = Boolean(
    member.profile_photo_media_id &&
      profile.gender &&
      profile.date_of_birth &&
      profile.phone &&
      profile.country &&
      profile.city &&
      profile.time_zone
  );

  const hasSafetyLogistics = Boolean(
    emergency.name &&
      emergency.contact_relationship &&
      emergency.phone &&
      availability.preferred_locations &&
      availability.preferred_locations.length > 0 &&
      availability.preferred_times &&
      availability.preferred_times.length > 0
  );

  const hasSwimBackground = Boolean(
    profile.swim_level &&
      profile.deep_water_comfort &&
      profile.personal_goals &&
      String(profile.personal_goals).trim()
  );

  const hasClubReadiness =
    !clubContext || Boolean(availability.available_days && availability.available_days.length > 0);

  const hasAcademyReadiness = !academyContext || isAcademyReadinessComplete(membership);

  const steps: SetupStepStatus[] = [
    {
      key: "core",
      label: "Core profile & photo",
      description: "Profile photo, phone, location, and time zone",
      complete: hasCoreProfile,
      href: "/account/onboarding?step=core",
    },
    {
      key: "safety",
      label: "Emergency contact & preferred pools",
      description: "Emergency contact, pool areas, and swim times",
      complete: hasSafetyLogistics,
      href: "/account/onboarding?step=safety",
    },
    {
      key: "swim",
      label: "Swimming background & goals",
      description: "Swim level, deep-water comfort, and personal goals",
      complete: hasSwimBackground,
      href: "/account/onboarding?step=swim",
    },
  ];

  if (clubContext) {
    steps.push({
      key: "club",
      label: "Club schedule availability",
      description: "Days you can attend weekly Club sessions",
      complete: hasClubReadiness,
      href: "/account/onboarding?step=club",
    });
  }

  if (academyContext) {
    steps.push({
      key: "academy",
      label: "Academy readiness",
      description: "Current skills, goals, and coaching preferences",
      complete: hasAcademyReadiness,
      href: "/account/onboarding?step=academy",
    });
  }

  const completedCount = steps.filter((step) => step.complete).length;
  const totalCount = steps.length;
  const remainingCount = totalCount - completedCount;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;
  const firstIncomplete = steps.find((step) => !step.complete);

  return {
    needsSetup: remainingCount > 0,
    communityActive,
    clubContext,
    academyContext,
    hasCoreProfile,
    hasSafetyLogistics,
    hasSwimBackground,
    hasClubReadiness,
    hasAcademyReadiness,
    steps,
    completedCount,
    totalCount,
    remainingCount,
    progressPercent,
    nextStepHref: firstIncomplete?.href ?? "/account/onboarding",
  };
}
