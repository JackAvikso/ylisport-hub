import { AppSelect } from "@/components/app-select";

export function SportTimeDirectionField({
  defaultValue = "ascending",
}: {
  defaultValue?: "ascending" | "descending";
}) {
  return (
    <label className="span-two">
      Aja paremusjärjestus
      <AppSelect name="timeDirection" defaultValue={defaultValue}>
        <option value="ascending">Kiirem aeg parem</option>
        <option value="descending">Aeglasem aeg parem</option>
      </AppSelect>
    </label>
  );
}
