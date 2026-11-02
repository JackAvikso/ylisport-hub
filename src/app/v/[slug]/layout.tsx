import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { SchoolLogos } from "@/components/school-name";
import { events, institutions, schoolCatalog } from "@/db/schema";

export default async function PublicEventLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}>) {
  const { slug } = await params;
  const [event] = await getDatabase()
    .select({
      id: events.id,
      themeColor: events.themeColor,
      status: events.status,
    })
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event || event.status === "draft") notFound();
  const schools = await getDatabase()
    .select({
      name: institutions.name,
      shortName: institutions.shortName,
      logo: schoolCatalog.logoPath,
    })
    .from(institutions)
    .leftJoin(schoolCatalog, eq(institutions.schoolId, schoolCatalog.id))
    .where(eq(institutions.eventId, event.id));
  const logos = Object.fromEntries(
    schools.filter((row) => row.logo).map((row) => [row.name, row.logo!]),
  );
  return (
    <div
      className="event-theme public-event-results"
      data-theme={event.themeColor}
    >
      <SchoolLogos
        logos={logos}
        shortNames={Object.fromEntries(
          schools.map((row) => [row.name, row.shortName]),
        )}
        logoOnly
      >
        {children}
      </SchoolLogos>
    </div>
  );
}
