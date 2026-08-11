"use client";

import Link from "next/link";
import { ArrowRight, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ClosingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="section pt-0">
      <div className="section-shell">
        <div className="reveal relative overflow-hidden rounded-3xl border border-border bg-card px-7 py-20 text-center sm:px-16">
          <div
            className="ember-glow left-1/2 top-1/2 size-[30rem] -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          />
          <h2 className="display mx-auto max-w-3xl text-[clamp(2.25rem,5.5vw,3.75rem)]">
            Your next close starts{" "}
            <span className="italic text-primary">tonight</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Upload one ledger and one statement and see what reconciles. It takes
            about as long as opening the spreadsheet would have.
          </p>
          <Button
            render={<Link href={signedIn ? "/app" : "/sign-up"} />}
            className="group mt-10 h-12 cursor-pointer rounded-full px-8 text-[0.95rem]"
          >
            {signedIn ? "Open the app" : "Get started free"}
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Button>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border px-5 py-12 sm:px-8">
      <div className="section-shell flex flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Scale className="size-3.5" strokeWidth={2.25} />
          </span>
          <span className="display text-lg">
            Ledger<span className="italic text-primary">Match</span>
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm text-muted-foreground">
          <a
            href="#how-it-works"
            className="cursor-pointer transition-colors hover:text-foreground"
          >
            How it works
          </a>
          <a
            href="#benefits"
            className="cursor-pointer transition-colors hover:text-foreground"
          >
            Benefits
          </a>
          <a
            href="#reviews"
            className="cursor-pointer transition-colors hover:text-foreground"
          >
            Reviews
          </a>
          <Link
            href="/app"
            className="cursor-pointer transition-colors hover:text-foreground"
          >
            Open app
          </Link>
        </nav>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} LedgerMatch
        </p>
      </div>
    </footer>
  );
}
