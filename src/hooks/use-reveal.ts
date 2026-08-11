"use client";

import { useEffect } from "react";

/**
 * Reveals every `.reveal` element inside the document as it enters the viewport
 * by flipping `data-shown`. The transition itself lives in globals.css, so this
 * hook only ever touches a single data attribute — no per-frame JS, no layout
 * reads, and nothing that can jank the scroll.
 *
 * Elements are unobserved once shown, so a long page settles to zero observers.
 */
export function useReveal() {
  useEffect(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(".reveal:not([data-shown])")
    );

    if (nodes.length === 0) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.setAttribute("data-shown", "true"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.setAttribute("data-shown", "true");
          observer.unobserve(entry.target);
        });
      },
      // Fire a little before the element is fully on screen so the motion has
      // finished by the time the reader's eye arrives.
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
}
