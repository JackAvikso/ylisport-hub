"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/login/actions";
import { ReportErrorForm } from "@/app/v/[slug]/report-error-form";
import { can } from "@/auth/permissions";

type EventContext = {
  id: string;
  name: string;
  publicSlug: string;
  status: "draft" | "active" | "finished";
  role: "admin" | "entrant" | "representative";
};

function item(href: string, label: string) {
  return { href, label };
}

export function ManagementSidebar({
  username,
  isSystemAdmin,
  events,
  openReportCounts,
  reportableSportsByEvent,
}: {
  username: string;
  isSystemAdmin: boolean;
  events: EventContext[];
  openReportCounts: Record<string, number>;
  reportableSportsByEvent: Record<string, Array<{ id: string; name: string }>>;
}) {
  const pathname = usePathname();
  const current = events.find((event) =>
    pathname.startsWith(`/haldus/uritused/${event.id}`),
  );
  const base = current ? `/haldus/uritused/${current.id}` : "";
  const links = current
    ? current.role === "representative"
      ? [
          item(`${base}/registreerimine`, "Võistkondade registreerimine"),
          item(`${base}/vaartuslik-osaleja`, "Väärtuslik osaleja"),
          ...(can(current.role, "lodging:view")
            ? [item(`${base}/majutus`, "Majutus")]
            : []),
          item(`${base}/minu-tulemused`, "Kõrgkooli tulemused"),
        ]
      : [
          item(`${base}/osalejad`, "Osalejate haldus"),
          item(`${base}/spordialad`, "Spordialade lisamine"),
          item(`${base}/registreerimine`, "Eelregistreerimine"),
          item(`${base}/tulemused`, "Tulemuste sisestamine"),
          item(`${base}/teavitatud-vead`, "Lahenduse ootel"),
          item(`${base}/autasustamine`, "Autasustamine"),
          item(`${base}/aruanded`, "Üldtulemused"),
          item(`${base}/avalikud-tulemused`, "Avalikud tulemused"),
          ...(current.role === "admin"
            ? [
                ...(can(current.role, "lodging:view")
                  ? [item(`${base}/majutus`, "Majutus")]
                  : []),
                item(`${base}/seaded`, "Ürituse üldandmed"),
                item(`${base}/kasutajad`, "Ürituse kasutajate haldus"),
              ]
            : []),
          item(`${base}/audit`, "Auditilogi"),
        ]
    : [];

  return (
    <aside
      className={`sidebar${current?.role === "representative" ? " representative-sidebar" : ""}`}
    >
      <Link className="brand" href="/haldus">
        Ylisport <span>Hub</span>
      </Link>
      <nav aria-label="Põhinavigatsioon">
        <Link className={pathname === "/haldus" ? "active" : ""} href="/haldus">
          Üritused
        </Link>
        {pathname === "/haldus" && events.length > 0 ? (
          <div
            className="event-list-nav"
            role="group"
            aria-label="Ürituste valik"
          >
            {events.map((event) => (
              <Link href={`/haldus/uritused/${event.id}`} key={event.id}>
                {event.name}
              </Link>
            ))}
          </div>
        ) : null}
        {current ? (
          <section className="event-nav">
            <div className="event-nav-heading">
              <Link
                aria-current={pathname === base ? "page" : undefined}
                href={base}
              >
                {current.name}
              </Link>
              {current.status !== "active" ? (
                <span
                  className={`sidebar-state sidebar-state-${current.status}`}
                >
                  {current.status === "finished"
                    ? "Lõpetatud"
                    : "Ettevalmistamisel"}
                </span>
              ) : null}
            </div>
            <div className="event-nav-links">
              {links.map((link) => {
                const active = pathname.startsWith(link.href);
                return (
                  <Link
                    className={active ? "active" : ""}
                    href={link.href}
                    key={link.href}
                  >
                    {link.label}
                    {link.href === `${base}/teavitatud-vead` &&
                    openReportCounts[current.id] > 0
                      ? ` (${openReportCounts[current.id]})`
                      : ""}
                  </Link>
                );
              })}
              {current.role === "representative" ? (
                <ReportErrorForm
                  eventId={current.id}
                  slug={current.publicSlug}
                  sports={reportableSportsByEvent[current.id] ?? []}
                  triggerClassName="sidebar-report-error"
                />
              ) : null}
            </div>
          </section>
        ) : null}
        {isSystemAdmin ? (
          <>
            <Link
              className={
                pathname.startsWith("/haldus/majutuskohad") ? "active" : ""
              }
              href="/haldus/majutuskohad"
            >
              Majutuskohtade alusnimekiri
            </Link>
            <Link
              className={
                pathname.startsWith("/haldus/kasutajad") ? "active" : ""
              }
              href="/haldus/kasutajad"
            >
              Süsteemi kasutajad
            </Link>
          </>
        ) : null}
      </nav>
      <div className="sidebar-user">
        <span>{username}</span>
        <form action={logoutAction}>
          <button type="submit">Logi välja</button>
        </form>
      </div>
    </aside>
  );
}
