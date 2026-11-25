import Link from "next/link";
import { getPublicReportVisibility } from "@/reports/public-navigation";

export async function PublicResultsNavigation({
  slug,
  active,
}: {
  slug: string;
  active: "sports" | "performance" | "activity";
}) {
  const base = `/v/${slug}`;
  const visible = await getPublicReportVisibility(slug);
  return (
    <nav
      className="festival-report-links"
      aria-label="Avalike tulemuste vaated"
    >
      <Link aria-current={active === "sports" ? "page" : undefined} href={base}>
        Spordialade tulemused
      </Link>
      {visible.performance ? (
        <Link
          aria-current={active === "performance" ? "page" : undefined}
          href={`${base}/paremus`}
        >
          Tulemusarvestus
        </Link>
      ) : null}
      {visible.activity ? (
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
