import { useState } from "react";
import { AppSelect } from "@/components/app-select";
import type { CombinedStage } from "@/domain/combined-stages";

export function CombinedStageFields({
  initial,
}: {
  initial?: CombinedStage[] | null;
}) {
  const [count, setCount] = useState(initial?.length ?? 2);
  const [stages, setStages] = useState<CombinedStage[]>(initial ?? []);
  return (
    <fieldset className="combined-stage-settings span-two">
      <legend>Vahetulemused</legend>
      <label>
        Vahetulemuste arv
        <AppSelect
          name="combinedStageCount"
          value={count}
          onChange={(event) => setCount(Number(event.target.value))}
        >
          {Array.from({ length: 29 }, (_, index) => index + 2).map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </AppSelect>
      </label>
      {Array.from({ length: count }, (_, index) => {
        const stage = stages[index] ?? {
          kind: "place",
          direction: "ascending",
        };
        const changeStage = (next: CombinedStage) =>
          setStages((current) => {
            const updated = [...current];
            updated[index] = next;
            return updated;
          });
        return (
          <div className="combined-stage-setting" key={index}>
            <label>
              Vahetulemuse {index + 1} nimi
              <input
                name={"stageName" + index}
                value={stage.name ?? ""}
                placeholder={"Vahetulemus " + (index + 1)}
                maxLength={80}
                onChange={(event) =>
                  changeStage({ ...stage, name: event.currentTarget.value })
                }
              />
            </label>
            <label>
              Tüüp
              <AppSelect
                name={`stageKind${index}`}
                value={stage.kind}
                onChange={(event) => {
                  const kind = event.target.value as CombinedStage["kind"];
                  changeStage({
                    ...stage,
                    kind,
                    direction:
                      kind === "points" || kind === "distance"
                        ? "descending"
                        : "ascending",
                  });
                }}
              >
                <option value="place">Koht</option>
                <option value="time">Aeg</option>
                <option value="points">Punktid</option>
                <option value="distance">Kaugus</option>
              </AppSelect>
            </label>
            {stage.kind === "distance" ? (
              <label>
                Mõõtühik
                <AppSelect
                  name={`stageUnit${index}`}
                  value={stage.unit ?? "m"}
                  onChange={(event) =>
                    changeStage({
                      ...stage,
                      unit: event.target.value as "cm" | "m",
                    })
                  }
                >
                  <option value="m">m</option>
                  <option value="cm">cm</option>
                </AppSelect>
              </label>
            ) : null}
            {stage.kind !== "place" ? (
              <label>
                Parem tulemus
                <AppSelect
                  name={`stageDirection${index}`}
                  value={stage.direction}
                  onChange={(event) =>
                    changeStage({
                      ...stage,
                      direction: event.target
                        .value as CombinedStage["direction"],
                    })
                  }
                >
                  <option value="ascending">
                    {stage.kind === "time"
                      ? "Kiirem aeg"
                      : stage.kind === "distance"
                        ? "Väiksem tulemus"
                        : "Vähem punkte"}
                  </option>
                  <option value="descending">
                    {stage.kind === "time"
                      ? "Aeglasem aeg"
                      : stage.kind === "distance"
                        ? "Suurem tulemus"
                        : "Rohkem punkte"}
                  </option>
                </AppSelect>
              </label>
            ) : null}
          </div>
        );
      })}
    </fieldset>
  );
}
