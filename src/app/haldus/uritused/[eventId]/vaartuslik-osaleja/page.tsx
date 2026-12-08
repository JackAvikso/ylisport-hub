import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireEventAccess } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  events,
  institutions,
  institutionMvpSelections,
  participants,
  representativeAssignments,
} from "@/db/schema";
import { MvpSelectionForm } from "./mvp-selection-form";

export default async function RepresentativeMvpPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const access = await requireEventAccess(eventId);
  if (access.role !== "representative") notFound();

  const db = getDatabase();
  const [[event], [assignment]] = await Promise.all([
    db.select().from(events).where(eq(events.id, eventId)).limit(1),
    db
      .select({
        institutionId: representativeAssignments.institutionId,
        institutionName: institutions.shortName,
      })
      .from(representativeAssignments)
      .innerJoin(
        institutions,
        eq(institutions.id, representativeAssignments.institutionId),
      )
      .where(
        and(
          eq(representativeAssignments.eventId, eventId),
          eq(representativeAssignments.userId, access.user.id),
        ),
      )
      .limit(1),
  ]);
  if (!event) notFound();
  if (!event.allowValuableParticipant) {
    if (access.role === "representative") notFound();
    return (
      <p className="data-panel">Üritusel ei ole lubatud väärtusliku valimine</p>
    );
  }

  const [mvpSelection] = assignment
    ? await db
        .select({
          id: participants.id,
          externalId: participants.externalId,
          fullName: participants.fullName,
          sex: participants.sex,
          institutionId: participants.institutionId,
          institutionName: institutions.shortName,
        })
        .from(institutionMvpSelections)
        .innerJoin(
          participants,
          eq(participants.id, institutionMvpSelections.participantId),
        )
        .innerJoin(
          institutions,
          eq(institutions.id, participants.institutionId),
        )
        .where(
          and(
            eq(institutionMvpSelections.eventId, eventId),
            eq(
              institutionMvpSelections.institutionId,
              assignment.institutionId,
            ),
          ),
        )
        .limit(1)
    : [undefined];

  return (
    <>
      <header className="page-header">
        <div>
          <span className="eyebrow">MINU KÕRGKOOL</span>
          <h1>Väärtusliku osaleja valimine</h1>
          <p>
            Iga kõrgkooli esindaja saab vabalt valida oma kõrgkooli osalejate
            seast väärtuslikuma osaleja. Tunnustuse võib anda sportlasele, kes
            on toonud kõrgkoolile palju punkte või aidanud muul viisil kaasa
            kõrgkooli osalemisele mängudel.
          </p>
          <p>
            Väärtuslikuma osaleja tunnustusega kaasneb tasuta pilet järgmistele
            sama hooaja mängudele: talimängude väärtuslikum osaleja saab tasuta
            pileti järgmistele talimängudele ja suvemängude väärtuslikum osaleja
            järgmistele suvemängudele.
          </p>
        </div>
      </header>
      {assignment ? (
        <section className="data-panel representative-tools">
          <div className="awards-section-heading">
            <div>
              <span className="eyebrow">{assignment.institutionName}</span>
              <h2>Väärtuslikem osaleja</h2>
            </div>
          </div>
          {event.representativeAwardsLockedAt || event.status === "finished" ? (
            mvpSelection ? (
              <div className="selected-mvp locked">
                <span className="state state-finished">Lukustatud</span>
                <strong>{mvpSelection.fullName}</strong>
                <span>
                  {mvpSelection.externalId} · {mvpSelection.sex} ·{" "}
                  {mvpSelection.institutionName}
                </span>
              </div>
            ) : (
              <p className="empty-state">Väärtuslikem osaleja valimata</p>
            )
          ) : (
            <MvpSelectionForm
              eventId={eventId}
              institutionId={assignment.institutionId}
              initial={
                mvpSelection?.id &&
                mvpSelection.externalId &&
                mvpSelection.fullName &&
                mvpSelection.sex &&
                mvpSelection.institutionId
                  ? {
                      id: mvpSelection.id,
                      externalId: mvpSelection.externalId,
                      fullName: mvpSelection.fullName,
                      sex: mvpSelection.sex,
                      institutionId: mvpSelection.institutionId,
                      institutionName: mvpSelection.institutionName,
                    }
                  : undefined
              }
            />
          )}
        </section>
      ) : (
        <p className="data-panel empty-state">
          Sinu kasutajale ei ole selle ürituse kõrgkooli määratud.
        </p>
      )}
    </>
  );
}
