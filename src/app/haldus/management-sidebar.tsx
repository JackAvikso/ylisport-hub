"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/login/actions";
import { ReportErrorForm } from "@/app/v/[slug]/report-error-form";
import { can } from "@/auth/permissions";
import { setAppearanceAction } from "./appearance-actions";
import { PasswordDialog } from "./password-dialog";

type EventContext = {
  id: string;
  name: string;
  publicSlug: string;
  allowValuableParticipant: boolean;
  lodgingEnabled: boolean;
  representativeBillingEnabled: boolean;
  status: "draft" | "active" | "finished";
  role: "admin" | "entrant" | "representative" | "awarder" | "director";
};

function item(href: string, label: string) {
  return { href, label };
}

export function ManagementSidebar({
  username,
  appearance,
  isSystemAdmin,
  events,
  openReportCounts,
  reportableSportsByEvent,
}: {
  username: string;
  appearance: "light" | "dark";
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
    ? current.role === "awarder"
      ? [
          item(`${base}/autasustamine`, "Autasustamine"),
          item(`${base}/avalikud-tulemused`, "Avalikud tulemused"),
        ]
      : current.role === "representative"
        ? [
            item(`${base}/korgkooli-osalejad`, "Kõrgkooli osalejad"),
            item(`${base}/registreerimine`, "Võistkondade registreerimine"),
            ...(current.allowValuableParticipant
              ? [item(`${base}/vaartuslik-osaleja`, "Väärtuslik osaleja")]
              : []),
            ...(current.lodgingEnabled && can(current.role, "lodging:view")
              ? [item(`${base}/majutus`, "Majutus")]
              : []),
            ...(current.representativeBillingEnabled
              ? [item(`${base}/arveldamine`, "Arveldamine")]
              : []),
            item(`${base}/minu-tulemused`, "Kõrgkooli tulemused"),
          ]
        : [
            item(`${base}/osalejad`, "Osalejate haldus"),
            item(
              `${base}/spordialad`,
              current.role === "director"
                ? "Spordialad"
                : "Spordialade lisamine",
            ),
            item(`${base}/registreerimine`, "Eelregistreerimine"),
            item(
              `${base}/tulemused`,
              current.role === "director"
                ? "Tulemused"
                : "Tulemuste sisestamine",
            ),
            item(`${base}/teavitatud-vead`, "Lahenduse ootel"),
            item(`${base}/autasustamine`, "Autasustamine"),
            item(`${base}/aruanded`, "Üldtulemused"),
            item(`${base}/avalikud-tulemused`, "Avalikud tulemused"),
            ...(current.role === "admin" || current.role === "director"
              ? [
                  ...(can(current.role, "lodging:view")
                    ? [item(`${base}/majutus`, "Majutus")]
                    : []),
                  ...(current.role === "admin"
                    ? [item(`${base}/arveldamine`, "Arveldamine")]
                    : []),
                  item(`${base}/seaded`, "Ürituse seaded"),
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
                  representativeMode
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
                pathname.startsWith("/haldus/korgkoolid") ? "active" : ""
              }
              href="/haldus/korgkoolid"
            >
              Kõrgkoolide alusnimekiri
            </Link>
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
        <PasswordDialog username={username} />
        <form action={setAppearanceAction}>
          <input
            name="appearance"
            type="hidden"
            value={appearance === "dark" ? "light" : "dark"}
          />
          <button
            aria-label="Vaheta vaate värviskeemi"
            className="appearance-toggle"
            type="submit"
          >
            {appearance === "dark" ? "Hele vaade" : "Tume vaade"}
          </button>
        </form>
        <form action={logoutAction}>
          <button type="submit">Logi välja</button>
        </form>
      </div>
    </aside>
  );
}
