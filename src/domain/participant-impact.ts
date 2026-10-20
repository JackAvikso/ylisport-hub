export function canRemoveTeamMember(
  currentMembers: number,
  minimum: number,
): boolean {
  if (
    !Number.isInteger(currentMembers) ||
    !Number.isInteger(minimum) ||
    currentMembers < 0 ||
    minimum < 2
  )
    throw new Error(
      "Võistkonna liikmete arv ja miinimum peavad olema korrektsed.",
    );
  return currentMembers - 1 >= minimum;
}
