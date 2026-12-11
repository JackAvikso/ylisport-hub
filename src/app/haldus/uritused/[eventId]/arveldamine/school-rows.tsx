"use client";

import { useId, useState, type ReactNode } from "react";

export function BillingSchoolRows({
  name,
  children,
  details,
}: {
  name: string;
  children: ReactNode;
  details: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();

  return (
    <tbody>
      <tr>
        <th scope="row">
          <button
            className="billing-school-toggle"
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen(!open)}
          >
            <span className="billing-school-chevron" aria-hidden="true" />
            <span>{name}</span>
          </button>
        </th>
        {children}
      </tr>
      <tr id={detailsId} className="billing-details-row" hidden={!open}>
        <td colSpan={7}>{details}</td>
      </tr>
    </tbody>
  );
}
