import Link from "next/link";

export function PublicResultsNavigation({
  slug,
  active,
}: {
  slug: string;
  active: "sports" | "performance" | "activity";
}) {
  const base = `/v/${slug}`;
  return (
    <nav
      className="festival-report-links"
      aria-label="Avalike tulemuste vaated"
    >
      <Link aria-current={active === "sports" ? "page" : undefined} href={base}>
        Spordialade tulemused
      </Link>
      <Link
        aria-current={active === "performance" ? "page" : undefined}
        href={`${base}/paremus`}
      >
        Tulemusarvestus
      </Link>
      <Link
        aria-current={active === "activity" ? "page" : undefined}
        href={`${base}/aktiivsus`}
      >
        Aktiivsusarvestus
      </Link>
    </nav>
  );
}
