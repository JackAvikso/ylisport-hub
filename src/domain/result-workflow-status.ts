export type ResultLifecycle = "empty" | "editing" | "locked" | "final";
export type ResultPublicationState = "hidden" | "preliminary" | "final" | null;
export type VisibleResultStatus =
  "empty" | "in-progress" | "preliminary" | "final";

export function visibleResultStatus(
  lifecycle: ResultLifecycle,
  publication: ResultPublicationState,
): VisibleResultStatus {
  if (lifecycle === "final" || publication === "final") return "final";
  if (publication === "preliminary") return "preliminary";
  if (lifecycle === "empty") return "empty";
  return "in-progress";
}

export const resultStatusLabels: Record<VisibleResultStatus, string> = {
  empty: "Tulemused puuduvad",
  "in-progress": "Sisestamine pooleli",
  preliminary: "Esialgsed avaldatud",
  final: "Lõplik",
};
