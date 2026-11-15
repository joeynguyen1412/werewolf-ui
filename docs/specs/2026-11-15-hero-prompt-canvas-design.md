# Homepage hero: prompt to screen on a canvas

Joey, 2026-11-15. Status: built, pending review.

## Layout

- `lg` and up: two columns. Left, `hero-content` (H1 with the `Selection` box, subhead, actions, works with), left aligned. Right, `hero-stage`: `hero-chat` above `hero-frame`.
- Below `lg`: one column, centered text, then the chat; below `md` the swipe row (`hero-cards`) replaces the frame.
- The panel stays inset (`radius-page`, border) and fills the first screen under the header from `lg`.

## Canvas

- Panel fill `bg-background-sunken`, a soft light from above in `globals.css` (`hero-spotlight`, background tokens only).
- Rulers (`hero-rulers`): a strip on the top and left inner edges. 8px ticks in `color-border`, a long tick and a number every 100px (`color-border-strong`, `font-mono text-xs text-text-tertiary`). `aria-hidden`, from `md`, `display: none` in forced colors.
- The frame floats on it: `bg-background-surface`, `shadow-med`, `rounded-container`, 4:5, no taller than the room under the header and chat.

## Motion (all `motion-safe:`)

One clock in steps of `duration-fast` (`heroTimeline` in `hero-stage.tsx`): the headline items 0 to 3, the user bubble 4, each prompt word 0.4 apart, the reply, then the blocks one step apart. Each part fades and rises with `duration-medium` and `ease-enter`. With reduced motion everything is shown at once.

## Scene handoff

- `measure` reads the six `hero-frame-slot` rects as the blocks' start poses. A block is laid out at its bento size and scaled to the slot, so it is only resized once.
- While the hero scrolls up, the start pose rides with it, then blends into the bento cell (`fly` step unchanged). Bento, merge, compare and focus stops are unchanged.
- Pinned, the frame's own block copies are `pin:hidden` and the scene's blocks sit over the slots. Not pinned (narrow, short, reduced motion) the copies are the picture.

## Copy

`chat` in `apps/docs/lib/docs/home.ts`: `you`, `agent`, `prompt`, `reply`, EN and VI.

## Tests

`home-hero.test.tsx` (no aurora, grain or effect palette on the panel; rulers decorative; chat and frame hidden; selection box in EN and VI), `home-scene.test.tsx` (frame slots, no hover, `hero` phase), `docs-pages.test.tsx` (one `data-aurora` and one `data-grain` left, on the Pro board).
