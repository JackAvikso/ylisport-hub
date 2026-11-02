import type { SportInput } from "./sport";
import { deriveEntryCategory } from "./registration";

export const settingsWarning = "SPORT_SETTINGS_CONFLICT";
export function checkSportRegistration(
  sport: SportInput,
  members: { sex: "M" | "N" | null; institutionId: string | null }[],
  institutionId: string | null,
) {
  const category = members.some((m) => !m.sex)
    ? null
    : deriveEntryCategory(
        sport.sexMode,
        members.map((m) => m.sex!),
      );
  const problems: string[] = [];
  if (!category) problems.push("Liikmete sooandmed ei sobi valitud arvestusse");
  if (sport.form === "team") {
    if (
      members.length < (sport.teamMinSize ?? 2) ||
      members.length > (sport.teamMaxSize ?? 50)
    )
      problems.push("Liikmete arv ei vasta uutele piiridele");
    if (members.filter((m) => m.sex === "N").length < (sport.teamMinWomen ?? 0))
      problems.push("Naisosalejate miinimum ei ole täidetud");
  }
  const warnings =
    sport.form === "team" &&
    members.some((member) => member.institutionId !== institutionId)
      ? ["Võistkonnas on eri kõrgkoolide liikmed."]
      : [];
  return { category, problems, warnings };
}
