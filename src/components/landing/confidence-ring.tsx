"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Tone = "matched" | "unmatched" | "primary";

const STROKE: Record<Tone, string> = {
  matched: "var(--state-matched)",
  unmatched: "var(--state-unmatched)",
  primary: "var(--primary)",
};

/**
 * Percentage dial. The arc is drawn with stroke-dashoffset — a compositor-only
 * property — so it costs nothing to animate even while the page is scrolling.
 */
export function ConfidenceRing({
  value,
  label,
  tone = "matched",
  size = 118,
  className,
}: {
  value: number;
  label?: string;
  tone?: Tone;
  size?: number;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { threshold: 0.4 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (shown ? value : 0) / 100);

  return (
    <div className={cn("relative", className)} style={{ width: size, height: size }}>
      <svg
        ref={ref}
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={`${label ? `${label}: ` : ""}${value} percent`}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={STROKE[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 1.1s cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tabular display text-2xl leading-none">{value}%</span>
        {label && (
          <span className="mt-1 font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-muted-foreground">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
