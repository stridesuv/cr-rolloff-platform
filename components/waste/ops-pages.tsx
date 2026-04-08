"use client";

import Link from "next/link";
import { ReactNode } from "react";

export function OpsPageActions({
  actions,
}: {
  actions: Array<{ label: string; href: string; tone?: "primary" | "secondary" }>;
}) {
  return (
    <div className="ops-action-row">
      {actions.map((action) => (
        <Link
          key={`${action.href}-${action.label}`}
          href={action.href}
          className={action.tone === "secondary" ? "button-secondary" : "button-primary"}
        >
          {action.label}
        </Link>
      ))}
    </div>
  );
}

export function OpsFilterBar({ children }: { children: ReactNode }) {
  return (
    <form className="card section-card ops-filter-bar" method="get">
      <div className="inline-select-grid">{children}</div>
    </form>
  );
}

export function OpsEmptyState({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <div className="inline-note">
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}

export function OpsPagination({
  page,
  totalPages,
  previousHref,
  nextHref,
}: {
  page: number;
  totalPages: number;
  previousHref?: string | null;
  nextHref?: string | null;
}) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div className="ops-pagination">
      <span>
        Page {page} of {totalPages}
      </span>
      <div className="ops-pagination-links">
        {previousHref ? (
          <Link href={previousHref} className="button-secondary">
            Previous
          </Link>
        ) : (
          <span className="button-secondary button-disabled">Previous</span>
        )}
        {nextHref ? (
          <Link href={nextHref} className="button-secondary">
            Next
          </Link>
        ) : (
          <span className="button-secondary button-disabled">Next</span>
        )}
      </div>
    </div>
  );
}
