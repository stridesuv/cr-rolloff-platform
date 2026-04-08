"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavItem } from "@/types/domain";

export function RoleNav({
  title,
  items,
}: {
  title: string;
  items: NavItem[];
}) {
  const pathname = usePathname();

  return (
    <div className="section-stack" style={{ paddingTop: 28 }}>
      <div className="section-heading">
        <div>
          <div className="eyebrow">Navigation</div>
          <h1 className="card-title">{title}</h1>
        </div>
      </div>
      <div className="role-nav">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={pathname === item.href ? "is-active" : ""}>
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
