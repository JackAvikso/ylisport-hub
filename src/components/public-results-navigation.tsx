import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import Link from "next/link";
import { getDatabase } from "@/db/client";
import { publications } from "@/db/schema";

export async function PublicResultsNavigation({
  slug,
  eventId,
  active,
}: {
  slug: string;
  eventId: string;
  active: "sports" | "performance" | "activity";
}) {
  const base = `/v/${slug}`;
  const visibleReports = await getDatabase()
    .select({ kind: publications.kind })
    .from(publications)
    .where(
      and(
        eq(publications.eventId, eventId),
        inArray(publications.kind, ["performance", "activity"]),
        isNull(publications.sportId),
        ne(publications.state, "hidden"),
      ),
    );
  const visibleKinds = new Set(visibleReports.map((report) => report.kind));
  return (
    <nav
      className="festival-report-links"
      aria-label="Avalike tulemuste vaated"
    >
      <Link aria-current={active === "sports" ? "page" : undefined} href={base}>
        Spordialade tulemused
      </Link>
      {visibleKinds.has("performance") ? (
        <Link
          aria-current={active === "performance" ? "page" : undefined}
          href={`${base}/paremus`}
        >
          Tulemusarvestus
        </Link>
      ) : null}
      {visibleKinds.has("activity") ? (
        <Link
          aria-current={active === "activity" ? "page" : undefined}
          href={`${base}/aktiivsus`}
        >
          Aktiivsusarvestus
        </Link>
      ) : null}
    </nav>
  );
}
