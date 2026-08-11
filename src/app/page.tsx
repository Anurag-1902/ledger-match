"use client";

import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Benefits } from "@/components/landing/benefits";
import { Reviews } from "@/components/landing/reviews";
import { ClosingCta, SiteFooter } from "@/components/landing/footer";
import { useAuth } from "@/hooks/use-auth";
import { useReveal } from "@/hooks/use-reveal";

/**
 * Public marketing home. Deliberately not auth-gated — signed-out visitors
 * should be able to read what LedgerMatch is before being asked for an email.
 * The reconciliation app itself lives at /app.
 */
export default function HomePage() {
  const { session } = useAuth();
  const signedIn = Boolean(session);

  useReveal();

  return (
    <>
      <Hero signedIn={signedIn} />
      <div className="section-shell px-5 sm:px-8">
        <div className="hairline" />
      </div>
      <HowItWorks />
      <Benefits />
      <Reviews />
      <ClosingCta signedIn={signedIn} />
      <SiteFooter />
    </>
  );
}
