# Motion gaps: plan

Owner: Joey. Status: PR 1 merged ([#663](https://github.com/joeynguyen1412/werewolf-ui/pull/663)); PRs 2 to 5 built, pending review. Audited at `6e99c3ab` (0.2.0).

## Summary

The motion foundation is in place: tokens, `transition-control`, `animate-exit-*`, sliding indicators and the reduced motion rules. This plan adds no duration or easing token. It closes places where shipped components do not follow DESIGN.md 11 yet, then adds checks so they stay closed.

| PR | What | Size | Why this order |
| --- | --- | --- | --- |
| 1 | No arrival motion on content that was already there | M | A visible bug in shipped components |
| 2 | Status marks change in place | M | Seen on every upload, message and tool call |
| 3 | Rows and bars open and close their space | L | Needs the shared helper from PR 1 |
| 4 | Lint and render check for motion | M | Locks in PRs 1 to 3, and helps user projects |
| 5 | Motion page in the docs | M | Documents the final behavior |

Each PR stands alone and can ship without the ones after it. PR 3 is the exception: it needs PR 1.

## How the audit was done

- Read every file in `registry/werewolf/ui/` for transitions, `starting:`, exits and reduced motion, then read the likely gaps in full.
- Measured mount behavior on the live docs site, by inserting a copy of a rendered component and reading `getAnimations()`.
- Ran lint on a probe file with raw motion classes.
- Not covered: native was only searched for its animation calls, not reviewed or run. Vue was not measured; its tests require the same classes as React, so expect the same gaps.

## PR 1. No arrival motion on content that was already there

**Problem.** `starting:` styles run whenever an element enters the page, including the first time a screen opens. DESIGN.md 11 means them for things that arrive.

| Component | Result | Evidence |
| --- | --- | --- |
| MessageList with MessageBubble | Opening a conversation fades and raises every old message at once | Measured: 4 of 4 bubbles animate, 250ms |
| ToolCall, open by default | The panel grows from height 0 and pushes the page down | Measured: height and opacity, 250ms |
| Tree, expanded by default | Same, for each open branch | Measured: height and opacity, 250ms |
| Collapsible, `defaultOpen` | Same | Same classes, read in code, not measured |
| Checkbox, RadioGroup, TabsContent | A preset mark scales in, the first panel fades in | Measured: 160ms, 320ms and 160ms |
| Accordion | Correct: its primitive turns the first transition off | Measured, no change needed |

**Change**

1. Add `registry/werewolf/lib/presence.ts` to the `utils` registry item with one `usePresence`. Six React files hold their own version today: `collapsible`, `tool-call`, `tree`, `navbar`, `phone-input`, `dropdown-menu`. Replace them, keeping any behavior only one of them has.
2. A second hook, `useInitial`, is true while something that was on at the first render stays on. The component renders `data-initial`, and its entrance is written `not-data-initial:starting:*`, so its other transitions keep working. The server renders the attribute too, so it holds before hydration. It goes away on the first change.
3. Tree marks a branch as settled on `transitionend`. A branch that no longer animates on mount must start settled, or its focus rings stay clipped.
4. MessageList decides which messages are new. Only messages added after the last known one animate. Older history loaded at the top, and a switch to another conversation, show at once. Mark them before the list reads `scrollHeight`, because that read starts the transition.
5. Mirror all of it in Vue.

**Left out.** Two small fades still play on load: the Stepper marks (a step remounts when its status changes, and Stepper has no client code today) and the AttachmentPreview tile inside an old message.

**Done when**

- Inserting each component in its open state starts no `height` or `translate` animation.
- Opening a panel, or sending one message, still animates.
- Tests cover: first open, one new message, history added at the top, conversation switch, a Tree focus ring after mount.

## PR 2. Status marks change in place

**Problem.** DESIGN.md 11 says text and marks cross-fade in one cell, and calls the one-frame swap the most common motion bug in generated UI. These components still swap in one frame:

| Component | Swap | Change |
| --- | --- | --- |
| ToolCall | Spinner to check or warning | Cross-fade in one 16px cell |
| FileUpload row | Progress to file size, then a check appears | Cross-fade the second line; keep the check's space so the name does not shift |
| MessageBubble | Clock, check, double check, alert | Cross-fade the icon; the words of `failed` fade in |
| Composer | Send to Stop | One button for both, so focus stays on it |
| Table header | Sort arrows | Cross-fade the three carets |
| Checklist, read only | Dashed circle to check | Cross-fade |
| Input | Clear button and loading spinner | The clear button keeps its space and fades. The spinner fades in, and still takes space when it appears |

**Change**

- One shared part, `MarkSwap` (`lib/mark-swap.ts`), keeps every mark shown so far in one grid cell and fades opacity over `duration-fast ease-standard`. A mark that has not shown is not rendered, so a long chat stays light. Hidden marks are `aria-hidden` and `inert`.
- A hidden spinner is paused, so a long chat runs no hidden loops.
- No drawn check here: `icon-check-draw` needs both marks mounted from the start. A cross-fade is enough.
- Fades stay under reduced motion. Nothing moves.

**Done when** each swap has a test that both marks share one cell, screen readers get one status, and the row's width does not change between states.

## PR 3. Rows and bars open and close their space

**Problem.** DESIGN.md 11 says neighbours move with a change. Here they jump:

| Component | Today | Change |
| --- | --- | --- |
| TableSelectionBar | Returns `null` with no selection, so the table jumps on the first pick | Opens its height over `duration-medium ease-enter`, leaves with `animate-exit-collapse` |
| FileUpload rows | Appear and vanish in one frame | Same pattern for each row. A row stays mounted while it leaves |
| FieldError | Pushes the form down in one frame | Same pattern, and the text stays while it leaves |
| Composer reply bar and attachments | The reply fades in but the box jumps; both vanish at once | Same pattern |
| Tokenizer | A removed token vanishes and the rest jump | Left as it is: a token that shrinks would rewrap the lines around it while it moves |

**Change**

- One shared part, `Reveal` (`lib/reveal.ts`), on `usePresence` from PR 1. `useLeaving` keeps a removed row in its place until it has closed. No animation package.
- A leaving row is `inert` from its first frame. Focus moves before it leaves: to the file picker, the select-all box or the message field.
- `{error && <FieldError>}` opens with motion but leaves at once, because the app removes it. `<FieldError>{error}</FieldError>` does both.
- Screen readers hear an error once. The leaving copy is `aria-hidden`.
- Put spacing inside the part that closes, so no gap is left to jump at the end.
- Update DESIGN.md 11: Field is listed as a static container. Its error message becomes an exception.

**Not included.** Rows the app owns, such as Alert, AttachmentPreview and ListItem, are removed by the app, so the component cannot keep them on screen. A general list that animates its rows stays in Pro (`PresenceList`).

**Done when** removing the first, middle and last row works by mouse and keyboard, removing two rows quickly leaves none behind, and reduced motion only fades.

## PR 4. Lint and render check for motion

**Problem.** On a probe file, lint reported `ease-in-out` and `transition: all`. It passed `duration-300`, `animate-bounce`, `hover:scale-110`, `transition-[width]` and an endless inline animation.

**Lint.** Add one code, `WW_MOTION`, as a warning first:

| Finding | Suggestion |
| --- | --- |
| Raw duration, such as `duration-300` or `duration-[250ms]` | The nearest token |
| `animate-bounce` or `animate-ping`, or a loop without `motion-safe:` | `motion-safe:animate-pulse`, or remove it |
| Movement without `motion-safe:` | Add the prefix |
| Hover that scales | `overlay-hover` |
| Paired tokens split up, such as `ease-spring` without `duration-spring` | The matching pair |

No automatic fixes at first. An animation of one second or longer may keep its raw time. Run it on `registry/` and the docs before release and fix what it finds: a few of today's classes pair movement with `motion-reduce:transition-none`, which must count as safe.

**Render check.** Load the page once more with reduced motion on, and report any running animation that changes position, size or scale. Static lint cannot see this. On its first run it found that nine components still moved: their transition was behind `motion-safe:` and its duration was not, and a duration with no property list animates everything. They now carry `transition-none`, and lint reports the pattern. The Slider thumbs also slid in from the left on load; they no longer do.

**Frame sheet for reviews.** `npm run motion-frames -w @werewolf-ui/docs` pauses the motion a click starts at 0, 25, 50, 75 and 100% and saves one image per theme. Use it as the screenshot for motion PRs. It is a review aid, not a CI gate.

**Also update** `docs/cli.md`, `skills/werewolf-design/references/motion.md` and the lint tests.

## PR 5. Motion page in the docs

The docs have no page for motion. Add one in English and Vietnamese:

- Each duration and easing with a live demo, a replay button and quarter speed.
- When to use which: arrive, leave, slide, latch, change in place.
- What reduced motion keeps, with a switch to preview it.
- Copyable examples for the three common jobs: swap an icon, open a row, slide a selection.

Follow the existing page modules in `apps/docs/lib/docs/`, and refresh the sitemap dates.

## Checks for every PR

- `npm test`, docs typecheck and build, `npm run check:comments`.
- React and Vue change together. Update the spec when a part or attribute is added.
- Look at it in both themes, in right to left, with reduced motion, and on a phone.
- Animate `opacity`, `translate` and `scale`. Height and width only where a box gives up its space.
- For PRs 2 and 3, list the native components with the same gap. Native fixes go in their own PR.

## Left alone on purpose

- Tooltip and the command palette close at once, and keyboard actions stay instant.
- Chart values do not animate or count up (decided).
- No new spring, no bounce, no animated page backgrounds, no hover lift on cards.
