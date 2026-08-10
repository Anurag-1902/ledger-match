# LedgerMatch Redesign — Apply Guide

Drop-in replacement files for the "Ledger" visual redesign. Functionality is unchanged — every tRPC call, prop signature, and the `upload → mapping → results` state machine are identical to your current code.

## What changed vs. the skill's raw output

The `ui-ux-pro-max` generator matched "reconciliation dashboard" to a **Real-Time Operations** pattern and recommended **OLED-dark + gold + purple with a text-glow**. Two of those are finance/AI-slop anti-patterns, so I kept what it got right and overrode the rest:

- **Kept:** Fira Code / Fira Sans (excellent for tabular financial data), the pre-delivery checklist, dark-mode capability.
- **Overrode:** dropped the purple accent, dropped the gold glow, made **light mode the default** (finance tools are used in daylight), and used a restrained **deep teal** as the single accent.

## Files (7)

| File | What it does |
|---|---|
| `src/app/globals.css` | New "Ledger" tokens (light + dark), three-state reconciliation colors, `.tabular` util, reduced-motion guard |
| `src/app/layout.tsx` | Fira Sans (`--font-sans`) + Fira Code (`--font-mono-figures`) |
| `src/app/providers.tsx` | Wraps app in `SmoothScroll`, sets `defaultTheme="light"` |
| `src/components/smooth-scroll.tsx` | **New file.** Lenis wrapper — reduced-motion aware, destroyed on route change, respects `data-lenis-prevent` |
| `src/app/page.tsx` | Sidebar nav (was tabs), stepper, ruled-ledger history list, tabular figures |
| `src/components/reconciliation/file-upload-area.tsx` | Fixes the `alert()` bug → `toast.error()`; teal/state tokens; labeled dropzones with connector |
| `src/components/reconciliation/results-dashboard.tsx` | State-token colors (no raw green/red/blue/orange), tabular figures, `data-lenis-prevent` on the table scroller, `<Skeleton>` + `<Empty>` |

## Steps

1. **Back up / branch first**
   ```bash
   cd ~/ledger-match
   git checkout -b ui-redesign
   ```

2. **Install Lenis** (the only new dependency)
   ```bash
   bun add lenis
   ```

3. **Copy the files in** — preserve the folder structure. From wherever you unzipped this:
   ```bash
   cp -R ledgermatch-redesign/src/* ~/ledger-match/src/
   ```
   Overwrites: `globals.css`, `layout.tsx`, `providers.tsx`, `page.tsx`, `file-upload-area.tsx`, `results-dashboard.tsx`. Adds: `smooth-scroll.tsx`.

4. **Run it**
   ```bash
   bun run dev
   ```
   Open http://localhost:3000.

5. **Verify (2 min)**
   - Sign in → sidebar shows Reconcile / History / Audit
   - Upload flow: stepper advances Upload → Map → Results
   - Drop a `.txt` file → you get a toast, **not** a browser `alert()`
   - Numbers (amounts, counts, %, confidence) render in mono and columns align
   - Theme toggle still flips light/dark
   - Results table scrolls crisply (it's `data-lenis-prevent`)

6. **Commit + push**
   ```bash
   git add -A
   git commit -m "feat(ui): Ledger redesign — teal/paper theme, tabular figures, Lenis smooth scroll"
   git push -u origin ui-redesign
   ```

## Not touched (by design)

- `src/server/**` — all tRPC routers, `matcher.ts`, `column-mapper.ts`, `file-parser.ts`
- `column-mapping-modal.tsx` and `audit-trail.tsx` still work as-is. They'll inherit the new tokens automatically. If you want them restyled to match (ruled tables, tabular figures), that's a clean follow-up — say the word.
- `navbar.tsx` already used `text-primary`, so it picks up teal for free.

## Rollback

```bash
git checkout main
git branch -D ui-redesign
```

## Notes

- **If the results table ever feels laggy** while scanning rows, move `<SmoothScroll>` out of `providers.tsx` and wrap only `src/app/(auth)/layout.tsx`. The data table already opts out via `data-lenis-prevent`, so this is belt-and-suspenders.
- **Animated icons (Animate UI):** intentionally not included. They're beta and the priority here was a clean, non-slop static design. Easy to layer on later if you want motion on the sidebar/upload icons.
- All numbers use `font-mono tabular`. If you spot a number that isn't aligned, add `className="font-mono tabular"` to it.
