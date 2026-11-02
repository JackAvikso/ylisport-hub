export function teamWomenError(
  sport: { form: string; teamMinWomen?: number | null },
  members: readonly { sex: string | null }[],
): string | null {
  const minimum = sport.teamMinWomen ?? 0;
  if (sport.form !== "team" || minimum === 0) return null;
  const count = members.filter((member) => member.sex === "N").length;
  return count < minimum
    ? "Võistkonnas peab olema vähemalt " +
        minimum +
        " naisosalejat (valitud " +
        count +
        ")."
    : null;
}

export function resolveTeamSchool(
  sport: { form: string; allowMixedInstitutions: boolean },
  members: readonly { institutionId: string | null }[],
  chosen: string,
  representative = false,
):
  | { institutionId: string; error?: never }
  | { error: string; institutionId?: never } {
  const ids = [
    ...new Set(
      members.map((m) => m.institutionId).filter((id): id is string => !!id),
    ),
  ];
  if (!ids.length) return { error: "Vali kõrgkooliga osalejad." };
  if (ids.length === 1) {
    if (representative && chosen !== ids[0])
      return { error: "Tiimis peab olema registreeriva kõrgkooli osaleja." };
    return { institutionId: ids[0] };
  }
  if (sport.form !== "team")
    return {
      error:
        "Sellel spordialal peavad kõik võistkonna liikmed olema samast kõrgkoolist.",
    };
  if (!ids.includes(chosen))
    return {
      error: "Vali punktide saajaks mõni võistkonna liikmete kõrgkool.",
    };
  return { institutionId: chosen };
}
