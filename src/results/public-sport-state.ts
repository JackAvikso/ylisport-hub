export function publicSportState(
  showLivePreliminary: boolean | null,
  publicationState?: "hidden" | "preliminary" | "final",
  resultLifecycle?: "empty" | "editing" | "locked" | "final",
): "hidden" | "editing" | "preliminary" | "final" {
  if (publicationState === "final") return "final";
  if (showLivePreliminary === true && resultLifecycle === "editing")
    return "editing";
  return (showLivePreliminary ?? publicationState === "preliminary")
    ? "preliminary"
    : "hidden";
}
