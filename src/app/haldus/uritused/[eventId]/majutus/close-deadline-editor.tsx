"use client";

export function CloseDeadlineEditor() {
  return (
    <button
      className="secondary-button"
      type="button"
      onClick={(event) => {
        const editor = event.currentTarget.closest("details");
        if (!editor) return;
        editor.open = false;
        editor.querySelector("summary")?.focus();
      }}
    >
      Sulge
    </button>
  );
}
