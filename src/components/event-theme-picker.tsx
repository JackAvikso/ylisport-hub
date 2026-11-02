import { eventThemeColors } from "@/domain/event";

const colorNames: Record<(typeof eventThemeColors)[number], string> = {
  "#594388": "Lilla",
  "#24C9C5": "Türkiissinine",
  "#29B473": "Roheline",
};

export function EventThemePicker({ value }: { value: string }) {
  return (
    <fieldset className="event-theme-picker span-two">
      <legend>Ürituse värv</legend>
      <div className="event-theme-options">
        {eventThemeColors.map((color) => (
          <label className="event-theme-option" key={color}>
            <input
              aria-label={colorNames[color]}
              name="themeColor"
              type="radio"
              value={color}
              defaultChecked={value === color}
              required
            />
            <span
              aria-hidden="true"
              className="event-theme-swatch"
              style={{ backgroundColor: color }}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
