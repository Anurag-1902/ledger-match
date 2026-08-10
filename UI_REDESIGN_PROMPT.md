# LedgerMatch — UI Redesign Prompt for Claude Code

# LedgerMatch — UI Redesign Prompt for Krut AI

> Paste everything below the line into the Krut AI chat for the ledger-match project.

---

Redesign the LedgerMatch UI. This is a **visual-only** change.

## Hard constraints — do not violate

- Do **not** change any tRPC router, procedure, mutation, or query in `src/server/`.
- Do **not** change the `step` state machine in `src/app/page.tsx` (`"upload" | "mapping" | "results"`).
- Do **not** change any component prop signature or handler (`onFilesUploaded`, `handleMappingConfirm`, `handleReset`, `runId` flow).
- Do **not** change `src/server/lib/matcher.ts`, `column-mapper.ts`, or `file-parser.ts`.
- Every existing feature must work identically after the change.

---

## 1. Replace the design tokens in `src/app/globals.css`

The current tokens are unmodified shadcn defaults — every color is `oklch(L 0 0)`, zero chroma. Replace the `:root` and `.dark` blocks with these.

```css
:root {
  --radius: 0.375rem;

  --background: oklch(0.9846 0.0037 92);
  --foreground: oklch(0.2178 0.0143 252);

  --card: oklch(1 0 0);
  --card-foreground: oklch(0.2178 0.0143 252);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.2178 0.0143 252);

  --primary: oklch(0.4211 0.0803 178);
  --primary-foreground: oklch(0.9846 0.0037 92);

  --secondary: oklch(0.9563 0.0055 250);
  --secondary-foreground: oklch(0.2178 0.0143 252);

  --muted: oklch(0.9563 0.0055 250);
  --muted-foreground: oklch(0.5133 0.0166 252);

  --accent: oklch(0.9401 0.0182 178);
  --accent-foreground: oklch(0.3211 0.0603 178);

  --destructive: oklch(0.5142 0.1687 27);
  --border: oklch(0.9018 0.0064 252);
  --input: oklch(0.9018 0.0064 252);
  --ring: oklch(0.4211 0.0803 178);

  /* Reconciliation state colors — three states, not two */
  --state-matched: oklch(0.5321 0.1121 158);
  --state-matched-bg: oklch(0.9601 0.0304 158);
  --state-unmatched: oklch(0.5142 0.1687 27);
  --state-unmatched-bg: oklch(0.9583 0.0271 27);
  --state-review: oklch(0.6021 0.1284 68);
  --state-review-bg: oklch(0.9631 0.0433 82);

  --chart-1: oklch(0.5321 0.1121 158);
  --chart-2: oklch(0.4211 0.0803 178);
  --chart-3: oklch(0.6021 0.1284 68);
  --chart-4: oklch(0.5142 0.1687 27);
  --chart-5: oklch(0.5133 0.0166 252);

  --sidebar: oklch(0.9701 0.0044 92);
  --sidebar-foreground: oklch(0.2178 0.0143 252);
  --sidebar-primary: oklch(0.4211 0.0803 178);
  --sidebar-primary-foreground: oklch(0.9846 0.0037 92);
  --sidebar-accent: oklch(0.9401 0.0182 178);
  --sidebar-accent-foreground: oklch(0.3211 0.0603 178);
  --sidebar-border: oklch(0.9018 0.0064 252);
  --sidebar-ring: oklch(0.4211 0.0803 178);
}

.dark {
  --background: oklch(0.1783 0.0089 252);
  --foreground: oklch(0.9601 0.0043 92);

  --card: oklch(0.2178 0.0107 252);
  --card-foreground: oklch(0.9601 0.0043 92);
  --popover: oklch(0.2178 0.0107 252);
  --popover-foreground: oklch(0.9601 0.0043 92);

  --primary: oklch(0.7212 0.0987 178);
  --primary-foreground: oklch(0.1783 0.0089 252);

  --secondary: oklch(0.2681 0.0121 252);
  --secondary-foreground: oklch(0.9601 0.0043 92);

  --muted: oklch(0.2681 0.0121 252);
  --muted-foreground: oklch(0.6821 0.0154 252);

  --accent: oklch(0.3012 0.0341 178);
  --accent-foreground: oklch(0.8821 0.0587 178);

  --destructive: oklch(0.6802 0.1587 27);
  --border: oklch(1 0 0 / 8%);
  --input: oklch(1 0 0 / 12%);
  --ring: oklch(0.7212 0.0987 178);

  --state-matched: oklch(0.7012 0.1201 158);
  --state-matched-bg: oklch(0.3012 0.0501 158);
  --state-unmatched: oklch(0.6802 0.1587 27);
  --state-unmatched-bg: oklch(0.3012 0.0687 27);
  --state-review: oklch(0.7621 0.1284 78);
  --state-review-bg: oklch(0.3121 0.0584 78);

  --chart-1: oklch(0.7012 0.1201 158);
  --chart-2: oklch(0.7212 0.0987 178);
  --chart-3: oklch(0.7621 0.1284 78);
  --chart-4: oklch(0.6802 0.1587 27);
  --chart-5: oklch(0.6821 0.0154 252);

  --sidebar: oklch(0.2178 0.0107 252);
  --sidebar-foreground: oklch(0.9601 0.0043 92);
  --sidebar-primary: oklch(0.7212 0.0987 178);
  --sidebar-primary-foreground: oklch(0.1783 0.0089 252);
  --sidebar-accent: oklch(0.3012 0.0341 178);
  --sidebar-accent-foreground: oklch(0.8821 0.0587 178);
  --sidebar-border: oklch(1 0 0 / 8%);
  --sidebar-ring: oklch(0.7212 0.0987 178);
}
```

