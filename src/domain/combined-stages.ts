import { assignPlaceRanges } from "./scoring";

export type CombinedStage = {
  name?: string;
  kind: "place" | "time" | "points" | "distance";
  unit?: "cm" | "m";
  direction: "ascending" | "descending";
};

export type CombinedStageScore = {
  value: number | null;
  from: number | null;
  to: number | null;
  points: number;
};

export function scoreCombinedStages(
  stages: readonly CombinedStage[],
  rows: ReadonlyArray<{
    entryId: string;
    values?: Array<number | null> | null;
    eligible: boolean;
  }>,
) {
  const count = rows.length;
  const scores = new Map(
    rows
      .filter((row) => row.eligible)
      .map((row) => [
        row.entryId,
        { stages: [] as CombinedStageScore[], totalTwice: 0, wins: 0 },
      ]),
  );
  for (const [index, stage] of stages.entries()) {
    const ordered = rows
      .flatMap((row) => {
        const value = row.values?.[index];
        return row.eligible && value != null ? [{ ...row, value }] : [];
      })
      .sort((a, b) =>
        stage.direction === "descending"
          ? b.value - a.value
          : a.value - b.value,
      );
    const places = assignPlaceRanges(ordered, (a, b) => a.value === b.value);
    const scored = new Map(
      ordered.map(({ entryId, value }, i) => {
        const place = places[i];
        // A manually entered shared place occupies as many places as there are ties.
        const from = stage.kind === "place" ? value : place.from;
        const to = from + place.to - place.from;
        return [
          entryId,
          {
            value,
            from,
            to,
            points:
              (Math.max(1, count - from + 1) + Math.max(1, count - to + 1)) / 2,
          },
        ] as const;
      }),
    );
    for (const [id, score] of scores) {
      const item = scored.get(id) ?? {
        value: null,
        from: null,
        to: null,
        points: 1,
      };
      score.stages.push(item);
      score.totalTwice += item.points * 2;
      if (item.from === 1) score.wins++;
    }
  }
  return scores;
}

const numberFormat = new Intl.NumberFormat("et-EE", {
  maximumFractionDigits: 4,
});

export function formatCombinedNumber(value: number) {
  return numberFormat.format(value);
}

export function parseCombinedStageValue(
  raw: string,
  kind: CombinedStage["kind"],
) {
  const text = raw.trim().replace(",", ".");
  if (!text) return null;
  if (kind === "time") {
    const clock = /^(\d+):([0-5]\d)(?:\.(\d{1,2}))?$/.exec(text);
    const value = clock
      ? Number(clock[1]) * 6000 +
        Number(clock[2]) * 100 +
        Number((clock[3] ?? "").padEnd(2, "0"))
      : /^\d+(?:\.\d{1,2})?$/.test(text)
        ? Math.round(Number(text) * 100)
        : NaN;
    return Number.isSafeInteger(value) && value <= 2147483647
      ? value
      : undefined;
  }
  if (!(kind === "place" ? /^[1-9]\d*$/ : /^-?\d+(?:\.\d{1,4})?$/).test(text))
    return undefined;
  const value = Number(text);
  return Number.isFinite(value) && Math.abs(value) <= 1e10 ? value : undefined;
}

export function formatCombinedStageValue(
  value: number | null,
  kind: CombinedStage["kind"],
) {
  if (value == null) return "";
  if (kind !== "time") return formatCombinedNumber(value);
  const minutes = Math.floor(value / 6000);
  const seconds = String(Math.floor(value / 100) % 60).padStart(2, "0");
  const fraction = String(value % 100).padStart(2, "0");
  return minutes + ":" + seconds + "," + fraction;
}

export function combinedStageLabel(kind: CombinedStage["kind"]) {
  if (kind === "distance") return "Kaugus";
  return kind === "place" ? "Koht" : kind === "time" ? "Aeg" : "Punktid";
}

export function combinedStageResultText(
  stage: CombinedStage,
  score: CombinedStageScore | undefined,
) {
  if (!score) return "";
  const points = formatCombinedNumber(score.points) + " p";
  if (score.value === null) return "— · " + points;
  const place =
    score.from === score.to
      ? score.from + "."
      : score.from + ".–" + score.to + ".";
  return (
    formatCombinedStageValue(score.value, stage.kind) +
    (stage.kind === "distance" ? ` ${stage.unit ?? "m"}` : "") +
    " (" +
    place +
    " koht) · " +
    points
  );
}

export function combinedStageName(stage: CombinedStage, index: number) {
  return stage.name?.trim() || "Vahetulemus " + (index + 1);
}

export function combinedStageHeader(stage: CombinedStage, index: number) {
  return (
    "Vahetulemus " +
    (index + 1) +
    (stage.name?.trim() ? " · " + stage.name.trim() : "") +
    " (" +
    (stage.kind === "distance"
      ? `kaugus, ${stage.unit ?? "m"}`
      : combinedStageLabel(stage.kind).toLocaleLowerCase("et-EE")) +
    ")"
  );
}
