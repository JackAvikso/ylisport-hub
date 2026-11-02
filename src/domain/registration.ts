export type RegistrationRole =
  "admin" | "entrant" | "representative" | "awarder" | "director";
export type EntryCategory = "M" | "N" | "mixed";

export function deriveEntryCategory(
  sexMode: "mixed" | "separate",
  sexes: Array<"M" | "N">,
): EntryCategory | null {
  if (sexes.length === 0) return null;
  if (sexMode === "mixed") return "mixed";
  const unique = new Set(sexes);
  return unique.size === 1 ? sexes[0] : null;
}

export type RegistrationAvailability = {
  editable: boolean;
  reason:
    | "readonly"
    | "open"
    | "master_closed"
    | "sport_closed"
    | "paused"
    | "deadline_passed"
    | "locked"
    | "limit_full";
};

export function registrationAvailability(input: {
  role: RegistrationRole;
  masterOpen: boolean;
  sportOpen: boolean;
  paused: boolean;
  deadline: Date;
  now: Date;
  lockedByOther: boolean;
  used: number;
  limit: number;
}): RegistrationAvailability {
  if (input.role === "director" || input.role === "awarder")
    return { editable: false, reason: "readonly" };
  if (input.lockedByOther) return { editable: false, reason: "locked" };
  if (input.role !== "representative")
    return { editable: true, reason: "open" };
  if (!input.masterOpen) return { editable: false, reason: "master_closed" };
  if (!input.sportOpen) return { editable: false, reason: "sport_closed" };
  if (input.paused) return { editable: false, reason: "paused" };
  if (input.deadline <= input.now)
    return { editable: false, reason: "deadline_passed" };
  if (input.used >= input.limit)
    return { editable: false, reason: "limit_full" };
  return { editable: true, reason: "open" };
}

export function registrationWarnings(input: {
  representedInstitutionId: string;
  participantInstitutionIds: Array<string | null>;
  duplicateOnSport: boolean;
  overLimit: boolean;
}): string[] {
  const warnings: string[] = [];
  if (
    input.participantInstitutionIds.some(
      (id) => id !== input.representedInstitutionId,
    )
  )
    warnings.push("MEMBER_FROM_OTHER_INSTITUTION");
  if (input.duplicateOnSport) warnings.push("PARTICIPANT_ALREADY_REGISTERED");
  if (input.overLimit) warnings.push("REGISTRATION_LIMIT_EXCEEDED");
  return warnings;
}