Register the new state colors in the `@theme inline` block so Tailwind generates utilities:

```css
--color-state-matched: var(--state-matched);
--color-state-matched-bg: var(--state-matched-bg);
--color-state-unmatched: var(--state-unmatched);
--color-state-unmatched-bg: var(--state-unmatched-bg);
--color-state-review: var(--state-review);
--color-state-review-bg: var(--state-review-bg);
--font-mono: var(--font-mono-figures), ui-monospace, SFMono-Regular, monospace;
```

Add to `@layer base`:

```css
.tabular {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

## 2. Typography — `src/app/layout.tsx`

Replace the single Geist font with a pairing. Financial figures must use tabular monospace so columns align.

```ts
import { Inter_Tight, IBM_Plex_Mono } from "next/font/google";

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-figures",
  display: "swap",
});
```

Apply both variables to `<html>`. **Every currency amount, row count, percentage, and confidence score in the app must use `font-mono tabular`.**

## 3. Layout rework — `src/app/page.tsx`

- Kill `text-3xl font-bold tracking-tight`. Use `text-2xl font-medium tracking-[-0.02em]`.
- Replace the tab bar with a **left sidebar nav** (Reconcile / History / Audit Trail) using the existing `sidebar` primitive. Keep the same three views and the same `activeTab` state — only the presentation changes.
- Add a **stepper** above the reconcile view showing Upload → Map Columns → Results, with the current step marked. It reads from the existing `step` state; do not add new state.
- Replace `animate-pulse h-4 w-32 bg-muted rounded` loading bars with `<Skeleton>` blocks shaped like the content they replace.
- Wrap step transitions in a 180ms fade + 8px translate. No layout-shifting animations.

## 4. Reduce card usage

Cards should mark *containment*, not decoration.

- **History rows:** replace individual `<Card>` per run with one bordered container holding hairline-divided rows (`divide-y divide-border`). Ruled-ledger feel, not floating cards.
- **Empty states:** use the `<Empty>` primitive already in `src/components/ui/empty.tsx`, not a Card with a centered icon.
- **Upload:** keep one card, but make the two dropzones visually distinct — asymmetric, labeled "Internal Ledger" and "Bank Statement", with an arrow/connector between them implying reconciliation.

## 5. State color semantics

Replace all raw Tailwind color classes:

| Current | Replace with | Meaning |
|---|---|---|
| `text-green-500`, `text-green-600` | `text-state-matched` | Reconciled |
| `text-red-600` | `text-state-unmatched` | No counterpart found |
| — (new) | `text-state-review` | Amount/date mismatch within tolerance |

Unmatched rows are **amber (review)** when they matched on some fields but not others, and **red (unmatched)** only when no counterpart exists at all. Use `bg-state-*-bg` for row highlights.

## 6. Fix the alert() bug

`src/components/reconciliation/file-upload-area.tsx` uses a native `alert()` for invalid file types. Replace with `toast.error()` from sonner — already a dependency and used elsewhere in the app.

## 7. Animated icons — Animate UI

Install the Animate UI icon wrapper and icons via the shadcn registry (the project already has `components.json` and the `shadcn` CLI). Grab the exact CLI command from https://animate-ui.com/docs/icons/get-started — it is a `shadcn add` against the animate-ui registry. This will add `motion` as a dependency.

Use them **sparingly**, only where an icon communicates state change:

- Upload dropzone icon: `animateOnHover`
- Reconciliation-complete check: `animate` once on mount, with `persistOnAnimateEnd`
- Sidebar nav icons: `animateOnHover`
- Refresh/retry actions: `animateOnTap`

Do **not** animate every icon in the app, do not use `loop` anywhere, and do not animate icons inside table rows — it will thrash on long lists.

Note: Animate UI icons are in beta per their docs, so pin the version once it works.

## 8. Smooth scrolling — Lenis (scoped)

Install `lenis` and apply it **only to the auth route group** (`src/app/(auth)/layout.tsx`).

Do **not** apply Lenis to the dashboard. Reasons: the results table needs 1:1 scroll tracking for data scanning, and Lenis conflicts with the Radix/base-ui scroll-locking used by Dialog, DropdownMenu, Popover, Select, and Sheet throughout the app.

If Lenis is later extended to the dashboard, every nested scroll container — including `ScrollArea` and the results table wrapper — must carry `data-lenis-prevent`, and Lenis must be destroyed on route change.

Respect `prefers-reduced-motion`: skip Lenis initialization entirely when it is set.

## 9. Pre-delivery checklist

- [ ] No color token left at zero chroma
- [ ] All numeric values use `font-mono tabular`
- [ ] No `alert()` anywhere
- [ ] `cursor-pointer` on every clickable element
- [ ] Visible focus rings for keyboard nav
- [ ] Text contrast ≥ 4.5:1 in both light and dark mode
- [ ] `prefers-reduced-motion` respected
- [ ] Transitions 150–250ms, no bounce/spring on data UI
- [ ] Responsive at 375 / 768 / 1024 / 1440px
- [ ] All three tabs, upload, mapping, and results flows still work end to end
