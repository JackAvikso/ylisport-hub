import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { getDatabase, closeDatabase } from "@/db/client";
import {
  entries,
  events,
  institutions,
  participants,
  registrationLimits,
  representativeAssignments,
  results,
  schoolCatalog,
  sessions,
  sports,
  users,
} from "@/db/schema";
import {
  acquireSportLock,
  releaseSportLock,
  renewSportLock,
} from "./lock-service";
import {
  deleteRegistrationAction,
  createRegistrationAction,
  updateRegistrationAction,
} from "@/app/haldus/uritused/[eventId]/registreerimine/actions";
import { saveMvpSelectionAction } from "@/app/haldus/uritused/[eventId]/vaartuslik-osaleja/mvp-actions";

const identity = vi.hoisted(() => ({
  get: () => ({ user: { id: "", sessionId: "" }, role: "representative" }),
}));
vi.mock("@/auth/session", () => ({
  requireEventRegistrationEditor: async () => identity.get(),
  requireEventAdmin: async () => identity.get(),
  requireEventAccess: async () => identity.get(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const storage = new AsyncLocalStorage<{
  user: { id: string; sessionId: string };
  role: string;
}>();
identity.get = () => storage.getStore()!;
const enabled = process.env.RUN_LOCAL_REGISTRATION_TESTS === "1";

describe.skipIf(!enabled)("samaaegne eelregistreerimine", () => {
  let eventId: string;
  const actors: Array<{
    id: string;
    sessionId: string;
    schoolId: string;
    members: string[];
  }> = [];
  const catalogIds: string[] = [];
  let order = 0;
  beforeAll(async () => {
    const db = getDatabase();
    const [event] = await db
      .insert(events)
      .values({
        name: "Concurrency test",
        publicSlug: `concurrent-${randomUUID()}`,
        status: "active",
        representativeRegistrationOpen: true,
        allowValuableParticipant: false,
      })
      .returning();
    eventId = event.id;
    for (let index = 0; index < 2; index++) {
      const key = randomUUID();
      const [catalog] = await db
        .insert(schoolCatalog)
        .values({ fullName: key, shortName: key, normalizedName: key })
        .returning();
      catalogIds.push(catalog.id);
      const [school] = await db
        .insert(institutions)
        .values({
          eventId,
          schoolId: catalog.id,
          name: key,
          shortName: key,
          normalizedName: key,
        })
        .returning();
      const [user] = await db
        .insert(users)
        .values({ username: key, passwordHash: "unused" })
        .returning();
      const [session] = await db
        .insert(sessions)
        .values({
          userId: user.id,
          tokenHash: key,
          expiresAt: new Date(Date.now() + 600000),
        })
        .returning();
      await db
        .insert(representativeAssignments)
        .values({ eventId, userId: user.id, institutionId: school.id });
      const members = await db
        .insert(participants)
        .values(
          Array.from({ length: 4 }, (_, i) => ({
            eventId,
            institutionId: school.id,
            externalId: `${index}-${i}`,
            fullName: `Testisik ${index}-${i}`,
            sex: "M" as const,
          })),
        )
        .returning();
      actors.push({
        id: user.id,
        sessionId: session.id,
        schoolId: school.id,
        members: members.map((member) => member.id),
      });
    }
  });
  afterAll(async () => {
    if (eventId) {
      const db = getDatabase();
      const sportRows = await db
        .select({ id: sports.id })
        .from(sports)
        .where(eq(sports.eventId, eventId));
      if (sportRows.length)
        await db.delete(entries).where(
          inArray(
            entries.sportId,
            sportRows.map((row) => row.id),
          ),
        );
      await db.delete(participants).where(eq(participants.eventId, eventId));
      await db.delete(events).where(eq(events.id, eventId));
    }
    if (actors.length)
      await getDatabase()
        .delete(users)
        .where(
          inArray(
            users.id,
            actors.map((actor) => actor.id),
          ),
        );
    if (catalogIds.length)
      await getDatabase()
        .delete(schoolCatalog)
        .where(inArray(schoolCatalog.id, catalogIds));
    await closeDatabase();
  });
  async function sport(limit = 10) {
    const db = getDatabase();
    const key = randomUUID();
    const [row] = await db
      .insert(sports)
      .values({
        eventId,
        name: key,
        normalizedName: key,
        displayOrder: ++order,
        startsAt: new Date("2035-01-01"),
        form: "team",
        sexMode: "separate",
        teamMinSize: 2,
        teamMaxSize: 4,
        resultType: "points",
        pointsDirection: "descending",
        openToRepresentatives: true,
      })
      .returning();
    await db.insert(registrationLimits).values(
      actors.map((actor) => ({
        sportId: row.id,
        institutionId: actor.schoolId,
        category: "M" as const,
        maximumEntries: limit,
      })),
    );
    return row;
  }
  function form(
    sportId: string,
    teamName: string,
    actor = actors[0],
    members = actor.members.slice(0, 2),
  ) {
    const data = new FormData();
    data.set("eventId", eventId);
    data.set("sportId", sportId);
    data.set("teamName", teamName);
    members.forEach((id) => data.append("participantId", id));
    return data;
  }
  function asActor<T>(actor: (typeof actors)[number], run: () => Promise<T>) {
    return storage.run(
      {
        user: { id: actor.id, sessionId: actor.sessionId },
        role: "representative",
      },
      run,
    );
  }
  it("lubab kahel esindajal samale alale samaaegselt võistkonna salvestada", async () => {
    const row = await sport();
    const outcomes = await Promise.all(
      actors.map((actor, i) =>
        asActor(actor, () =>
          createRegistrationAction({}, form(row.id, `Tiim ${i}`, actor)),
        ),
      ),
    );
    expect(outcomes.every((outcome) => outcome.success)).toBe(true);
    expect(
      await getDatabase()
        .select()
        .from(entries)
        .where(eq(entries.sportId, row.id)),
    ).toHaveLength(2);
  });
  it("kaitseb viimast limiidikohta sama kõrgkooli paralleelsete salvestuste eest", async () => {
    const row = await sport(1),
      actor = actors[0];
    const outcomes = await Promise.all(
      [0, 1].map((i) =>
        asActor(actor, () =>
          createRegistrationAction(
            {},
            form(
              row.id,
              `Viimane ${i}`,
              actor,
              actor.members.slice(i * 2, i * 2 + 2),
            ),
          ),
        ),
      ),
    );
    expect(outcomes.filter((outcome) => outcome.success)).toHaveLength(1);
    expect(outcomes.filter((outcome) => outcome.error)).toHaveLength(1);
    expect(
      await getDatabase()
        .select()
        .from(entries)
        .where(eq(entries.sportId, row.id)),
    ).toHaveLength(1);
  });
  it("tõkestab sama võistkonnanime paralleelse kordussalvestuse ja annab topeltosaluse detailid", async () => {
    const row = await sport(),
      actor = actors[0];
    const outcomes = await Promise.all(
      [0, 1].map(() =>
        asActor(actor, () =>
          createRegistrationAction({}, form(row.id, "Sama nimi", actor)),
        ),
      ),
    );
    expect(outcomes.filter((outcome) => outcome.success)).toHaveLength(1);
    const duplicate = await asActor(actor, () =>
      createRegistrationAction({}, form(row.id, "Teine tiim", actor)),
    );
    expect(duplicate.success).toBeTruthy();
    expect(duplicate.warning).toContain("ID 0-0");
    expect(duplicate.warning).toContain("Testisik 0-0");
    expect(duplicate.warning).toContain("Sama nimi");
  });
  it("säilitab tulemuste ühe kasutaja luku ja ei muuda tulemuste sisestamise ajal registreeringuid", async () => {
    const row = await sport(),
      actor = actors[0];
    await acquireSportLock({
      eventId,
      sportId: row.id,
      userId: actor.id,
      sessionId: actor.sessionId,
    });
    await expect(
      acquireSportLock({
        eventId,
        sportId: row.id,
        userId: actors[1].id,
        sessionId: actors[1].sessionId,
      }),
    ).rejects.toThrow("teine kasutaja");
    expect(
      await renewSportLock({
        sportId: row.id,
        userId: actor.id,
        sessionId: actor.sessionId,
      }),
    ).toBe(true);
    const attempt = await asActor(actors[1], () =>
      createRegistrationAction({}, form(row.id, "Lukustatud", actors[1])),
    );
    expect(attempt.error).toContain("sisestatakse praegu tulemusi");
    await releaseSportLock({
      sportId: row.id,
      userId: actor.id,
      sessionId: actor.sessionId,
    });
    expect(
      (
        await asActor(actors[1], () =>
          createRegistrationAction({}, form(row.id, "Vaba", actors[1])),
        )
      ).success,
    ).toBeTruthy();
  });
  it("ei kirjuta aegunud vormiga üle muudetud registreeringut", async () => {
    const row = await sport(),
      actor = actors[0];
    await asActor(actor, () =>
      createRegistrationAction({}, form(row.id, "Algne", actor)),
    );
    const [entry] = await getDatabase()
      .select()
      .from(entries)
      .where(eq(entries.sportId, row.id));
    const data = form(row.id, "Uus", actor);
    data.set("entryId", entry.id);
    data.set("expectedUpdatedAt", entry.updatedAt.toISOString());
    await getDatabase()
      .update(entries)
      .set({ updatedAt: new Date(entry.updatedAt.getTime() + 1000) })
      .where(eq(entries.id, entry.id));
    expect(
      (await asActor(actor, () => updateRegistrationAction({}, data))).error,
    ).toContain("vahepeal muutunud");
    await getDatabase()
      .update(results)
      .set({ status: "valid", points: "1" })
      .where(eq(results.entryId, entry.id));
    const live = await getDatabase()
      .select()
      .from(entries)
      .where(eq(entries.id, entry.id));
    data.set("expectedUpdatedAt", live[0].updatedAt.toISOString());
    expect(
      (await asActor(actor, () => updateRegistrationAction({}, data))).error,
    ).toContain("Tulemusega");
  });
  it("lubab tulemuste omanikul võistkonna kustutada, kuid mitte võõra lukuga kasutajal", async () => {
    const row = await sport(),
      actor = actors[0];
    await asActor(actor, () =>
      createRegistrationAction({}, form(row.id, "Kustutatav", actor)),
    );
    const [entry] = await getDatabase()
      .select()
      .from(entries)
      .where(eq(entries.sportId, row.id));
    await acquireSportLock({
      eventId,
      sportId: row.id,
      userId: actor.id,
      sessionId: actor.sessionId,
    });
    const data = form(row.id, "Kustutatav", actor);
    data.set("entryId", entry.id);
    data.set("resultEditor", "true");
    await expect(
      storage.run(
        {
          user: { id: actors[1].id, sessionId: actors[1].sessionId },
          role: "entrant",
        },
        () => deleteRegistrationAction(data),
      ),
    ).rejects.toThrow();
    expect(
      await getDatabase()
        .select()
        .from(entries)
        .where(eq(entries.id, entry.id)),
    ).toHaveLength(1);
    await storage.run(
      { user: { id: actor.id, sessionId: actor.sessionId }, role: "entrant" },
      () => deleteRegistrationAction(data),
    );
    expect(
      await getDatabase()
        .select()
        .from(entries)
        .where(eq(entries.id, entry.id)),
    ).toHaveLength(0);
  });
  it("keelab väljalülitatud väärtusliku valiku ka otse serveritoiminguga", async () => {
    const data = new FormData();
    data.set("eventId", eventId);
    data.set("participantId", actors[0].members[0]);
    expect(
      (await asActor(actors[0], () => saveMvpSelectionAction({}, data))).error,
    ).toContain("ei ole lubatud");
  });
});
