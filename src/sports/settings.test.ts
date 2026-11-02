import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDatabase, getDatabase } from "@/db/client";
import {
  auditLogs,
  entries,
  entryMembers,
  events,
  participants,
  publications,
  results,
  sports,
  users,
} from "@/db/schema";
import { sportInputSchema } from "@/domain/sport";
import { changeSportSettings } from "./settings";

describe.skipIf(process.env.RUN_LOCAL_SETTINGS_TESTS !== "1")(
  "ala seadete tehingud",
  () => {
    const db = getDatabase;
    let actorId: string, eventId: string, sportId: string, entryId: string;
    const base = sportInputSchema.parse({
      name: "Seadete test",
      startsAt: new Date(),
      form: "team",
      teamMinSize: 2,
      teamMaxSize: 5,
      resultType: "time",
      sexMode: "mixed",
    });
    beforeAll(async () => {
      if (
        !["localhost", "127.0.0.1"].includes(
          new URL(process.env.DATABASE_URL!).hostname,
        )
      )
        throw Error("Local database only");
      [actorId] = (
        await db()
          .insert(users)
          .values({
            username: `settings-test-${randomUUID()}`,
            passwordHash: "test",
          })
          .returning()
      ).map((u) => u.id);
      [eventId] = (
        await db()
          .insert(events)
          .values({ name: "Settings fixture", publicSlug: randomUUID() })
          .returning()
      ).map((e) => e.id);
      [sportId] = (
        await db()
          .insert(sports)
          .values({
            ...base,
            eventId,
            normalizedName: "settings-test",
            displayOrder: 1,
            settingsLocked: true,
            resultLifecycle: "locked",
          })
          .returning()
      ).map((s) => s.id);
      [entryId] = (
        await db()
          .insert(entries)
          .values({
            sportId,
            kind: "team",
            category: "mixed",
            teamName: "Existing team",
          })
          .returning()
      ).map((e) => e.id);
      const people = await db()
        .insert(participants)
        .values([
          { eventId, sex: "M", fullName: "One" },
          { eventId, sex: "M", fullName: "Two" },
        ])
        .returning();
      await db()
        .insert(entryMembers)
        .values(
          people.map((p, i) => ({
            entryId,
            participantId: p.id,
            memberOrder: i + 1,
          })),
        );
      await db()
        .insert(results)
        .values({
          entryId,
          status: "valid",
          finishCentiseconds: 500,
          elapsedCentiseconds: 500,
        });
    });
    afterAll(async () => {
      if (eventId) {
        await db().delete(auditLogs).where(eq(auditLogs.eventId, eventId));
        await db().delete(events).where(eq(events.id, eventId));
      }
      if (actorId) await db().delete(users).where(eq(users.id, actorId));
      await closeDatabase();
    });
    it("küsib kinnitust, kontrollib värskust ja säilitab liikmed", async () => {
      const request = {
        eventId,
        sportId,
        actorId,
        settings: { ...base, resultType: "manual_place" as const },
        confirmation: "",
      };
      const preview = await changeSportSettings(request);
      expect(preview.confirmation?.affectedResults).toBe(1);
      expect(
        (
          await db().select().from(results).where(eq(results.entryId, entryId))
        )[0].elapsedCentiseconds,
      ).toBe(500);
      await db()
        .update(results)
        .set({ elapsedCentiseconds: 600, finishCentiseconds: 600 })
        .where(eq(results.entryId, entryId));
      const refreshed = await changeSportSettings({
        ...request,
        confirmation: preview.confirmation!.token,
      });
      expect(refreshed.error).toContain("vahepeal");
      const saved = await changeSportSettings({
        ...request,
        confirmation: refreshed.confirmation!.token,
      });
      expect(saved.success).toBeTruthy();
      expect(
        await db()
          .select()
          .from(entryMembers)
          .where(eq(entryMembers.entryId, entryId)),
      ).toHaveLength(2);
      const [result] = await db()
        .select()
        .from(results)
        .where(eq(results.entryId, entryId));
      expect(result.elapsedCentiseconds).toBeNull();
      expect(result.status).toBe("missing");
      expect(
        await db()
          .select()
          .from(auditLogs)
          .where(eq(auditLogs.eventId, eventId)),
      ).toHaveLength(1);
    });
    it("märgib uutele piiridele mittevastava tiimi, liikmeid kustutamata", async () => {
      const request = {
        eventId,
        sportId,
        actorId,
        settings: {
          ...base,
          resultType: "manual_place" as const,
          teamMinWomen: 1,
        },
        confirmation: "",
      };
      const preview = await changeSportSettings(request);
      expect(preview.confirmation?.problems).toHaveLength(1);
      await changeSportSettings({
        ...request,
        confirmation: preview.confirmation!.token,
      });
      expect(
        (await db().select().from(entries).where(eq(entries.id, entryId)))[0]
          .registrationWarningCodes,
      ).toContain("SPORT_SETTINGS_CONFLICT");
    });
    it("ei muuda avaldatud ala ega aktiivse sisestamise seadeid", async () => {
      await db()
        .insert(publications)
        .values({ eventId, sportId, kind: "sport", state: "preliminary" });
      const request = {
        eventId,
        sportId,
        actorId,
        settings: base,
        confirmation: "",
      };
      expect((await changeSportSettings(request)).error).toContain("avalikust");
      await db()
        .update(publications)
        .set({ state: "hidden" })
        .where(eq(publications.sportId, sportId));
      await db()
        .update(sports)
        .set({ resultLifecycle: "editing" })
        .where(eq(sports.id, sportId));
      expect((await changeSportSettings(request)).error).toContain(
        "Peata sisestamine",
      );
    });
  },
);
