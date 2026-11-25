import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { eq, inArray } from "drizzle-orm";
import { closeDatabase, getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  events,
  eventUsers,
  exportJobs,
  institutions,
  publications,
  results,
  schoolCatalog,
  sessions,
  sportLocks,
  sports,
  users,
} from "@/db/schema";
import { hashSessionToken } from "@/auth/session";
import { acquireSportLock, SportLockError } from "@/registration/lock-service";
import {
  saveResultAction,
  takeDownAndEditAction,
} from "@/app/haldus/uritused/[eventId]/tulemused/actions";

const browser = vi.hoisted(() => ({ token: "" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: browser.token }) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`);
  },
}));

describe.skipIf(process.env.RUN_LOCAL_RESULT_SECURITY_TESTS !== "1")(
  "tulemuste ürituse ja ala õigused",
  () => {
    const eventIds: string[] = [],
      sportIds: string[] = [],
      catalogIds: string[] = [];
    let userId: string, sessionId: string;
    let ownEntry: string, otherSportEntry: string, foreignEntry: string;
    let representativeToken: string;
    const userIds: string[] = [];
    const initialSnapshot = { marker: "publication-before-security-test" };

    beforeAll(async () => {
      const db = getDatabase();
      for (let index = 0; index < 2; index++) {
        const [event] = await db
          .insert(events)
          .values({
            name: "Security fixture",
            publicSlug: `security-${randomUUID()}`,
            status: "active",
          })
          .returning();
        eventIds.push(event.id);
      }
      for (const role of ["entrant", "representative"] as const) {
        const [user] = await db
          .insert(users)
          .values({
            username: `security-${randomUUID()}`,
            passwordHash: "unused",
            mustChangePassword: false,
          })
          .returning();
        userIds.push(user.id);
        const token = randomUUID();
        const [session] = await db
          .insert(sessions)
          .values({
            userId: user.id,
            tokenHash: hashSessionToken(token),
            expiresAt: new Date(Date.now() + 600000),
          })
          .returning();
        await db
          .insert(eventUsers)
          .values({ eventId: eventIds[0], userId: user.id, role });
        if (role === "entrant") {
          userId = user.id;
          sessionId = session.id;
          browser.token = token;
        } else representativeToken = token;
      }
      for (let index = 0; index < 3; index++) {
        const eventId = eventIds[index === 2 ? 1 : 0];
        const [sport] = await db
          .insert(sports)
          .values({
            eventId,
            name: `Security sport ${index}`,
            normalizedName: `security sport ${index}`,
            displayOrder: index + 1,
            startsAt: new Date(),
            form: "individual",
            sexMode: "separate",
            resultType: "points",
            pointsDirection: "descending",
            resultLifecycle: index === 0 ? "editing" : "final",
          })
          .returning();
        sportIds.push(sport.id);
        await db.insert(exportJobs).values({
          eventId,
          sportId: sport.id,
          format: "xlsx",
          inputVersion: 1,
        });
        const catalogName = `Security school ${randomUUID()}`;
        const [catalog] = await db
          .insert(schoolCatalog)
          .values({
            fullName: catalogName,
            shortName: `S${index}`,
            normalizedName: catalogName.toLowerCase(),
          })
          .returning();
        catalogIds.push(catalog.id);
        const [institution] = await db
          .insert(institutions)
          .values({
            schoolId: catalog.id,
            eventId,
            name: `School ${index}`,
            shortName: `S${index}`,
            normalizedName: `school ${index}`,
          })
          .returning();
        const [entry] = await db
          .insert(entries)
          .values({
            sportId: sport.id,
            kind: "individual",
            representedInstitutionId: institution.id,
            category: "M",
          })
          .returning();
        await db.insert(results).values({
          entryId: entry.id,
          status: "valid",
          points: "50",
          version: 1,
        });
        await db.insert(publications).values({
          eventId,
          sportId: sport.id,
          kind: "sport",
          state: "final",
          snapshot: initialSnapshot,
        });
        if (index === 0) ownEntry = entry.id;
        else if (index === 1) otherSportEntry = entry.id;
        else foreignEntry = entry.id;
      }
    });

    beforeEach(async () => {
      const db = getDatabase();
      await db.delete(sportLocks).where(inArray(sportLocks.sportId, sportIds));
      await db.delete(auditLogs).where(inArray(auditLogs.eventId, eventIds));
      await db
        .update(events)
        .set({ status: "active" })
        .where(inArray(events.id, eventIds));
      await db
        .update(exportJobs)
        .set({ invalidatedAt: null })
        .where(inArray(exportJobs.eventId, eventIds));
      await db
        .update(publications)
        .set({ state: "final", snapshot: initialSnapshot, version: 1 })
        .where(inArray(publications.eventId, eventIds));
      await db
        .update(results)
        .set({ status: "valid", points: "50", version: 1 })
        .where(
          inArray(results.entryId, [ownEntry, otherSportEntry, foreignEntry]),
        );
      for (const [index, id] of sportIds.entries())
        await db
          .update(sports)
          .set({ resultLifecycle: index === 0 ? "editing" : "final" })
          .where(eq(sports.id, id));
    });

    afterAll(async () => {
      const db = getDatabase();
      if (sportIds.length)
        await db.delete(entries).where(inArray(entries.sportId, sportIds));
      if (eventIds.length)
        await db.delete(events).where(inArray(events.id, eventIds));
      if (catalogIds.length)
        await db
          .delete(schoolCatalog)
          .where(inArray(schoolCatalog.id, catalogIds));
      if (userIds.length)
        await db.delete(users).where(inArray(users.id, userIds));
      await closeDatabase();
    });

    function form(sportId = sportIds[0], entryId = ownEntry) {
      const data = new FormData();
      for (const [key, value] of Object.entries({
        eventId: eventIds[0],
        sportId,
        entryId,
        version: "1",
        points: "999",
        status: "valid",
      }))
        data.set(key, value);
      return data;
    }
    async function lockOwnSport() {
      await acquireSportLock({
        eventId: eventIds[0],
        sportId: sportIds[0],
        userId,
        sessionId,
      });
    }
    async function result(entryId: string) {
      return (
        await getDatabase()
          .select()
          .from(results)
          .where(eq(results.entryId, entryId))
      )[0];
    }
    async function publication(sportId: string) {
      return (
        await getDatabase()
          .select()
          .from(publications)
          .where(eq(publications.sportId, sportId))
      )[0];
    }

    it.each(["same-event", "other-event"])(
      "tõrjub %s ala kirje ega muuda tulemust või auditit",
      async (target) => {
        await lockOwnSport();
        const entryId =
          target === "same-event" ? otherSportEntry : foreignEntry;
        const before = await result(entryId);
        const reply = await saveResultAction({}, form(sportIds[0], entryId));
        expect(reply.error).toBeTruthy();
        expect(await result(entryId)).toEqual(before);
        expect(
          await getDatabase()
            .select()
            .from(auditLogs)
            .where(inArray(auditLogs.eventId, eventIds)),
        ).toHaveLength(0);
      },
    );

    it("säilitab õige ala salvestamise ja aegunud versiooni tõrjumise", async () => {
      await lockOwnSport();
      expect((await saveResultAction({}, form())).success).toBeTruthy();
      expect(await result(ownEntry)).toMatchObject({
        points: "999.0000",
        version: 2,
      });
      const before = await result(ownEntry);
      expect((await saveResultAction({}, form())).error).toBeTruthy();
      expect(await result(ownEntry)).toEqual(before);
    });

    it("võõra ala peitmine ei loo lukku ega muuda publikatsiooni või auditit", async () => {
      const before = await publication(sportIds[2]);
      const exportsBefore = await getDatabase()
        .select()
        .from(exportJobs)
        .where(inArray(exportJobs.eventId, eventIds));
      await expect(
        takeDownAndEditAction(form(sportIds[2])),
      ).resolves.toBeUndefined();
      expect(await publication(sportIds[2])).toEqual(before);
      expect(
        await getDatabase()
          .select()
          .from(exportJobs)
          .where(inArray(exportJobs.eventId, eventIds)),
      ).toEqual(exportsBefore);
      expect(
        await getDatabase()
          .select()
          .from(sportLocks)
          .where(eq(sportLocks.sportId, sportIds[2])),
      ).toHaveLength(0);
      expect(
        await getDatabase()
          .select()
          .from(auditLogs)
          .where(inArray(auditLogs.eventId, eventIds)),
      ).toHaveLength(0);
    });

    it("lukuteenus ise tõrjub vale ürituse enne kõrvalmõjusid", async () => {
      await expect(
        acquireSportLock({
          eventId: eventIds[0],
          sportId: sportIds[2],
          userId,
          sessionId,
        }),
      ).rejects.toBeInstanceOf(SportLockError);
      expect(
        await getDatabase()
          .select()
          .from(sportLocks)
          .where(eq(sportLocks.sportId, sportIds[2])),
      ).toHaveLength(0);
    });

    it("olematu ala ei tekita lukku ega auditit", async () => {
      await expect(
        takeDownAndEditAction(form(randomUUID())),
      ).resolves.toBeUndefined();
      expect(
        await getDatabase()
          .select()
          .from(auditLogs)
          .where(inArray(auditLogs.eventId, eventIds)),
      ).toHaveLength(0);
    });

    it.each(["preliminary", "final"] as const)(
      "säilitab %s tulemuste lubatud taasavamise",
      async (state) => {
        const db = getDatabase();
        await db
          .update(publications)
          .set({ state })
          .where(eq(publications.sportId, sportIds[0]));
        await db
          .update(sports)
          .set({ resultLifecycle: state === "final" ? "final" : "locked" })
          .where(eq(sports.id, sportIds[0]));
        await expect(takeDownAndEditAction(form())).rejects.toThrow(
          `REDIRECT:/haldus/uritused/${eventIds[0]}/tulemused/${sportIds[0]}`,
        );
        expect(await publication(sportIds[0])).toMatchObject({
          state: "hidden",
          snapshot: null,
          version: 2,
        });
        expect(
          (await db.select().from(sports).where(eq(sports.id, sportIds[0])))[0]
            .resultLifecycle,
        ).toBe("editing");
        expect(
          (
            await db
              .select()
              .from(sportLocks)
              .where(eq(sportLocks.sportId, sportIds[0]))
          )[0],
        ).toMatchObject({ ownerUserId: userId, sessionId });
        expect(
          (
            await db
              .select()
              .from(exportJobs)
              .where(eq(exportJobs.sportId, sportIds[0]))
          )[0].invalidatedAt,
        ).not.toBeNull();
        expect(await result(ownEntry)).toMatchObject({
          points: "50.0000",
          version: 1,
        });
      },
    );

    it("teise kasutaja sisestuslukk takistab lubatud ala peitmist", async () => {
      const [otherSession] = await getDatabase()
        .select()
        .from(sessions)
        .where(eq(sessions.userId, userIds[1]));
      await acquireSportLock({
        eventId: eventIds[0],
        sportId: sportIds[0],
        userId: userIds[1],
        sessionId: otherSession.id,
      });
      const before = await publication(sportIds[0]);
      await expect(takeDownAndEditAction(form())).resolves.toBeUndefined();
      expect(await publication(sportIds[0])).toEqual(before);
      expect(
        (
          await getDatabase()
            .select()
            .from(sportLocks)
            .where(eq(sportLocks.sportId, sportIds[0]))
        )[0].ownerUserId,
      ).toBe(userIds[1]);
    });

    it("esindaja ei saa tulemuste kirjutamise ega peitmise toimingut kasutada", async () => {
      const token = browser.token;
      browser.token = representativeToken;
      try {
        await expect(saveResultAction({}, form())).rejects.toThrow(
          "error=forbidden",
        );
        await expect(takeDownAndEditAction(form())).rejects.toThrow(
          "error=forbidden",
        );
      } finally {
        browser.token = token;
      }
    });

    it("lõpetatud ürituse ala ei saa lukustada ega taasavada", async () => {
      await getDatabase()
        .update(events)
        .set({ status: "finished" })
        .where(eq(events.id, eventIds[0]));
      await expect(takeDownAndEditAction(form())).rejects.toThrow(
        "error=event-finished",
      );
      await expect(
        acquireSportLock({
          eventId: eventIds[0],
          sportId: sportIds[0],
          userId,
          sessionId,
        }),
      ).rejects.toBeInstanceOf(SportLockError);
      expect(await publication(sportIds[0])).toMatchObject({
        state: "final",
        snapshot: initialSnapshot,
        version: 1,
      });
    });
  },
);
