"use server";

import { assertCan } from "@/auth/permissions";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireEventEditor } from "@/auth/session";
import { getDatabase } from "@/db/client";
import {
  auditLogs,
  resultErrorReports,
  systemIssueArchives,
} from "@/db/schema";
import { loadSystemIssues } from "@/issues/system-issues";

export async function resolveSystemIssueAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const issueKey = String(formData.get("issueKey") ?? "");
  const access = await requireEventEditor(eventId);
  assertCan(access.role, "issue:manage");
  const issue = (await loadSystemIssues([eventId])).find(
    (item) => item.eventId === eventId && item.key === issueKey,
  );
  if (!issue || issue.sourceResolvedAt) throw new Error("Veateadet ei leitud.");
  const db = getDatabase();
  await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(systemIssueArchives)
      .values({
        issueKey: issue.key,
        eventId: issue.eventId,
        sportId: issue.sportId,
        source: issue.source,
        title: issue.title,
        description: issue.description,
        href: issue.href,
        resolvedByUserId: access.user.id,
      })
      .onConflictDoNothing()
      .returning({ issueKey: systemIssueArchives.issueKey });
    if (inserted.length)
      await tx.insert(auditLogs).values({
        eventId: issue.eventId,
        actorUserId: access.user.id,
        action: "system_issue.archived",
        entityType: "system_issue",
        entityId: issue.key,
        nextValue: { source: issue.source, description: issue.description },
      });
  });
  revalidatePath(`/haldus/uritused/${eventId}/teavitatud-vead`);
  revalidatePath(`/haldus/uritused/${eventId}`, "layout");
}

export async function updateResultErrorReportAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const reportId = String(formData.get("reportId") ?? "");
  const internalNote = String(formData.get("internalNote") ?? "").trim();
  const intent = String(formData.get("intent") ?? "save");
  const access = await requireEventEditor(eventId);
  assertCan(access.role, "issue:manage");
  if (internalNote.length > 4000) {
    throw new Error("Lisainfo võib olla kuni 4000 märki.");
  }

  const db = getDatabase();
  const [report] = await db
    .select({
      id: resultErrorReports.id,
      resolvedAt: resultErrorReports.resolvedAt,
    })
    .from(resultErrorReports)
    .where(
      and(
        eq(resultErrorReports.id, reportId),
        eq(resultErrorReports.eventId, eventId),
      ),
    )
    .limit(1);
  if (!report) throw new Error("Veateadet ei leitud.");

  const markResolved = intent === "resolve" && !report.resolvedAt;
  await db.transaction(async (tx) => {
    await tx
      .update(resultErrorReports)
      .set({
        internalNote,
        ...(markResolved
          ? { resolvedAt: new Date(), resolvedByUserId: access.user.id }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(resultErrorReports.id, reportId));
    await tx.insert(auditLogs).values({
      eventId,
      actorUserId: access.user.id,
      action: markResolved
        ? "result_error.resolved"
        : "result_error.note_updated",
      entityType: "result_error_report",
      entityId: reportId,
      nextValue: {
        internalNote,
        resolved: Boolean(report.resolvedAt || markResolved),
      },
    });
  });
  revalidatePath(`/haldus/uritused/${eventId}/teavitatud-vead`);
  revalidatePath(`/haldus/uritused/${eventId}`, "layout");
}
