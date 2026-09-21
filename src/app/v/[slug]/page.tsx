import { and, asc, eq, ilike, inArray, ne, or } from "drizzle-orm";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getDatabase } from "@/db/client";
import { entries, entryMembers, events, participants, publications, sports } from "@/db/schema";

export default async function PublicEventPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ q?: string }> }) {
  const { slug } = await params; const query = (await searchParams).q?.trim() ?? ""; const db = getDatabase();
  const [event] = await db.select().from(events).where(eq(events.publicSlug, slug)).limit(1); if (!event) notFound();
  const [sportRows, publicationRows] = await Promise.all([
    db.select().from(sports).where(eq(sports.eventId, event.id)).orderBy(asc(sports.displayOrder)),
    db.select().from(publications).where(and(eq(publications.eventId, event.id), eq(publications.kind, "sport"))),
  ]);
  const publishedSportIds = publicationRows.filter((publication) => publication.state !== "hidden" && publication.sportId).map((publication) => publication.sportId!);
  const [[performancePublication], [activityPublication]] = await Promise.all([
    db.select({ state: publications.state }).from(publications).where(and(eq(publications.eventId, event.id), eq(publications.kind, "performance"), ne(publications.state, "hidden"))).limit(1),
    db.select({ state: publications.state }).from(publications).where(and(eq(publications.eventId, event.id), eq(publications.kind, "activity"), ne(publications.state, "hidden"))).limit(1),
  ]);
  let matches: Array<{ sportId: string; entryId: string; participantId: string; sportName: string; participantName: string | null; externalId: string | null }> = [];
  if (query.length >= 2 && publishedSportIds.length > 0) {
    const pattern = `%${query.replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
    matches = await db.select({ sportId: sports.id, entryId: entries.id, participantId: participants.id, sportName: sports.name, participantName: participants.fullName, externalId: participants.externalId }).from(participants).innerJoin(entryMembers, eq(entryMembers.participantId, participants.id)).innerJoin(entries, eq(entries.id, entryMembers.entryId)).innerJoin(sports, eq(sports.id, entries.sportId)).where(and(eq(participants.eventId, event.id), inArray(sports.id, publishedSportIds), or(ilike(participants.fullName, pattern), ilike(participants.externalId, pattern)))).limit(50);
  }
  return <main className="public-shell">
    <header className="public-event-header"><Link className="public-brand" href="/">Spordiarvestus</Link><div className="public-event-title">{event.logoPath ? <Image alt={`${event.name} logo`} src={event.logoPath} width={88} height={88} unoptimized /> : null}<div><span className="eyebrow">TULEMUSED</span><h1>{event.name}</h1><p>{event.location}{event.startsAt ? ` · ${new Intl.DateTimeFormat("et-EE", { dateStyle: "long", timeZone: "Europe/Tallinn" }).format(event.startsAt)}` : ""}</p></div></div></header>
    {performancePublication || activityPublication ? <nav className="public-report-links">{performancePublication ? <Link href={`/v/${slug}/paremus`}>Paremusarvestus</Link> : null}{activityPublication ? <Link href={`/v/${slug}/aktiivsus`}>Aktiivsusarvestus</Link> : null}</nav> : null}
    <section className="personal-search"><div><h2>Leia enda tulemused</h2><p>Kirjuta osaleja ID või nimi.</p></div><form><input name="q" defaultValue={query} placeholder="Näiteks 1042 või Mari Maasik" /><button className="primary-button" type="submit">Otsi</button></form>{query.length >= 2 ? <div className="search-matches">{matches.length === 0 ? <p>Tulemusi ei leitud.</p> : matches.map((match, index) => <Link href={`/v/${slug}/${match.sportId}#participant-${match.participantId}-${match.entryId}`} key={`${match.sportId}_${match.externalId}_${index}`}><strong>{match.participantName}</strong><span>{match.externalId} · {match.sportName}</span></Link>)}</div> : null}</section>
    <section><div className="public-section-heading"><div><h2>Spordialad</h2><p>{sportRows.length} ala</p></div></div><div className="public-sport-list">{sportRows.map((sport) => { const publication = publicationRows.find((item) => item.sportId === sport.id); const available = publication && publication.state !== "hidden"; return <article key={sport.id}><span className="public-sport-number">{String(sport.displayOrder).padStart(2, "0")}</span><div><strong>{sport.name}</strong><small>{new Intl.DateTimeFormat("et-EE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Tallinn" }).format(sport.startsAt)}</small></div><span className={`public-status ${publication?.state ?? "hidden"}`}>{publication?.state === "final" ? "Lõplikud tulemused" : publication?.state === "preliminary" ? "Esialgsed tulemused" : "Tulemusi pole"}</span>{available ? <Link className="public-open" href={`/v/${slug}/${sport.id}`}>Vaata →</Link> : <span className="public-disabled">Pole avatud</span>}</article>; })}</div></section>
  </main>;
}
