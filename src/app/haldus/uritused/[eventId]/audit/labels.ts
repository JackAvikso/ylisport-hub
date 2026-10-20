const actionLabels: Record<string, string> = {
  "event.created": "Üritus loodi",
  "event.updated": "Ürituse üldandmeid muudeti",
  "event.activity_minimum_updated":
    "Aktiivsusarvestuse osalejate alampiiri muudeti",
  "event.finished": "Üritus lõpetati",
  "event.reopened": "Üritus avati uuesti",
  "event.registration_opened": "Eelregistreerimine avati",
  "event.registration_closed": "Eelregistreerimine suleti",
  "event_user.assigned": "Kasutajale määrati ürituse roll",
  "event_user.removed": "Kasutaja eemaldati ürituselt",
  "user.created": "Kasutaja loodi",
  "user.blocked": "Kasutaja blokeeriti",
  "user.unblocked": "Kasutaja blokeering eemaldati",
  "user.password_reset": "Kasutaja parool lähtestati",
  "sport.created": "Spordiala lisati",
  "sport.deleted": "Spordiala kustutati",
  "sport.reordered": "Spordialade järjekorda muudeti",
  "sport.settings_updated": "Spordiala seadeid muudeti",
  "sport.start_time_updated": "Spordiala algusaega muudeti",
  "sport.team_size_updated": "Võistkonna suurust muudeti",
  "sport.registration_paused": "Spordiala registreerimine peatati",
  "sport.registration_resumed": "Spordiala registreerimine avati uuesti",
  "sport.lock_force_released": "Spordiala muutmislukk vabastati",
  "participants.imported": "Osalejad imporditi",
  "participant.created": "Osaleja lisati",
  "participant.updated": "Osaleja andmeid muudeti",
  "participant.deleted": "Osaleja kustutati",
  "registration_limits.updated": "Registreerimislimiite muudeti",
  "registration.created": "Registreering lisati",
  "registration.updated": "Registreeringut muudeti",
  "registration.deleted": "Registreering kustutati",
  "representative.mvp_selected": "Väärtuslik osaleja valiti",
  "results.participant_added": "Tulemuste juurde lisati osaleja",
  "result.updated": "Tulemust muudeti",
  "results.cleared": "Tulemused kustutati",
  "results.imported": "Tulemused imporditi",
  "results.locked": "Tulemuste sisestamine peatati",
  "results.preliminary_published": "Esialgsed tulemused avaldati",
  "results.taken_down_for_editing": "Tulemused võeti muutmiseks maha",
  "results.finalized": "Lõplikud tulemused kinnitati",
  "results.final_published": "Lõplikud tulemused avaldati",
  "result_error.note_updated": "Veateate märkust muudeti",
  "result_error.resolved": "Veateade lahendati",
  "system_issue.archived": "Süsteemiteade arhiveeriti",
  "performance.published": "Paremusjärjestus avaldati",
  "performance.unpublished": "Paremusjärjestuse avaldamine lõpetati",
  "activity.published": "Aktiivsusarvestus avaldati",
  "activity.unpublished": "Aktiivsusarvestuse avaldamine lõpetati",
  "award_review.checked": "Autasustamise märge lisati",
  "award_review.unchecked": "Autasustamise märge eemaldati",
};

const entityLabels: Record<string, string> = {
  entry: "Registreering",
  award_review: "Autasustamise märge",
  event: "Üritus",
  event_user: "Ürituse kasutaja",
  participant: "Osaleja",
  participant_import: "Osalejate import",
  publication: "Avaldamine",
  result_error_report: "Veateade",
  sport: "Spordiala",
  system_issue: "Süsteemiteade",
  user: "Kasutaja",
};

export function auditActionLabel(action: string) {
  return actionLabels[action] ?? `Muu tegevus (${action})`;
}

export function auditEntityLabel(entityType: string) {
  return entityLabels[entityType] ?? entityType;
}
