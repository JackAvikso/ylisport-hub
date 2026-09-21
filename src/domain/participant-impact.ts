export type RemainingTeamAction = "delete" | "incomplete" | "registered";

export function remainingTeamAction(memberCount: number): RemainingTeamAction {
  if (!Number.isInteger(memberCount) || memberCount < 0)
    throw new Error("Liikmete arv ei saa olla negatiivne ega murdarv.");
  if (memberCount === 0) return "delete";
  if (memberCount === 1) return "incomplete";
  return "registered";
}
