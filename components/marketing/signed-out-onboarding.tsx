"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { readOnboardingComplete, readStoredRole, writeOnboardingComplete } from "@/lib/client-session";

const slides = [
  {
    id: "vehicle",
    title: "Luxury travel, on your schedule",
    body: "Flexible, premium transportation at your fingertips.",
    image: "/brand/stride-escalade.png",
    alt: "StRide Cadillac Escalade",
  },
  {
    id: "chauffeur",
    title: "Chauffeurs chosen for privacy and polish",
    body: "View driver profiles, ratings, and service fit before you reserve.",
    image: "/brand/stride-escalade.png",
    alt: "StRide chauffeur vehicle presentation",
  },
  {
    id: "booking",
    title: "Book now or schedule the next move",
    body: "Estimate routes, apply membership benefits, and let dispatch handle the details.",
    image: "/brand/stride-escalade.png",
    alt: "StRide booking experience",
  },
];

export function SignedOutOnboarding() {
  const [ready, setReady] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const forceOnboarding = params.get("onboarding") === "1";
    const hasSession = Boolean(readStoredRole());
    const onboardingComplete = readOnboardingComplete();

    setShowOnboarding(forceOnboarding || (!hasSession && !onboardingComplete));
    setReady(true);
  }, []);

  if (!ready || !showOnboarding) {
    return null;
  }

  const activeSlide = slides[activeIndex];
  const isLast = activeIndex === slides.length - 1;

  function finishOnboarding() {
    writeOnboardingComplete(true);
    setShowOnboarding(false);
  }

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card">
        <div className="onboarding-topbar">
          <BrandLogo href="/" size="sm" />
        </div>
        <div className="onboarding-visual">
          <Image src={activeSlide.image} alt={activeSlide.alt} fill className="onboarding-image" sizes="100vw" priority />
        </div>
        <div className="onboarding-copy">
          <h1>{activeSlide.title}</h1>
          <p>{activeSlide.body}</p>
        </div>
        <div className="onboarding-dots" aria-label="Onboarding progress">
          {slides.map((slide, index) => (
            <span key={slide.id} className={`onboarding-dot ${index === activeIndex ? "is-active" : ""}`} />
          ))}
        </div>
        <div className="onboarding-actions">
          {!isLast ? (
            <button type="button" className="button onboarding-button" onClick={() => setActiveIndex((current) => current + 1)}>
              Next
            </button>
          ) : (
            <button type="button" className="button onboarding-button" onClick={finishOnboarding}>
              Enter StRide
            </button>
          )}
          <button type="button" className="onboarding-skip" onClick={finishOnboarding}>
            Skip
          </button>
        </div>
        <div className="onboarding-links">
          <Link href="/auth/sign-in" className="button-secondary">
            Sign in
          </Link>
          <Link href="/auth/sign-up" className="button-ghost">
            Create account
          </Link>
        </div>
      </div>
    </div>
  );
}
