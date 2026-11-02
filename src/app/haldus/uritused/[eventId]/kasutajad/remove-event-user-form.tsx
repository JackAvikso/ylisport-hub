"use client";

import { removeEventUserAction } from "./actions";

export function RemoveEventUserForm({
  eventId,
  userId,
  username,
}: {
  eventId: string;
  userId: string;
  username: string;
}) {
  return (
    <form
      action={removeEventUserAction}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `Kas oled kindel, et soovid kasutaja ${username} eemaldada?`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input name="eventId" type="hidden" value={eventId} />
      <input name="userId" type="hidden" value={userId} />
      <button className="remove-button" type="submit">
        Eemalda
      </button>
    </form>
  );
}
