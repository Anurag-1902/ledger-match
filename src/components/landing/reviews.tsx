"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Quote, Loader2, PencilLine } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/hooks/use-auth";
import { StarRating, StarRatingInput } from "./star-rating";
import { cn } from "@/lib/utils";

type ReviewCard = {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  role: string | null;
  author: string;
};

/*
  Shown only while nobody has reviewed yet, so the marquee is never an empty
  strip on a fresh install. Replaced entirely by real rows as soon as one exists.
*/
const PLACEHOLDERS: ReviewCard[] = [
  {
    id: "seed-1",
    rating: 5,
    title: "Month-end went from two days to an afternoon",
    body: "The suggested column mapping got our SAP export right on the first try. What used to be a two-day VLOOKUP marathon is now something I finish before lunch.",
    role: "Financial controller",
    author: "Priya N.",
  },
  {
    id: "seed-2",
    rating: 5,
    title: "The exceptions list is the whole product",
    body: "I do not want a tool that claims 100% automatic. I want the 40 lines that need me, separated from the 1,200 that do not. This does exactly that.",
    role: "Senior accountant",
    author: "Marcus B.",
  },
  {
    id: "seed-3",
    rating: 5,
    title: "Audit trail saved us in review",
    body: "Our auditor asked why a particular entry was manually verified in March. Two clicks, full history, who did it and when. That conversation lasted a minute.",
    role: "Finance manager",
    author: "Ayesha K.",
  },
  {
    id: "seed-4",
    rating: 4,
    title: "Catches the near-misses",
    body: "A vendor paid one invoice as two transfers on different days. Flagged for review rather than dropped. That is the behaviour I want.",
    role: "AP lead",
    author: "Daniel O.",
  },
  {
    id: "seed-5",
    rating: 5,
    title: "No implementation project",
    body: "I uploaded a CSV and had results the same afternoon. No onboarding call, no schema registration, no consultant.",
    role: "Founder, small practice",
    author: "Ritu S.",
  },
  {
    id: "seed-6",
    rating: 5,
    title: "Reads bank descriptions properly",
    body: "Bank narration lines are noisy by nature. Fuzzy description scoring on top of amount and date matching does most of the work our juniors used to.",
    role: "Reconciliation analyst",
    author: "Tomás L.",
  },
];

