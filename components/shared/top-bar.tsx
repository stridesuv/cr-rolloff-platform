"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { readOnboardingComplete, readStoredRole } from "@/lib/client-session";

const publicLinks = [
  { href: "/", label: "Home" },
  { href: "/book", label: "Book" },
  { href: "/service-area", label: "Service area" },
  { href: "/contact", label: "Contact" },
  { href: "/ops/login", label: "Ops" },
];

const authenticatedLinks = [
  { href: "/", label: "Home" },
  { href: "/book", label: "Book" },
  { href: "/portal", label: "Portal" },
  { href: "/service-area", label: "Service area" },
  { href: "/ops/dashboard", label: "Ops" },
];

export function TopBar() {
  const pathname = usePathname();
  const [hideForOnboarding, setHideForOnboarding] = useState(false);
  const [storedRole, setStoredRole] = useState<string | null>(null);

  useEffect(() => {
    const role = readStoredRole();
    setStoredRole(role);
    const hide = pathname === "/" && !role && !readOnboardingComplete();
    setHideForOnboarding(hide);
  }, [pathname]);

  if (hideForOnboarding) {
    return null;
  }

  const profileHref =
    storedRole === "CUSTOMER" ? "/portal" : storedRole ? "/ops/dashboard" : "/portal-access";

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand-lockup">
          <BrandLogo size="sm" showWordmark />
          <span className="brand-subtitle">
            Roll-off container booking, dispatch, billing, and customer self-service in one platform.
          </span>
        </div>
        <div className="topbar-actions">
          <nav className="topnav desktop-topnav">
            {(storedRole ? authenticatedLinks : publicLinks).map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </nav>
          <Link
            href={profileHref}
            className="profile-circle-link"
            aria-label={storedRole ? "Open account area" : "Open customer portal or sign in"}
            title={storedRole ? "Account area" : "Portal access"}
          >
            <UserRound size={18} />
          </Link>
        </div>
      </div>
    </header>
  );
}
