"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";

/**
 * App-wide smooth scrolling.
 *
 * Guardrails baked in:
 *  - Disabled entirely when the user prefers reduced motion.
 *  - Re-created on route change and destroyed on cleanup (no leaked RAF loops).
 *  - Any element carrying `data-lenis-prevent` scrolls natively. All Radix /
 *    base-ui popouts (Dialog, DropdownMenu, Popover, Select, Sheet) and the
 *    results table's ScrollArea should carry that attribute so their internal
 *    scroll and scroll-locking keep working with 1:1 pointer tracking.
 *
 * If the transaction table ever feels laggy while scanning rows, move this
 * wrapper from the root providers to the (auth) layout only.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      prevent: (node: Element) => node.hasAttribute("data-lenis-prevent"),
    });

    let frame = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, [pathname]);

  return <>{children}</>;
}
