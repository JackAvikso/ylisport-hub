export const sportResultOptions = [
  { value: "points", label: "Punktid" },
  { value: "non_stop", label: "Non-Stop" },
  { value: "manual_place", label: "Koht käsitsi" },
  { value: "time", label: "Aeg (lõpuaeg)" },
  { value: "time_separate_start", label: "Aeg (stardi- ja lõpuaeg)" },
  { value: "points_and_time", label: "Tulemus + aeg (lõpuaeg)" },
  {
    value: "points_and_time_separate_start",
    label: "Tulemus + aeg (stardi- ja lõpuaeg)",
  },
] as const;

export type SportResultOption = (typeof sportResultOptions)[number]["value"];
type StoredResultType =
  "points" | "manual_place" | "time" | "points_and_time" | "non_stop";

export function sportResultOptionFromSettings(
  resultType: StoredResultType,
  timeHasSeparateStart: boolean,
): SportResultOption {
  if (timeHasSeparateStart && resultType === "time")
    return "time_separate_start";
  if (timeHasSeparateStart && resultType === "points_and_time")
    return "points_and_time_separate_start";
  return resultType;
}

export function sportResultSettingsFromOption(option: string) {
  if (option === "time_separate_start")
    return { resultType: "time", timeHasSeparateStart: true };
  if (option === "points_and_time_separate_start")
    return { resultType: "points_and_time", timeHasSeparateStart: true };
  return { resultType: option, timeHasSeparateStart: false };
}

export function sportResultOptionLabel(
  resultType: StoredResultType,
  timeHasSeparateStart: boolean,
): string {
  const option = sportResultOptionFromSettings(
    resultType,
    timeHasSeparateStart,
  );
  return sportResultOptions.find((item) => item.value === option)!.label;
}
