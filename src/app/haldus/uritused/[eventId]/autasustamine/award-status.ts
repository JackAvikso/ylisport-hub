export type AwardStatus = "working" | "ready" | "awarded";

export const awardStatusLabels: Record<AwardStatus, string> = {
  working: "Töös",
  ready: "Valmis",
  awarded: "Autasustatud",
};
