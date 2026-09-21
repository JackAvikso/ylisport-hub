import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { auditLogs, institutions, participants } from "@/db/schema";
import { parseParticipantWorkbook } from "@/domain/participant-import";

function normalizeInstitutionName(name: string): string {
  return name.trim().toLocaleLowerCase("et-EE").replace(/\s+/g, " ");
}

type ImportSummary = {
  imported: number;
  valid: number;
  invalid: number;
  headerErrors: string[];
  rowErrors: Array<{ rowNumber: number; errors: string[] }>;
};

export async function importParticipants(input: {
  eventId: string;
  actorUserId: string;
  file: ArrayBuffer;
}): Promise<ImportSummary> {
  const db = getDatabase();
  const existing = await db
    .select({ externalId: participants.externalId })
    .from(participants)
    .where(
      and(
        eq(participants.eventId, input.eventId),
        isNotNull(participants.externalId),
      ),
    );
  const existingIds = new Set(
    existing.flatMap((row) => (row.externalId ? [row.externalId] : [])),
  );
  const parsed = await parseParticipantWorkbook(input.file, existingIds);
  if (parsed.headerErrors.length > 0) {
    return {
      imported: 0,
      valid: 0,
      invalid: 0,
      headerErrors: parsed.headerErrors,
      rowErrors: [],
    };
  }

  await db.transaction(async (tx) => {
    const schoolNames = [
      ...new Set(
        parsed.rows.flatMap((row) =>
          row.institutionName ? [row.institutionName] : [],
        ),
      ),
    ];
    const schoolIds = new Map<string, string>();
    for (const name of schoolNames) {
      const normalizedName = normalizeInstitutionName(name);
      const [school] = await tx
        .insert(institutions)
        .values({ eventId: input.eventId, name, normalizedName })
        .onConflictDoUpdate({
          target: [institutions.eventId, institutions.normalizedName],
          set: { name, updatedAt: new Date() },
        })
        .returning({ id: institutions.id });
      schoolIds.set(normalizedName, school.id);
    }

    for (const row of parsed.rows) {
      await tx.insert(participants).values({
        eventId: input.eventId,
        externalId: row.externalId,
        fullName: row.fullName,
        sex: row.sex,
        institutionId: row.institutionName
          ? schoolIds.get(normalizeInstitutionName(row.institutionName))
          : null,
        comment: row.comment,
        sourceRow: row.rowNumber,
        hasImportError: row.errors.length > 0,
        importErrors: row.errors,
      });
    }

    await tx.insert(auditLogs).values({
      eventId: input.eventId,
      actorUserId: input.actorUserId,
      action: "participants.imported",
      entityType: "participant_import",
      nextValue: {
        imported: parsed.rows.length,
        initialInvalid: parsed.rows.filter((row) => row.errors.length > 0)
          .length,
      },
    });
  });

  await recomputeParticipantErrors(input.eventId);
  const rowErrors = parsed.rows
    .filter((row) => row.errors.length > 0)
    .map((row) => ({ rowNumber: row.rowNumber, errors: row.errors }));
  return {
    imported: parsed.rows.length,
    valid: parsed.rows.length - rowErrors.length,
    invalid: rowErrors.length,
    headerErrors: [],
    rowErrors,
  };
}

export async function recomputeParticipantErrors(
  eventId: string,
): Promise<void> {
  const db = getDatabase();
  const rows = await db
    .select({
      id: participants.id,
      externalId: participants.externalId,
      fullName: participants.fullName,
      sex: participants.sex,
      institutionId: participants.institutionId,
    })
    .from(participants)
    .where(eq(participants.eventId, eventId));

  const idCounts = new Map<string, number>();
  for (const row of rows) {
    if (row.externalId)
      idCounts.set(row.externalId, (idCounts.get(row.externalId) ?? 0) + 1);
  }

  await db.transaction(async (tx) => {
    for (const row of rows) {
      const errors: string[] = [];
      if (!row.externalId?.trim()) errors.push("ID puudub");
      else if ((idCounts.get(row.externalId) ?? 0) > 1)
        errors.push("ID kordub");
      if (!row.fullName?.trim()) errors.push("Nimi puudub");
      if (!row.sex) errors.push("Sugu puudub või ei ole M/N");
      if (!row.institutionId) errors.push("Kõrgkool puudub");
      await tx
        .update(participants)
        .set({
          hasImportError: errors.length > 0,
          importErrors: errors,
          updatedAt: new Date(),
        })
        .where(eq(participants.id, row.id));
    }
  });
}

export async function findParticipantIds(
  eventId: string,
  ids: readonly string[],
) {
  if (ids.length === 0) return [];
  return getDatabase()
    .select({
      id: participants.id,
      externalId: participants.externalId,
      hasImportError: participants.hasImportError,
    })
    .from(participants)
    .where(
      and(
        eq(participants.eventId, eventId),
        inArray(participants.externalId, [...ids]),
      ),
    );
}
