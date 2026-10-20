import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { events } from "@/db/schema";

export default async function PublicEventLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}>) {
  const { slug } = await params;
  const [event] = await getDatabase()
    .select({ themeColor: events.themeColor })
    .from(events)
    .where(eq(events.publicSlug, slug))
    .limit(1);
  if (!event) notFound();
  return (
    <div className="event-theme" data-theme={event.themeColor}>
      {children}
    </div>
  );
}
