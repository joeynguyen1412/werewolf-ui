# Homepage hero: prompt to screen on a canvas

Joey, 2026-11-15. Status: built, pending review.

## Layout

- `lg` and up: two columns. Left, `hero-content` (H1 with the `Selection` box, subhead, actions, works with), left aligned. Right, `hero-stage`: `hero-chat` above `hero-frame`.
- Below `lg`: one column, centered text, then the chat; below `md` the swipe row (`hero-cards`) replaces the frame.
- The panel stays inset (`radius-page`, border) and fills the first screen under the header from `lg`.

## Canvas

- Panel fill `bg-background-sunken`, a soft light from above in `globals.css` (`hero-spotlight`, background tokens only), and a dot grid: an SVG pattern of 1px dots every 20px in `color-border-strong`, masked to fade toward the edges. No lines, no crosses.
- Rulers (`hero-rulers`): a 16px strip on the top and left inner edges, over the dots. Ticks in `color-border`: short every 8px, medium every 50px, long every 100px; a `font-mono text-xs text-text-tertiary` number every 200px (`text-xs` is the smallest type token). `aria-hidden`, from `md`, `display: none` in forced colors.
- The frame floats on it: `bg-background-surface`, `shadow-med`, `rounded-container`, 4:5, no taller than the room under the header and chat.

## Sequence (`components/home/hero-sequence.ts`)

Every time is in the `TIMING` table at the top of that file (ms; the long motions read the `--duration-*` tokens).

| Step | What happens | Time |
| --- | --- | --- |
| Start | After the headline reveal | 500 |
| 1 Composer | The composer (box padding, text on top, toolbar row with the send button under it) is on screen from the first paint with its placeholder, over the user's message place; the caret blinks | 350 wait |
| 2 Typing | The prompt, a character at a time, random 25 to 45 each, +160 after a comma | about 1500 |
| 3 Enter | A beat, then the send button is pressed (`scale-pressed`, pressed overlay) | 300 + 140 |
| 4 Sent | The composer's box shrinks to the message's box (`clip-path: inset() round`, no scaling), its fill turns accent, its text fades while the message's text fades in at its final place (`--ease-standard`) | 300 |
| 5 Agent | Avatar and a small bubble with three dots in, then the reply word by word (40 to 60 each); the bubble grows with the words, the dots fade as the first word fades in | 200 + 650 + about 450 |
| 6 Screen | The frame (`duration-slow`), its rail and top bar after 150, the six blocks from 300, 70 apart (`duration-medium`, `ease-enter`) | about 1000 |

About 5 seconds in all. Rules:

- Only transform and opacity animate (Web Animations). Text streams by revealing spans that are already laid out; React does not re-render the hero. No `will-change`.
- The server HTML is the end state. `data-hero-seq="pending"` draws the start state only with `(scripting: enabled)` and no reduced-motion preference; every part is hidden by opacity, never display, so each box is final from the first paint (layout shift 0) and the scene measures the frame's slots in place. The frame's look is its own layer, so the slots never move.
- If the script has not started 4 seconds after load (a failed or very slow bundle), CSS shows the end state by itself (`data-hero-seq` still `pending`; pinned, the scene's blocks need the script and stay empty).
- It plays once per page load, pauses while the tab is hidden, and goes to the end state when the page is scrolled, something in the hero takes focus, or it cannot run (reduced motion, no scripting, no Web Animations).
- The composer is absolute over the user's message place (it reserves no room). The reply has an invisible slot holding its final box; `reply-live` is the bubble that hugs the streamed words, sized from its text by the script and eased with `duration-fast`, inside `contain: layout paint`. Bubbles carry no shadow (paint containment would cut it). Avatars are `md`.
- Pinned, the scene's own blocks come in on the same clock (`scene-block-in`). On phones the same script runs on the stacked layout; the swipe row of cards arrives where the frame would.

## Scene handoff

- `measure` reads the six `hero-frame-slot` rects as the blocks' start poses. A block is laid out at its bento size and scaled to the slot, so it is only resized once.
- While the hero scrolls up, the start pose rides with it, then blends into the bento cell (`fly` step unchanged). Bento, merge, compare and focus stops are unchanged.
- Pinned, the frame's own block copies are `pin:hidden` and the scene's blocks sit over the slots. Not pinned (narrow, short, reduced motion) the copies are the picture.

## Copy

`chat` in `apps/docs/lib/docs/home.ts`: `you`, `agent`, `prompt`, `reply`, EN and VI.

## Tests

`hero-sequence.test.tsx` (order, end state, scroll and focus jump, reduced motion and no scripting, only transform and opacity), `home-hero.test.tsx` (no aurora, grain or effect palette on the panel; rulers decorative; chat and frame hidden; selection box in EN and VI), `home-scene.test.tsx` (frame slots, no hover, `hero` phase), `docs-pages.test.tsx` (one `data-aurora` and one `data-grain` left, on the Pro board).
