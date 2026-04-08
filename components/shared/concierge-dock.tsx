"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, ConciergeBell, Sparkles, Users, X } from "lucide-react";
import { readOnboardingComplete, readStoredRole } from "@/lib/client-session";

const publicDockLinks = [
  { href: "/#app-preview", label: "Book a space", icon: CalendarDays },
  { href: "/#connect", label: "Find creatives", icon: Users },
  { href: "/#architecture", label: "View MVP plan", icon: Sparkles },
] as const;

const authenticatedDockLinks = [
  { href: "/#app-preview", label: "Book a space", icon: CalendarDays },
  { href: "/#connect", label: "Find creatives", icon: Users },
  { href: "/#architecture", label: "View MVP plan", icon: Sparkles },
] as const;

export function ConciergeDock() {
  const pathname = usePathname();
  const [hideForOnboarding, setHideForOnboarding] = useState(false);
  const [open, setOpen] = useState(false);
  const [storedRole, setStoredRole] = useState<string | null>(null);

  useEffect(() => {
    const role = readStoredRole();
    setStoredRole(role);
    const hide = pathname === "/" && !role && !readOnboardingComplete();
    setHideForOnboarding(hide);
  }, [pathname]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  if (hideForOnboarding) {
    return null;
  }

  return (
    <div className="concierge-dock-shell">
      {open ? (
        <aside className="concierge-dock">
          <div className="concierge-dock-head">
            <div className="concierge-dock-headline">
              <span className="concierge-dock-icon">
                <ConciergeBell size={16} />
              </span>
              <div>
                <strong>Create House Quick Menu</strong>
                <div className="meta">Fast access to bookings, discovery, and the creative-membership MVP preview.</div>
              </div>
            </div>
            <button
              type="button"
              className="concierge-dock-close"
              onClick={() => setOpen(false)}
              aria-label="Close quick menu"
            >
              <X size={16} />
            </button>
          </div>
          <div className="concierge-dock-actions">
            {(storedRole ? authenticatedDockLinks : publicDockLinks).map((link) => {
              const Icon = link.icon;
              return (
                <Link key={link.href} href={link.href} className="concierge-dock-link">
                  <Icon size={15} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </aside>
      ) : null}

      <button
        type="button"
        className="concierge-dock-toggle"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls="create-house-quick-menu"
      >
        <ConciergeBell size={18} />
        <span>{open ? "Hide quick menu" : "Quick menu"}</span>
      </button>
    </div>
  );
}
