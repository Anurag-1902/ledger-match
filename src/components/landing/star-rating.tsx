"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const VALUES = [1, 2, 3, 4, 5];

export function StarRating({
  value,
  size = "sm",
  className,
}: {
  value: number;
  size?: "sm" | "md";
  className?: string;
}) {
  const dimension = size === "md" ? "size-5" : "size-4";

  return (
    <div
      className={cn("flex items-center gap-1", className)}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {VALUES.map((star) => (
        <Star
          key={star}
          className={cn(
            dimension,
            star <= value
              ? "fill-primary text-primary"
              : "fill-transparent text-border"
          )}
          strokeWidth={1.5}
          aria-hidden
        />
      ))}
    </div>
  );
}

export function StarRatingInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;

  return (
    <div
      className="flex items-center gap-1"
      onMouseLeave={() => setHovered(0)}
      role="radiogroup"
      aria-label="Rating"
    >
      {VALUES.map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? "" : "s"}`}
          disabled={disabled}
          onMouseEnter={() => setHovered(star)}
          onFocus={() => setHovered(star)}
          onBlur={() => setHovered(0)}
          onClick={() => onChange(star)}
          className={cn(
            "cursor-pointer rounded-sm p-0.5 transition-transform duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            "hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50"
          )}
        >
          <Star
            className={cn(
              "size-6 transition-colors duration-150",
              star <= active
                ? "fill-primary text-primary"
                : "fill-transparent text-border"
            )}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );
}
