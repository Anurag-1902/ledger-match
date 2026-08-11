"use client";

import { Check, ArrowRight } from "lucide-react";
import { ConfidenceRing } from "./confidence-ring";

const BENEFITS = [
  {
    title: "Catch what eyeballs miss",
    body: "Transposed digits, a payment split across two deposits, a settlement that landed a day late. Amount, date and description are weighted separately so a near-miss surfaces as a review item instead of vanishing.",
  },
  {
    title: "Your mapping, not a fixed schema",
    body: "Column names are suggested, never enforced. Change a pairing and the run adapts — no admin has to pre-register a file format.",
  },
  {
    title: "Defensible by default",
    body: "Every run, every manual override and every note is written to an immutable audit log with who, what and when. Hand it to your auditor as-is.",
  },
  {
    title: "Get your close night back",
    body: "The tedious 90% resolves on its own. You spend your time on the handful of items that genuinely need judgement.",
  },
];

export function Benefits() {
  return (
    <section id="benefits" className="section">
      <div className="section-shell grid gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-20">
        <div>
          <div className="reveal">
            <p className="eyebrow">Benefits</p>
            <h2 className="display mt-6 text-[clamp(2.25rem,5.5vw,3.75rem)]">
              Reconciliation that{" "}
              <span className="italic text-primary">holds up</span>
            </h2>
            <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
              The point is not to match everything automatically. It is to be
              honest about what matched, what did not, and why.
            </p>
          </div>

          <ul className="mt-12 space-y-8">
            {BENEFITS.map((benefit, index) => (
              <li
                key={benefit.title}
                className="reveal flex gap-4"
                style={{ "--reveal-delay": `${index * 90}ms` } as React.CSSProperties}
              >
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-primary/40 text-primary">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-medium">{benefit.title}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">
                    {benefit.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="reveal rounded-2xl border border-border bg-card p-8 sm:p-10"
          style={{ "--reveal-delay": "160ms" } as React.CSSProperties}
        >
          <div className="flex items-center justify-center gap-6 sm:gap-9">
            <ConfidenceRing value={31} label="Before" tone="unmatched" size={128} />
            <ArrowRight
              className="size-5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <ConfidenceRing value={96} label="After" tone="matched" size={128} />
          </div>

          <p className="mt-8 text-center text-[0.9375rem] leading-relaxed text-muted-foreground">
            A representative month: a third of lines cleared by naive
            exact-amount matching, versus what settles once date tolerance and
            fuzzy description scoring are applied. The rest lands in review — not
            silently guessed at.
          </p>
        </div>
      </div>
    </section>
  );
}
