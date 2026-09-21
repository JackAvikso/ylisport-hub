import { getDatabase } from "@/db/client";
import { auditLogs } from "@/db/schema";

type AuditInput = {
  eventId?: string;
  actorUserId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  previousValue?: Record<string, unknown>;
  nextValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
};

export async function writeAuditLog(input: AuditInput): Promise<void> {
  await getDatabase().insert(auditLogs).values({
    eventId: input.eventId,
    actorUserId: input.actorUserId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    previousValue: input.previousValue,
    nextValue: input.nextValue,
    metadata: input.metadata,
  });
}

