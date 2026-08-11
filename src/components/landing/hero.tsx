"use client";

import Link from "next/link";
import { ArrowRight, Check, MoveRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfidenceRing } from "./confidence-ring";
import { cn } from "@/lib/utils";

const ASSURANCES = [
  "CSV & Excel in",
  "Column mapping suggested",
  "Full audit trail",
];

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative overflow-hidden px-5 pb-20 pt-14 sm:px-8 md:pb-28 md:pt-20">
      <div className="ember-glow left-[-8rem] top-[-6rem] size-[26rem]" aria-hidden />
      <div className="ember-glow right-[-6rem] top-[14rem] size-[22rem]" aria-hidden />

      <div className="section-shell grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        {/* ---- Copy ---- */}
        <div className="reveal">
          <p className="eyebrow">
            Ledger <MoveRight className="size-3.5" aria-hidden /> Bank
          </p>

          <h1 className="display mt-7 text-[clamp(2.85rem,8.5vw,5.5rem)]">
            Close the books
            <br />
            <span className="italic text-primary">without</span> the
            <br />
            spreadsheet night
          </h1>

          <p className="mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            LedgerMatch is a financial reconciliation tool. Upload your internal
            ledger export and your bank statement, confirm the column mapping it
            suggests, and get back every matched pair, every exception, and a
            timestamped audit trail — in about a minute.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              render={<Link href={signedIn ? "/app" : "/sign-up"} />}
              className="group h-12 cursor-pointer rounded-full px-7 text-[0.95rem]"
            >
              {signedIn ? "Open the app" : "Start reconciling"}
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
            <Button
              variant="outline"
              render={<a href="#how-it-works" />}
              className="h-12 cursor-pointer rounded-full px-7 text-[0.95rem]"
            >
              See how it works
            </Button>
          </div>

          <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3">
            {ASSURANCES.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <Check className="size-4 text-primary" strokeWidth={2.5} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* ---- Match preview ---- */}
        <div
          className="reveal lg:justify-self-end"
          style={{ "--reveal-delay": "140ms" } as React.CSSProperties}
        >
          <MatchPreview />
        </div>
      </div>
    </section>
  );
}

function MatchPreview() {
  return (
    <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0 flex-1 space-y-5">
          <SourceRow
            label="Ledger"
            tone="neutral"
            date="14 Jul"
            description="INV-4471 · Meridian Supply Co."
            amount="18,420.00"
          />
          <div className="hairline" />
          <SourceRow
            label="Bank"
            tone="neutral"
            date="15 Jul"
            description="ACH CREDIT MERIDIAN SUPPLY"
            amount="18,420.00"
          />
        </div>

        <ConfidenceRing value={98} label="Match" className="shrink-0" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <StatusChip tone="matched">Matched</StatusChip>
        <span className="text-xs text-muted-foreground">
          Amount exact · description fuzzy · 1-day settlement offset
        </span>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl bg-muted/60 p-4">
        <Stat value="1,284" label="Matched" tone="matched" />
        <Stat value="37" label="Needs review" tone="review" />
        <Stat value="6" label="Unmatched" tone="unmatched" />
      </div>
    </div>
  );
}

function SourceRow({
  label,
  date,
  description,
  amount,
}: {
  label: string;
  tone: "neutral";
  date: string;
  description: string;
  amount: string;
}) {
  return (
    <div>
      <p className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1.5 truncate text-sm font-medium">{description}</p>
      <p className="mt-1 flex items-baseline gap-3 text-sm text-muted-foreground">
        <span className="tabular font-mono text-xs">{date}</span>
        <span className="tabular font-mono text-foreground">₹{amount}</span>
      </p>
    </div>
  );
}

function StatusChip({
  tone,
  children,
}: {
  tone: "matched";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "matched" && "bg-state-matched-bg text-state-matched"
      )}
    >
      <Check className="size-3" strokeWidth={3} />
      {children}
    </span>
  );
}

function Stat({
  value,
  label,
  tone,
}: {
  value: string;
  label: string;
  tone: "matched" | "review" | "unmatched";
}) {
  const toneClass = {
    matched: "text-state-matched",
    review: "text-state-review",
    unmatched: "text-state-unmatched",
  }[tone];

  return (
    <div>
      <p className={cn("tabular font-mono text-lg font-medium", toneClass)}>
        {value}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
