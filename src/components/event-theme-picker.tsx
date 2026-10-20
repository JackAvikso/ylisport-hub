import { eventThemeColors } from "@/domain/event";

export function EventThemePicker({ value }: { value: string }) {
  return (
    <fieldset className="event-theme-picker span-two">
      <legend>Ürituse värv</legend>
      <div className="event-theme-options">
        {eventThemeColors.map((color) => (
          <label className="event-theme-option" key={color}>
            <input
              name="themeColor"
              type="radio"
              value={color}
              defaultChecked={value === color}
              required
            />
            <span
              className="event-theme-swatch"
              style={{ backgroundColor: color }}
            />
            <span>{color}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
