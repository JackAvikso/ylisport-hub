"use client";
import { AppSelect } from "./app-select";
export function TeamSchoolChoice({
  members,
  chosen,
  onChange,
  fixedSchool,
  schools,
  allowMixed,
}: {
  members: readonly { institutionId: string; institutionName: string }[];
  chosen: string;
  onChange: (id: string) => void;
  fixedSchool?: string;
  schools: { id: string; name: string }[];
  allowMixed: boolean;
}) {
  const ids = [...new Set(members.map((m) => m.institutionId))];
  const effective =
    fixedSchool ??
    (ids.length === 1 ? ids[0] : ids.includes(chosen) ? chosen : "");
  const name =
    schools.find((s) => s.id === effective)?.name ??
    members.find((m) => m.institutionId === effective)?.institutionName;
  return (
    <div>
      {fixedSchool || ids.length <= 1 ? (
        <input
          type="hidden"
          name="representedInstitutionId"
          value={effective ?? ""}
        />
      ) : (
        <label>
          Millisele kõrgkoolile lähevad tulemusarvestuse punktid?
          <AppSelect
            name="representedInstitutionId"
            required
            value={effective}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value="">Vali kõrgkool</option>
            {ids.map((id) => (
              <option key={id} value={id}>
                {schools.find((s) => s.id === id)?.name ??
                  members.find((m) => m.institutionId === id)?.institutionName}
              </option>
            ))}
          </AppSelect>
        </label>
      )}
      {name ? (
        <p>
          Tiimi tulemusarvestuse punktid lähevad: <strong>{name}</strong>
        </p>
      ) : (
        <p>Kõrgkool määratakse valitud osalejate järgi.</p>
      )}
      {ids.length > 1 && !allowMixed ? (
        <p role="alert" className="row-warning">
          Võistkonnas on eri kõrgkoolide liikmed. See hoiatus ei takista
          salvestamist.
        </p>
      ) : null}
    </div>
  );
}
