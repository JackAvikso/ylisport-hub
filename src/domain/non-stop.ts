export type NonStopValues = {
  startCentiseconds: number | null;
  finishCentiseconds: number | null;
  elapsedCentiseconds?: number | null;
  shotPutCentimeters: number | null;
  longJumpCentimeters: number | null;
};

export function nonStopPoints(values: NonStopValues) {
  if (
    (values.startCentiseconds == null) !==
    (values.finishCentiseconds == null)
  )
    throw new Error("Jooksu jaoks sisesta nii stardi- kui ka lõpuaeg.");
  const elapsedCentiseconds =
    values.startCentiseconds == null || values.finishCentiseconds == null
      ? (values.elapsedCentiseconds ?? null)
      : values.finishCentiseconds - values.startCentiseconds;
  if (
    elapsedCentiseconds != null &&
    (elapsedCentiseconds < 0 || !Number.isInteger(elapsedCentiseconds))
  )
    throw new Error(
      "Netoaeg peab olema mittenegatiivne sajandiksekundite arv.",
    );
  if (
    values.startCentiseconds != null &&
    elapsedCentiseconds != null &&
    elapsedCentiseconds <= 0
  )
    throw new Error("Lõpuaeg peab olema stardiajast hilisem samal päeval.");
  const run =
    elapsedCentiseconds == null || elapsedCentiseconds >= 10_200
      ? 0
      : Math.floor(1.53775 * (102 - elapsedCentiseconds / 100) ** 1.81);
  const shot =
    values.shotPutCentimeters == null || values.shotPutCentimeters <= 150
      ? 0
      : Math.floor(51.39 * (values.shotPutCentimeters / 100 - 1.5) ** 1.05);
  const jump =
    values.longJumpCentimeters == null || values.longJumpCentimeters <= 220
      ? 0
      : Math.floor(0.14354 * (values.longJumpCentimeters - 220) ** 1.4);
  return { elapsedCentiseconds, run, shot, jump, total: run + shot + jump };
}

export function parseNonStopDistance(value: string): number | null | undefined {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return undefined;
  const centimeters = Math.round(Number(normalized) * 100);
  return centimeters >= 0 && centimeters <= 100_000 ? centimeters : undefined;
}

export function nonStopStatus(values: NonStopValues): "missing" | "valid" {
  return values.startCentiseconds != null ||
    values.finishCentiseconds != null ||
    values.elapsedCentiseconds != null ||
    values.shotPutCentimeters != null ||
    values.longJumpCentimeters != null
    ? "valid"
    : "missing";
}