export function Reviews() {
  const { session, isLoading: isAuthLoading } = useAuth();
  const topQuery = trpc.reviews.listTop.useQuery({ limit: 14 });
  const statsQuery = trpc.reviews.stats.useQuery();

  const reviews: ReviewCard[] =
    topQuery.data && topQuery.data.length > 0 ? topQuery.data : PLACEHOLDERS;

  const featured = useMemo(
    () =>
      [...reviews].sort(
        (a, b) => b.rating - a.rating || b.body.length - a.body.length
      )[0],
    [reviews]
  );

  const rest = reviews.filter((review) => review.id !== featured?.id);
  const rowA = rest.filter((_, index) => index % 2 === 0);
  const rowB = rest.filter((_, index) => index % 2 === 1);

  return (
    <section id="reviews" className="section">
      <div className="section-shell">
        <div className="reveal mx-auto max-w-2xl text-center">
          <p className="eyebrow">Reviews</p>
          <h2 className="display mt-6 text-[clamp(2.25rem,5.5vw,3.75rem)]">
            What finance teams say
          </h2>
          {statsQuery.data && statsQuery.data.total > 0 ? (
            <div className="mt-5 flex items-center justify-center gap-3">
              <StarRating value={Math.round(statsQuery.data.average)} size="md" />
              <span className="text-sm text-muted-foreground">
                <span className="tabular font-mono text-foreground">
                  {statsQuery.data.average.toFixed(1)}
                </span>{" "}
                from {statsQuery.data.total}{" "}
                {statsQuery.data.total === 1 ? "review" : "reviews"}
              </span>
            </div>
          ) : (
            <p className="mt-5 text-base text-muted-foreground sm:text-lg">
              Controllers, accountants and auditors closing their books with
              LedgerMatch.
            </p>
          )}
        </div>
      </div>

      {/* ---- Featured quote ---- */}
      {featured && (
        <div className="section-shell mt-14">
          <blockquote className="reveal rounded-2xl border border-border bg-card px-7 py-12 text-center sm:px-14 sm:py-16">
            <Quote className="mx-auto size-8 text-primary" strokeWidth={1.5} />
            <p className="display mx-auto mt-7 max-w-3xl text-[clamp(1.5rem,3.4vw,2.4rem)] leading-[1.25]">
              &ldquo;{featured.title ?? featured.body}&rdquo;
            </p>
            <footer className="mt-8 text-sm text-muted-foreground">
              — {featured.author}
              {featured.role ? `, ${featured.role}` : ""}
            </footer>
          </blockquote>
        </div>
      )}

      {/* ---- Scrolling top-rated reviews ---- */}
      <div className="mt-8 space-y-5">
        {topQuery.isLoading ? (
          <MarqueeSkeleton />
        ) : (
          <>
            <MarqueeRow reviews={rowA} duration="58s" />
            {rowB.length > 0 && (
              <MarqueeRow reviews={rowB} duration="72s" direction="reverse" />
            )}
          </>
        )}
      </div>

      <p className="section-shell mt-5 text-center text-xs text-muted-foreground">
        Top-rated reviews · hover to pause
      </p>

      {/* ---- Write a review ---- */}
      <div className="section-shell mt-20">
        <ReviewForm signedIn={Boolean(session)} isAuthLoading={isAuthLoading} />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Marquee                                                                    */
/* -------------------------------------------------------------------------- */

function MarqueeRow({
  reviews,
  duration,
  direction,
}: {
  reviews: ReviewCard[];
  duration: string;
  direction?: "reverse";
}) {
  if (reviews.length === 0) return null;

  // Repeat until the track is comfortably wider than any viewport, then render
  // it twice — the -50% keyframe lands exactly on the seam, so the loop is
  // continuous with no visible jump.
  const repeats = Math.max(2, Math.ceil(6 / reviews.length));
  const sequence = Array.from({ length: repeats }, () => reviews).flat();

  return (
    <div
      className="marquee"
      style={{ "--marquee-duration": duration } as React.CSSProperties}
    >
      {[0, 1].map((copy) => (
        <div
          key={copy}
          className="marquee-track"
          data-direction={direction}
          aria-hidden={copy === 1}
        >
          {sequence.map((review, index) => (
            <ReviewTile key={`${copy}-${review.id}-${index}`} review={review} />
          ))}
        </div>
      ))}
    </div>
  );
}

function ReviewTile({ review }: { review: ReviewCard }) {
  return (
    <figure
      tabIndex={0}
      className={cn(
        "flex w-[19rem] shrink-0 flex-col rounded-xl border border-border bg-card p-6 sm:w-[22rem]",
        "transition-colors duration-300 hover:border-primary/40",
        "focus-visible:outline-none focus-visible:border-primary/60"
      )}
    >
      <StarRating value={review.rating} />
      {review.title && (
        <p className="mt-4 text-[0.9375rem] font-medium leading-snug">
          {review.title}
        </p>
      )}
      <blockquote className="mt-2.5 line-clamp-5 text-sm leading-relaxed text-muted-foreground">
        {review.body}
      </blockquote>
      <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-xs font-medium text-accent-foreground">
          {review.author.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[0.8125rem] font-medium">
            {review.author}
          </span>
          {review.role && (
            <span className="block truncate text-xs text-muted-foreground">
              {review.role}
            </span>
          )}
        </span>
      </figcaption>
    </figure>
  );
}

function MarqueeSkeleton() {
  return (
    <div className="marquee">
      <div className="flex gap-5 px-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-56 w-[19rem] shrink-0 rounded-xl sm:w-[22rem]"
          />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Submission form                                                            */
/* -------------------------------------------------------------------------- */

function ReviewForm({
  signedIn,
  isAuthLoading,
}: {
  signedIn: boolean;
  isAuthLoading: boolean;
}) {
  const utils = trpc.useUtils();
  const mineQuery = trpc.reviews.mine.useQuery(undefined, { enabled: signedIn });

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("");
  const [body, setBody] = useState("");

  // Prefill once the user's existing review arrives, so resubmitting edits
  // rather than silently overwriting from a blank form.
  useEffect(() => {
    const mine = mineQuery.data;
    if (!mine) return;
    setRating(mine.rating);
    setTitle(mine.title ?? "");
    setRole(mine.role ?? "");
    setBody(mine.body);
  }, [mineQuery.data]);

  const submit = trpc.reviews.submit.useMutation({
    onSuccess: () => {
      toast.success("Thanks — your review is live.");
      utils.reviews.listTop.invalidate();
      utils.reviews.stats.invalidate();
      utils.reviews.mine.invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  const isEditing = Boolean(mineQuery.data);
  const tooShort = body.trim().length < 12;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (tooShort) {
      toast.error("Tell us a little more — at least a sentence.");
      return;
    }
    submit.mutate({
      rating,
      body: body.trim(),
      title: title.trim() || undefined,
      role: role.trim() || undefined,
    });
  };

  return (
    <div className="reveal mx-auto max-w-2xl rounded-2xl border border-border bg-card p-7 sm:p-10">
      <div className="flex items-start gap-3">
        <PencilLine className="mt-1 size-5 shrink-0 text-primary" strokeWidth={1.75} />
        <div>
          <h3 className="display text-2xl">
            {isEditing ? "Update your review" : "Add your review"}
          </h3>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isEditing
              ? "You have already reviewed LedgerMatch. Submitting again replaces what you wrote."
              : "Used LedgerMatch for a close? Tell other finance teams how it went."}
          </p>
        </div>
      </div>

      {isAuthLoading ? (
        <div className="mt-8 space-y-4">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : !signedIn ? (
        <div className="mt-8 rounded-xl border border-dashed border-border px-6 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Reviews are tied to an account so they stay accountable.
          </p>
          <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button
              render={<Link href="/sign-in" />}
              className="h-10 cursor-pointer rounded-full px-6"
            >
              Sign in to review
            </Button>
            <Button
              variant="outline"
              render={<Link href="/sign-up" />}
              className="h-10 cursor-pointer rounded-full px-6"
            >
              Create an account
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="space-y-2.5">
            <Label>Rating</Label>
            <StarRatingInput
              value={rating}
              onChange={setRating}
              disabled={submit.isPending}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="review-title">Headline</Label>
              <Input
                id="review-title"
                value={title}
                maxLength={80}
                placeholder="Cut our close from two days to one"
                onChange={(event) => setTitle(event.target.value)}
                disabled={submit.isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="review-role">Your role</Label>
              <Input
                id="review-role"
                value={role}
                maxLength={60}
                placeholder="Financial controller"
                onChange={(event) => setRole(event.target.value)}
                disabled={submit.isPending}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="review-body">Your review</Label>
              <span
                className={cn(
                  "tabular font-mono text-xs",
                  body.length > 600 ? "text-destructive" : "text-muted-foreground"
                )}
              >
                {body.length}/600
              </span>
            </div>
            <Textarea
              id="review-body"
              value={body}
              maxLength={600}
              rows={5}
              required
              placeholder="What did you reconcile, and how did it go?"
              onChange={(event) => setBody(event.target.value)}
              disabled={submit.isPending}
              className="resize-y"
            />
          </div>

          <Button
            type="submit"
            disabled={submit.isPending || tooShort}
            className="h-11 w-full cursor-pointer rounded-full sm:w-auto sm:px-8"
          >
            {submit.isPending && <Loader2 className="size-4 animate-spin" />}
            {isEditing ? "Update review" : "Post review"}
          </Button>
        </form>
      )}
    </div>
  );
}
