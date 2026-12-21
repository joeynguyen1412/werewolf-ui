## Refinement

Named refinement passes change how a screen reads without inventing tokens, components or effects. Every pass keeps all Werewolf hard rules: tokens only, no hardcoded colors or raw spacing, no new primitives, no `font-bold`, no custom `tracking-*`, and no `border` paired with `shadow-*` on a floating layer.

#### bolder

Raise the visual focus of one named target using only what the system already owns.

- **What it changes:** only the named target. Step its heading or hero number up the type scale (`text-heading-1`, `text-display` with `tracking-display`), promote its container to a borderless `surface-panel` or its primary action to `bg-accent text-text-on-accent` (or `variant="glossy"` when no other glossy or solid primary button shares the view), and open the outer gap around it so the target breathes.
- **What it never changes:** anything outside the named target, existing navigation or layout structure, or the token palette. Never invent a color, a font, a gradient, a glow, a ring around a card, or a new component to make something "pop".
- **Rules it uses:** rules 1, 4, 6, 9, 24 and 25.
- **How to check:** run `npx werewolf-ui@latest lint` on the changed files. Verify the diff touches only the named target. Take desktop and 390px screenshots in dark and light mode (or `npx werewolf-ui@latest check <url>`) and confirm one element now leads the region without breaking contrast.

#### quieter

Remove competing weight around the main focus while keeping the product's point of view.

- **What it changes:** surrounding chrome and competing emphasis. Collapse nested or repeated Cards into spacing, a `border-t border-border` divider or a sunken block (`bg-background-well`); cut redundant badges, secondary icons and extra accent fills; step secondary labels down to `text-text-secondary`; open inner-versus-outer spacing so the eye rests on one primary action per region.
- **What it never changes:** the primary focus, the product's specific copy or structure, required states (errors, disabled reasons, loading placeholders), or touch target sizes (`size-target-min`). Never make text quieter with opacity (`opacity-*` or `/60`); use `text-text-secondary` or `text-text-tertiary`.
- **Rules it uses:** rules 6, 9, 11, 17, 20 and 22.
- **How to check:** run `npx werewolf-ui@latest lint` on the changed files. Take desktop and 390px screenshots in dark and light mode (or `npx werewolf-ui@latest check <url>`) and confirm the primary element still leads and the screen still passes the swap test.

#### polish

Fix drift against the Werewolf rules and the nearest documented example without redesigning the screen.

- **What it changes:** rule and craft details in place: sentence-case headings, `font-medium` instead of `font-bold`, inner gaps smaller than outer gaps, nested radii (`rounded-shell` minus the gap), borderless `surface-panel` Cards, `ring-1 ring-border` on shadowed floating layers, `transition-control duration-fast` on interactive controls, `ease-enter` / `animate-exit-*` on arriving and leaving layers, one `size` step per region, aligned edges (no 1 to 3px offsets), and `code-inline` for inline commands.
- **What it never changes:** layout structure, copy intent, information hierarchy, or component choices that already match the documented example. Do not redesign or add new sections during a polish pass.
- **Rules it uses:** rules 2, 3, 4, 5, 6, 9, 10, 13, 14, 17, 20 and 26.
- **How to check:** run `npx werewolf-ui@latest lint` on the changed files and fix every finding (or record why one is intentional in the hand-over note). Take desktop and 390px screenshots in dark and light mode plus reduced motion (or `npx werewolf-ui@latest check <url>`) and verify against the hand-back checklist.
