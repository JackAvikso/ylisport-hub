"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/login/actions";

type EventContext = {
  id: string;
  name: string;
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
}: {
  username: string;
  isSystemAdmin: boolean;
  events: EventContext[];
}) {
  const pathname = usePathname();
  const current = events.find((event) =>
    pathname.startsWith(`/haldus/uritused/${event.id}`),
  );
  const base = current ? `/haldus/uritused/${current.id}` : "";
  const links = current
    ? current.role === "representative"
      ? [
          item(base, "Ülevaade"),
          item(`${base}/registreerimine`, "Minu registreeringud"),
          item(`${base}/majutus`, "Majutus"),
        ]
      : [
          item(base, "Ülevaade"),
          item(`${base}/osalejad`, "Osalejate haldus"),
          item(`${base}/spordialad`, "Spordialade lisamine"),
          item(`${base}/registreerimine`, "Eelregistreerimine"),
          item(`${base}/esindaja-vaade`, "Esindaja vaade"),
          item(`${base}/tulemused`, "Tulemuste lisamine"),
          item(`${base}/aruanded`, "Üldtulemused"),
          item(`${base}/autasustamine`, "Autasustamine"),
          ...(current.role === "admin"
            ? [
                item(`${base}/kasutajad`, "Ürituse kasutajate haldus"),
                item(`${base}/seaded`, "Ürituse üldandmed"),
                item(`${base}/majutus`, "Majutus"),
                item(`${base}/audit`, "Auditilogi"),
              ]
            : [item(`${base}/majutus`, "Majutus")]),
        ]
    : [];

  return (
    <aside className="sidebar">
      <Link className="brand" href="/haldus">
        Spordiarvestus
      </Link>
      <nav aria-label="Põhinavigatsioon">
        <Link className={pathname === "/haldus" ? "active" : ""} href="/haldus">
          Üritused
        </Link>
        {current ? (
          <section className="event-nav">
            <div className="event-nav-heading">
              <Link href={base}>{current.name}</Link>
              <span className={`sidebar-state sidebar-state-${current.status}`}>
                {current.status === "active"
                  ? "Aktiivne"
                  : current.status === "finished"
                    ? "Lõpetatud"
                    : "Ettevalmistamisel"}
              </span>
            </div>
            <div className="event-nav-links">
              {links.map((link) => {
                const active =
                  link.href === base
                    ? pathname === base
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    className={active ? "active" : ""}
                    href={link.href}
                    key={link.href}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </section>
        ) : null}
        {isSystemAdmin ? (
          <Link
            className={pathname.startsWith("/haldus/kasutajad") ? "active" : ""}
            href="/haldus/kasutajad"
          >
            Süsteemi kasutajad
          </Link>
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
