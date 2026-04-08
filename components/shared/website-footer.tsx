"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { readOnboardingComplete, readStoredRole } from "@/lib/client-session";

const footerLinks = {
  company: [
    { href: "/book", label: "Book a container" },
    { href: "/service-area", label: "Service area" },
    { href: "/contact", label: "Contact" },
    { href: "/ops/login", label: "Ops login" },
  ],
  legal: [
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/terms-of-service", label: "Terms of Service" },
    { href: "/membership-terms", label: "Account and Billing Terms" },
    { href: "/cancellation-policy", label: "Cancellation Policy" },
  ],
};

export function WebsiteFooter() {
  const pathname = usePathname();
  const [hideForOnboarding, setHideForOnboarding] = useState(false);

  useEffect(() => {
    const hide = pathname === "/" && !readStoredRole() && !readOnboardingComplete();
    setHideForOnboarding(hide);
  }, [pathname]);

  if (hideForOnboarding) {
    return null;
  }

  return (
    <footer className="website-footer">
      <div className="page-shell website-footer-inner">
        <div className="website-footer-brand">
          <BrandLogo href="/" size="sm" showWordmark />
          <p className="meta">
            C&amp;R Container Services runs online booking, dispatch, invoice follow-up, and customer self-service from
            one connected operations platform.
          </p>
        </div>
        <div className="website-footer-links">
          <div>
            <div className="eyebrow">Company</div>
            <div className="website-footer-link-list">
              {footerLinks.company.map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
          <div>
            <div className="eyebrow">Legal</div>
            <div className="website-footer-link-list">
              {footerLinks.legal.map((link) => (
                <Link key={link.href} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
