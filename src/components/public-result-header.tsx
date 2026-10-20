import Link from "next/link";
import type { ReactNode } from "react";

export function PublicResultHeader({
  title,
  backHref,
  backLabel,
  note,
  actions,
}: {
  title: string;
  backHref?: string;
  backLabel?: string;
  note?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="public-result-header">
      <div className="public-result-heading">
        {backHref && backLabel ? (
          <Link className="secondary-button public-result-back" href={backHref}>
            <span aria-hidden="true">←</span> {backLabel}
          </Link>
        ) : null}
        <h1>{title}</h1>
        {note}
      </div>
      {actions ? <div className="public-result-aside">{actions}</div> : null}
    </header>
  );
}
