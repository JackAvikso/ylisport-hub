import { eq, inArray } from "drizzle-orm";
import { hashPassword } from "../src/auth/password";
import { closeDatabase, getDatabase } from "../src/db/client";
import {
  entries,
  entryMembers,
  events,
  eventUsers,
  institutions,
  lodgingSchools,
  participants,
  publications,
  representativeAssignments,
  results,
  schoolCatalog,
  sports,
  users,
} from "../src/db/schema";
import { recalculateSportRankings } from "../src/results/service";

const demoPassword = process.env.DEMO_PASSWORD;
if (!demoPassword || demoPassword.length < 12)
  throw new Error("Määra DEMO_PASSWORD (vähemalt 12 märki).");
const db = getDatabase();
const [existing] = await db
  .select({ id: events.id })
  .from(events)
  .where(eq(events.publicSlug, "demo-voistlus"))
  .limit(1);
if (existing && process.env.ALLOW_DEMO_RESET !== "yes")
  throw new Error(
    "Demoüritus on juba olemas. Uuesti loomiseks määra ALLOW_DEMO_RESET=yes.",
  );
if (existing) {
  await db.transaction(async (tx) => {
    const eventSports = await tx
      .select({ id: sports.id })
      .from(sports)
      .where(eq(sports.eventId, existing.id));

    if (eventSports.length) {
      await tx.delete(entries).where(
        inArray(
          entries.sportId,
          eventSports.map((sport) => sport.id),
        ),
      );
    }

    // Both participants and institutions cascade from the event, but the
    // participant -> institution restriction requires participants to go first.
    await tx.delete(participants).where(eq(participants.eventId, existing.id));
    await tx.delete(events).where(eq(events.id, existing.id));
  });
}

const passwordHash = await hashPassword(demoPassword);
const accountSpecs = [
  { username: "demo-admin", isSystemAdmin: true },
  { username: "demo-sisestaja", isSystemAdmin: false },
  { username: "demo-esindaja", isSystemAdmin: false },
];
const accountRows: Array<typeof users.$inferSelect> = [];
for (const spec of accountSpecs) {
  const [account] = await db
    .insert(users)
    .values({
      ...spec,
      passwordHash,
      status: "active",
      mustChangePassword: false,
    })
    .onConflictDoUpdate({
      target: users.username,
      set: {
        passwordHash,
        status: "active",
        mustChangePassword: false,
        isSystemAdmin: spec.isSystemAdmin,
      },
    })
    .returning();
  accountRows.push(account);
}

