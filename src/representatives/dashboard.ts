import { and, count, eq, inArray } from "drizzle-orm";
import { isEventLodgingEnabled } from "@/lodging/service";
import { getDatabase } from "@/db/client";
import {
  entries,
  entryMembers,
  institutionMvpSelections,
  institutions,
  lodgingBookings,
  lodgingGuests,
  lodgingRepresentativeAssignments,
  lodgingRoomDetails,
  lodgingRooms,
  participants,
  publications,
  registrationLimits,
  representativeAssignments,
  results,
  sports,
} from "@/db/schema";

async function getRepresentativeLodgingRoomCounts(
  eventId: string,
  userId: string,
) {
  if (!(await isEventLodgingEnabled(eventId)))
    return { assignedRooms: 0, roomsWithGuests: 0 };
  const db = getDatabase();
  const [assignment] = await db
    .select({ schoolId: lodgingRepresentativeAssignments.lodgingSchoolId })
    .from(lodgingRepresentativeAssignments)
    .where(
      and(
        eq(lodgingRepresentativeAssignments.eventId, eventId),
        eq(lodgingRepresentativeAssignments.userId, userId),
      ),
    )
    .limit(1);
  if (!assignment) return { assignedRooms: 0, roomsWithGuests: 0 };

  const bookings = await db
    .select({ unitId: lodgingBookings.unitId, roomId: lodgingBookings.roomId })
    .from(lodgingBookings)
    .where(
      and(
        eq(lodgingBookings.eventId, eventId),
        eq(lodgingBookings.lodgingSchoolId, assignment.schoolId),
      ),
    );
  if (!bookings.length) return { assignedRooms: 0, roomsWithGuests: 0 };

  const activeRooms = await db
    .select({
      id: lodgingRooms.id,
      unitId: lodgingRooms.unitId,
      capacity: lodgingRooms.capacity,
    })
    .from(lodgingRooms)
    .where(
      and(
        eq(lodgingRooms.active, true),
        inArray(lodgingRooms.unitId, [
          ...new Set(bookings.map((row) => row.unitId)),
        ]),
      ),
    );
  const activeRoomIds = new Set(activeRooms.map((room) => room.id));
  const assignedRoomIds = new Set<string>();
  for (const booking of bookings) {
    if (booking.roomId) {
      if (activeRoomIds.has(booking.roomId))
        assignedRoomIds.add(booking.roomId);
    } else {
      for (const room of activeRooms) {
        if (room.unitId === booking.unitId) assignedRoomIds.add(room.id);
      }
    }
  }
  if (!assignedRoomIds.size) return { assignedRooms: 0, roomsWithGuests: 0 };

  const [guests, roomDetails] = await Promise.all([
    db
      .select({
        roomId: lodgingGuests.roomId,
        slotNumber: lodgingGuests.slotNumber,
        fullName: lodgingGuests.fullName,
        birthDate: lodgingGuests.birthDate,
      })
      .from(lodgingGuests)
      .where(
        and(
          eq(lodgingGuests.eventId, eventId),
          inArray(lodgingGuests.roomId, [...assignedRoomIds]),
        ),
      ),
    db
      .select({
        roomId: lodgingRoomDetails.roomId,
        extraBed: lodgingRoomDetails.extraBed,
      })
      .from(lodgingRoomDetails)
      .where(
        and(
          eq(lodgingRoomDetails.eventId, eventId),
          inArray(lodgingRoomDetails.roomId, [...assignedRoomIds]),
        ),
      ),
  ]);
  const extraBedByRoom = new Map(
    roomDetails.map((detail) => [detail.roomId, detail.extraBed]),
  );
  const filledSlotsByRoom = new Map<string, Set<number>>();
  for (const guest of guests) {
    if (!guest.fullName.trim() || !guest.birthDate) continue;
    if (!filledSlotsByRoom.has(guest.roomId))
      filledSlotsByRoom.set(guest.roomId, new Set());
    filledSlotsByRoom.get(guest.roomId)?.add(guest.slotNumber);
  }
  return {
    assignedRooms: assignedRoomIds.size,
    roomsWithGuests: activeRooms.filter((room) => {
      if (!assignedRoomIds.has(room.id)) return false;
      const slots = room.capacity + (extraBedByRoom.get(room.id) ? 1 : 0);
      const filledSlots = filledSlotsByRoom.get(room.id);
      return (
        slots > 0 &&
        Array.from({ length: slots }, (_, index) => index + 1).every((slot) =>
          filledSlots?.has(slot),
        )
      );
    }).length,
  };
}

export async function getRepresentativeDashboard(
  eventId: string,
  userId: string,
) {
  const db = getDatabase();
  const [assignment] = await db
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
        eq(representativeAssignments.userId, userId),
      ),
    )
    .limit(1);
  if (!assignment) return null;

  const institutionId = assignment.institutionId;
  const [
    [participantTotal],
    teamLimits,
    [teamTotal],
    completedEntries,
    [mvp],
    lodgingRoomCounts,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(participants)
      .where(
        and(
          eq(participants.eventId, eventId),
          eq(participants.institutionId, institutionId),
        ),
      ),
    db
      .select({ maximum: registrationLimits.maximumEntries })
      .from(registrationLimits)
      .innerJoin(sports, eq(sports.id, registrationLimits.sportId))
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(sports.form, "team"),
          eq(registrationLimits.institutionId, institutionId),
        ),
      ),
    db
      .select({ total: count() })
      .from(entries)
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(entries.kind, "team"),
          eq(entries.status, "registered"),
          eq(entries.representedInstitutionId, institutionId),
        ),
      ),
    db
      .select({
        participantId: entryMembers.participantId,
        sportId: entries.sportId,
      })
      .from(entryMembers)
      .innerJoin(entries, eq(entries.id, entryMembers.entryId))
      .innerJoin(sports, eq(sports.id, entries.sportId))
      .innerJoin(participants, eq(participants.id, entryMembers.participantId))
      .innerJoin(results, eq(results.entryId, entries.id))
      .innerJoin(
        publications,
        and(
          eq(publications.sportId, sports.id),
          eq(publications.kind, "sport"),
        ),
      )
      .where(
        and(
          eq(sports.eventId, eventId),
          eq(publications.eventId, eventId),
          eq(participants.eventId, eventId),
          eq(participants.institutionId, institutionId),
          eq(entries.status, "registered"),
          inArray(results.status, ["valid", "dsq", "dns"]),
          inArray(publications.state, ["preliminary", "final"]),
        ),
      ),
    db
      .select({ name: participants.fullName })
      .from(institutionMvpSelections)
      .innerJoin(
        participants,
        eq(participants.id, institutionMvpSelections.participantId),
      )
      .where(
        and(
          eq(institutionMvpSelections.eventId, eventId),
          eq(institutionMvpSelections.institutionId, institutionId),
          eq(participants.eventId, eventId),
          eq(participants.institutionId, institutionId),
        ),
      )
      .limit(1),
    getRepresentativeLodgingRoomCounts(eventId, userId),
  ]);

  return {
    scheduleAsOf: Date.now(),
    institutionId,
    institutionName: assignment.institutionName,
    participantCount: participantTotal?.total ?? 0,
    participationCount: new Set(
      completedEntries.map((row) => `${row.participantId}:${row.sportId}`),
    ).size,
    teamSlots: teamLimits.reduce((sum, row) => sum + row.maximum, 0),
    registeredTeams: teamTotal?.total ?? 0,
    ...lodgingRoomCounts,
    mvpName: mvp?.name ?? null,
  };
}
