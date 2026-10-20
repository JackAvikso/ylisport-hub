export function normalizeManualParticipantId(value: string): string | null {
  const id = value.trim();
  if (!/^\d{1,80}$/.test(id) || !/[1-9]/.test(id)) return null;
  return id.replace(/^0+/, "");
}
