# DataTrend implementation plan

Approved design: `docs/specs/2026-10-16-data-trend-design.md`. Joey authorizes implementation inline on 2026-10-16.

## Constraints

Use existing tokens only, no new dependency or color math. Joey's follow-up makes tone automatic: up is success, down is danger and flat is neutral. No tone selector or public override. Keep Card and future Chart outside the metric block. Use existing registry/spec/preview patterns, English copy and no em dash. Preserve the default seed. Do not merge.

## Task 1: Accessible metric block

- [ ] Write `apps/docs/test/data-trend.test.tsx` for the reading order, decorative icons, each direction's automatic tone, localized direction labels, native attributes and value sizes.
- [ ] Run `npm test -w @werewolf-ui/docs -- test/data-trend.test.tsx` and confirm the missing-component failure.
- [ ] Create `registry/werewolf/ui/data-trend.tsx`. Export `DataTrend`, `DataTrendProps`, `DataTrendLabels`. Use lookup tables for icons, tone and value sizes; pass native div attributes through. Render label, value, direction text/change and optional comparison in order.
- [ ] Run the focused test and confirm it passes.

## Task 2: Distribution and documentation

- [ ] Create `components/data-trend.spec.json`, status draft. Document the approved API and examples for all directions, automatic tones, sizes, icon, localization, Card and Table composition.
- [ ] Add the registry item to `registry.json`, the component to `apps/docs/lib/example-scope.ts`, usage to `apps/docs/lib/usage.ts` and its interactive template to `apps/docs/lib/previews.ts`.
- [ ] Extend grouped heading token mapping in `apps/docs/lib/spec.ts` so every heading binding is verified against its existing bundled utility.
- [ ] Extend focused tests to validate bindings and render every example and playground combination through the actual docs renderer.
- [ ] Record approval and implementation pending review in the design spec, decision log, backlog and AGENTS inventory.

## Task 3: Verify and publish a draft PR

- [ ] Run `npm run build:cli`, `npm test`, `npm run typecheck -w @werewolf-ui/docs` and the language checker. Fix failures without loosening assertions.
- [ ] Run docs locally and verify DataTrend, the index preview, controls, samples, dark/light and narrow layout in the browser.
- [ ] Review the complete diff, fix actionable findings, commit and push with the pre-push hook enabled.
- [ ] Open a draft PR with exact local test counts and the required Chief of Staff review notice. Attach the PR to this chat.
