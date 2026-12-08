export const sportResultOptions = [
  { value: "points", label: "Punktid" },
  { value: "manual_place", label: "Koht käsitsi" },
  { value: "time", label: "Aeg (lõpuaeg)" },
  { value: "time_separate_start", label: "Aeg (stardi- ja lõpuaeg)" },
  { value: "points_and_time", label: "Tulemus + aeg (lõpuaeg)" },
  {
    value: "points_and_time_separate_start",
    label: "Tulemus + aeg (stardi- ja lõpuaeg)",
  },
  { value: "distance", label: "Kaugus" },
  { value: "non_stop", label: "Non-Stop" },
  { value: "combined_stages", label: "Kombineeri" },
] as const;

export type SportResultOption = (typeof sportResultOptions)[number]["value"];
type StoredResultType =
  | "points"
  | "manual_place"
  | "time"
  | "points_and_time"
  | "non_stop"
  | "combined_stages";

export function sportResultOptionFromSettings(
  resultType: StoredResultType,
  timeHasSeparateStart: boolean,
  distanceUnit?: string | null,
): SportResultOption {
  if (resultType === "points" && distanceUnit) return "distance";
  if (timeHasSeparateStart && resultType === "time")
    return "time_separate_start";
  if (timeHasSeparateStart && resultType === "points_and_time")
    return "points_and_time_separate_start";
  return resultType;
}

export function sportResultSettingsFromOption(option: string) {
  if (option === "distance")
    return { resultType: "points", timeHasSeparateStart: false };
  if (option === "time_separate_start")
    return { resultType: "time", timeHasSeparateStart: true };
  if (option === "points_and_time_separate_start")
    return { resultType: "points_and_time", timeHasSeparateStart: true };
  return { resultType: option, timeHasSeparateStart: false };
}

export function sportResultOptionLabel(
  resultType: StoredResultType,
  timeHasSeparateStart: boolean,
  distanceUnit?: string | null,
): string {
  const option = sportResultOptionFromSettings(
    resultType,
    timeHasSeparateStart,
    distanceUnit,
  );
  return sportResultOptions.find((item) => item.value === option)!.label;
}
