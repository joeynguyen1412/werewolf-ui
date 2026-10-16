# Floating BottomNav implementation plan

**Goal:** Replace the edge-to-edge BottomNav with a floating glass capsule and optional visible labels, as requested by Joey.

**Architecture:** Keep native navigation links, route-owned selection, count announcements and custom link composition. A transparent positioning wrapper owns the safe-area padding. Its inner list owns the material, capsule radius and elevation; each destination owns its selected pill. `showLabels` defaults to `true`; `false` visually hides text with `sr-only`.

## Constraints

- Use existing public tokens, 20px navigation icons and the existing interaction transitions.
- Keep all destinations named for assistive technology, including count announcements.
- Keep fixed mobile positioning and the documentation's relative positioning adapter.
- No new dependencies, tokens, seed changes or special refraction runtime.

## Tasks

1. Add behavior tests in `apps/docs/test/bottom-nav.test.tsx`: labels remain visible by default; `showLabels={false}` keeps names in visually hidden spans; changing the prop restores visible labels; badges, current-route selection and custom links work in either mode. Run `npm test -w @werewolf-ui/docs -- test/bottom-nav.test.tsx` and confirm the new behavior fails before implementation.
2. Update `registry/werewolf/ui/bottom-nav.tsx`: add `showLabels?: boolean` to root props/context; apply `sr-only` to labels when false. Move `material-thin` to an exported `bottomNavListClassName` with `rounded-full`, `p-xs`, `gap-xs`, `mb-sm` and `shadow-med`. Use rounded item pills with `min-h-(--size-element-xl)`, `gap-2xs`, `px-xs` and `py-xs`. Keep safe bottom padding on the outer wrapper and add the matching horizontal safe insets. Update the draft spec and binding test together.
3. Wire `showLabels` into `apps/docs/lib/previews.ts`, add a live playground toggle test and an icon-only spec example. Update the component backlog, AGENTS inventory and dated decision log, marking the implementation pending review.
4. Run the targeted component, preview, spec and utility checks, inspect the rendered documentation at mobile and desktop widths in both themes, and run `npm run build:cli`, `npm test`, and `npm run typecheck -w @werewolf-ui/docs`. Review the final diff and create a draft PR with the local pass counts and required Chief of Staff review note.

## Follow-up requested by Joey

1. Add tests for a persistent moving selection pill, solid count colors, count ordering and disabled behavior, and independent clickable examples with filled active icons.
2. Add a component-local selection-index hook. CSS calculates the pill width and translation from the number and index of the equal-width links; motion-safe gates its duration-medium transition. Keep the existing selected fill as the initial-render fallback. Require activeIcon, supply filled pairs in every demo, and give the count a solid danger fill with text-on-danger.
3. Use one shared documentation adapter to wrap every BottomNav in a 393px canvas with horizontal scrolling in narrower cells. Put the playground controls underneath it, move count last and disable it when badges are off. Give each spec example destination state and selectDestination handlers, using the existing code generator to print their setup.
4. Verify live transitions, rapid selection changes, reduced motion, all examples, filled icons, solid counters and the controls at mobile and desktop widths in both themes. Run the full repository gate and update draft PR #170.
