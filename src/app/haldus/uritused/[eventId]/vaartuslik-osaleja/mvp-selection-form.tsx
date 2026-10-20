"use client";

import { useRef, useState } from "react";
import { ParticipantPicker } from "../registreerimine/[sportId]/participant-picker";
import { saveMvpSelectionAction, type MvpSelectionState } from "./mvp-actions";

type ParticipantOption = {
  id: string;
  externalId: string;
  fullName: string;
  sex: "M" | "N";
  institutionId: string;
  institutionName: string;
};

export function MvpSelectionForm({
  eventId,
  institutionId,
  initial,
}: {
  eventId: string;
  institutionId: string;
  initial?: ParticipantOption;
}) {
  const [selected, setSelected] = useState<ParticipantOption[]>(
    initial ? [initial] : [],
  );
  const [feedback, setFeedback] = useState<MvpSelectionState>({});
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  async function saveSelection(next: ParticipantOption[]) {
    if (savingRef.current) return;
    savingRef.current = true;
    const previous = selected;
    setSelected(next);
    setFeedback({});
    setSaving(true);

    const formData = new FormData();
    formData.set("eventId", eventId);
    formData.set("participantId", next[0]?.id ?? "");
    try {
      const result = await saveMvpSelectionAction({}, formData);
      if (result.error) setSelected(previous);
      setFeedback(result);
    } catch {
      setSelected(previous);
      setFeedback({
        error: "Valikut ei õnnestunud salvestada. Proovi uuesti.",
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="mvp-selection-form">
      <ParticipantPicker
        disabled={saving}
        eventId={eventId}
        institutionId={institutionId}
        multiple={false}
        maximum={1}
        onSelectionChange={saveSelection}
        value={selected}
      />
      <div aria-live="polite">
        {saving ? <p className="form-note">Salvestan valikut…</p> : null}
        {feedback.error ? <p className="form-error">{feedback.error}</p> : null}
        {feedback.success ? (
          <p className="form-success">{feedback.success}</p>
        ) : null}
      </div>
    </div>
  );
}
