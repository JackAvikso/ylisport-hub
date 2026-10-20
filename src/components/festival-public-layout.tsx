import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function FestivalPublicLayout({
  eventName,
  logoPath,
  children,
}: {
  eventName: string;
  logoPath: string | null;
  children: ReactNode;
}) {
  return (
    <main className="festival-results">
      <div className="festival-stripe" aria-hidden="true" />
      <div className="festival-site-header">
        <div className="festival-header-inner">
          <Link className="festival-brand" href="/tulemused">
            Ylisport <small>Hub</small>
          </Link>
        </div>
      </div>
      <header className="festival-hero">
        <div className="festival-hero-inner">
          {logoPath ? (
            <Image
              alt={`${eventName} logo`}
              src={logoPath}
              width={178}
              height={178}
              unoptimized
            />
          ) : (
            <span className="festival-logo-fallback" aria-hidden="true">
              Y
            </span>
          )}
          <div>
            <span>Tulemused</span>
            <h1>{eventName}</h1>
          </div>
        </div>
      </header>
      <div className="festival-stripe" aria-hidden="true" />
      <div className="festival-content public-shell">{children}</div>
    </main>
  );
}