await db.transaction(async (tx) => {
  const [event] = await tx
    .insert(events)
    .values({
      name: "Ylisport Hubi demo",
      publicSlug: "demo-voistlus",
      description:
        "Anonüümne proovivõistlus rakenduse funktsioonide kontrollimiseks.",
      location: "Tallinn",
      startsAt: new Date("2026-10-10T07:00:00.000Z"),
      endsAt: new Date("2026-10-10T17:00:00.000Z"),
      status: "active",
      representativeRegistrationOpen: true,
    })
    .returning();
  await tx.insert(eventUsers).values([
    { eventId: event.id, userId: accountRows[0].id, role: "admin" },
    { eventId: event.id, userId: accountRows[1].id, role: "entrant" },
    { eventId: event.id, userId: accountRows[2].id, role: "representative" },
  ]);
  const demoSchools = [
    {
      fullName: "Tartu Ülikool",
      shortName: "TÜ",
      normalizedName: "tartu ülikool",
    },
    {
      fullName: "Tallinna Tehnikaülikool",
      shortName: "TalTech",
      normalizedName: "tallinna tehnikaülikool",
    },
    {
      fullName: "Tallinna Ülikool",
      shortName: "TLÜ",
      normalizedName: "tallinna ülikool",
    },
  ];
  const catalogRows = await tx
    .insert(schoolCatalog)
    .values(demoSchools)
    .onConflictDoUpdate({
      target: schoolCatalog.normalizedName,
      set: { updatedAt: new Date() },
    })
    .returning();
  const schoolRows = await tx
    .insert(institutions)
    .values(
      catalogRows.map((school) => ({
        eventId: event.id,
        schoolId: school.id,
        name: school.fullName,
        shortName: school.shortName,
        normalizedName: school.normalizedName,
      })),
    )
    .returning();
  await tx.insert(lodgingSchools).values(
    catalogRows.map((school) => ({
      eventId: event.id,
      schoolId: school.id,
      name: school.fullName,
      normalizedName: school.normalizedName,
    })),
  );
  const [tartu, taltech, tallinn] = schoolRows;
  await tx.insert(representativeAssignments).values({
    eventId: event.id,
    userId: accountRows[2].id,
    institutionId: tartu.id,
  });
  const people = await tx
    .insert(participants)
    .values([
      {
        eventId: event.id,
        externalId: "101",
        fullName: "Mari Maasik",
        sex: "N",
        institutionId: tartu.id,
      },
      {
        eventId: event.id,
        externalId: "102",
        fullName: "Kati Kask",
        sex: "N",
        institutionId: taltech.id,
      },
      {
        eventId: event.id,
        externalId: "201",
        fullName: "Jaan Tamm",
        sex: "M",
        institutionId: taltech.id,
      },
      {
        eventId: event.id,
        externalId: "202",
        fullName: "Marek Mänd",
        sex: "M",
        institutionId: tartu.id,
      },
      {
        eventId: event.id,
        externalId: "301",
        fullName: "Liis Lill",
        sex: "N",
        institutionId: tallinn.id,
      },
      {
        eventId: event.id,
        externalId: "302",
        fullName: "Karl Kuusk",
        sex: "M",
        institutionId: tallinn.id,
      },
    ])
    .returning();
  const sprint = (
    await tx
      .insert(sports)
      .values({
        eventId: event.id,
        name: "100 m jooks",
        normalizedName: "100 m jooks",
        displayOrder: 1,
        startsAt: new Date("2026-10-10T08:00:00.000Z"),
        form: "individual",
        sexMode: "separate",
        resultType: "time",
        pointsDirection: null,
        combinedPrimary: null,
        timeHasSeparateStart: false,
        includeInPerformance: true,
        openToRepresentatives: true,
        settingsLocked: true,
        resultLifecycle: "final",
      })
      .returning()
  )[0];
  const volley = (
    await tx
      .insert(sports)
      .values({
        eventId: event.id,
        name: "Võrkpall",
        normalizedName: "võrkpall",
        displayOrder: 2,
        startsAt: new Date("2026-10-10T10:00:00.000Z"),
        form: "team",
        sexMode: "mixed",
        teamMaxSize: 6,
        resultType: "manual_place",
        pointsDirection: null,
        combinedPrimary: null,
        timeHasSeparateStart: false,
        includeInPerformance: true,
        openToRepresentatives: true,
        settingsLocked: true,
        resultLifecycle: "final",
      })
      .returning()
  )[0];
  for (const [index, person] of people.slice(0, 4).entries()) {
    const [entry] = await tx
      .insert(entries)
      .values({
        sportId: sprint.id,
        kind: "individual",
        representedInstitutionId: person.institutionId,
        category: person.sex!,
        status: "registered",
        registeredByUserId: accountRows[1].id,
      })
      .returning();
    await tx
      .insert(entryMembers)
      .values({ entryId: entry.id, participantId: person.id, memberOrder: 1 });
    await tx.insert(results).values({
      entryId: entry.id,
      status: "valid",
      finishCentiseconds: [1325, 1360, 1184, 1210][index],
      elapsedCentiseconds: [1325, 1360, 1184, 1210][index],
    });
  }
  const teams = [
    {
      name: "Tartu Säde",
      school: tartu,
      members: [people[0], people[3]],
      place: 1,
    },
    {
      name: "Tallinna Tempo",
      school: tallinn,
      members: [people[4], people[5]],
      place: 2,
    },
  ];
  for (const team of teams) {
    const [entry] = await tx
      .insert(entries)
      .values({
        sportId: volley.id,
        kind: "team",
        teamName: team.name,
        normalizedTeamName: team.name.toLocaleLowerCase("et-EE"),
        representedInstitutionId: team.school.id,
        category: "mixed",
        status: "registered",
        registeredByUserId: accountRows[1].id,
      })
      .returning();
    await tx.insert(entryMembers).values(
      team.members.map((person, index) => ({
        entryId: entry.id,
        participantId: person.id,
        memberOrder: index + 1,
      })),
    );
    await tx
      .insert(results)
      .values({ entryId: entry.id, status: "valid", manualPlace: team.place });
  }
  await recalculateSportRankings(tx, sprint);
  await recalculateSportRankings(tx, volley);
  await tx.insert(publications).values([
    {
      eventId: event.id,
      sportId: sprint.id,
      kind: "sport",
      state: "final",
      publishedAt: new Date(),
      publishedByUserId: accountRows[0].id,
    },
    {
      eventId: event.id,
      sportId: volley.id,
      kind: "sport",
      state: "final",
      publishedAt: new Date(),
      publishedByUserId: accountRows[0].id,
    },
    {
      eventId: event.id,
      kind: "performance",
      state: "preliminary",
      publishedAt: new Date(),
      publishedByUserId: accountRows[0].id,
    },
    {
      eventId: event.id,
      kind: "activity",
      state: "preliminary",
      publishedAt: new Date(),
      publishedByUserId: accountRows[0].id,
    },
  ]);
});

console.log(
  "Demo valmis: /v/demo-voistlus; kasutajad demo-admin, demo-sisestaja ja demo-esindaja.",
);
await closeDatabase();
