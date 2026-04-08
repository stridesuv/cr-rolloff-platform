"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, LayoutDashboard, MapPinned, PhoneCall, UserRound } from "lucide-react";
import { readOnboardingComplete, readStoredRole } from "@/lib/client-session";

const publicNavItems = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/book", label: "Book", icon: CalendarDays },
  { href: "/service-area", label: "Area", icon: MapPinned },
  { href: "/contact", label: "Contact", icon: PhoneCall },
  { href: "/portal-access", label: "Portal", icon: UserRound },
];

const authenticatedNavItems = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/book", label: "Book", icon: CalendarDays },
  { href: "/portal", label: "Portal", icon: UserRound },
  { href: "/ops/dashboard", label: "Ops", icon: MapPinned },
  { href: "/contact", label: "Contact", icon: PhoneCall },
];

export function MobileBottomNav() {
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

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {(storedRole ? authenticatedNavItems : publicNavItems).map((item) => {
        const Icon = item.icon;
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

        return (
          <Link key={item.href} href={item.href} className={`mobile-bottom-link ${active ? "is-active" : ""}`}>
            <Icon size={18} strokeWidth={2.1} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
