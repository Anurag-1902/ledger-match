"use client";

import { Upload, Columns3, ScrollText } from "lucide-react";

const STEPS = [
  {
    icon: Upload,
    title: "Upload both files",
    body: "Drop in your ledger export and your bank statement. CSV or Excel, whatever your accounting package spits out. Nothing to configure first.",
  },
  {
    icon: Columns3,
    title: "Confirm the mapping",
    body: "LedgerMatch reads both headers and proposes which column pairs with which, with a confidence score on each. Correct anything it got wrong, then run it.",
  },
  {
    icon: ScrollText,
    title: "Work the exceptions",
    body: "Matched pairs settle out of the way. What is left is the short list that actually needs a human — flag, verify, annotate. Every action is written to the audit trail.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section">
      <div className="section-shell">
        <div className="reveal mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="display mt-6 text-[clamp(2.25rem,5.5vw,3.75rem)]">
            Three steps, about a minute
          </h2>
          <p className="mt-5 text-base text-muted-foreground sm:text-lg">
            No implementation project, no mapping templates to maintain, no
            spreadsheet gymnastics. Upload, confirm, review.
          </p>
        </div>

        <ol className="mt-16 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="reveal"
              style={{ "--reveal-delay": `${index * 110}ms` } as React.CSSProperties}
            >
              <div className="relative inline-flex">
                <span className="flex size-14 items-center justify-center rounded-2xl border border-border bg-card text-primary">
                  <step.icon className="size-6" strokeWidth={1.6} />
                </span>
                <span className="tabular absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-primary font-mono text-[0.6875rem] font-semibold text-primary-foreground">
                  {index + 1}
                </span>
              </div>

              <h3 className="display mt-6 text-2xl">{step.title}</h3>
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
