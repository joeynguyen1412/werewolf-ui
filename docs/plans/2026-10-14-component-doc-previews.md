# Component documentation previews

Goal: implement Joey's approved 2026-10-14 scope in an isolated checkout based on origin/main c85cf24. No PR, merge or publication.

1. Fix the shared DemoCell: keep inactive panels mounted but remove them from layout sizing. Retain their invisible state, focus exclusion and local state. Portals remain owned by components. Remove arbitrary minimum heights from demo content. Verify desktop and 375px popup geometry, dismissal, focus, scrolling and Code tab switching.
2. Render DropdownMenuShortcut with Kbd small, preserve its span attributes and alignment wrapper. Add the registry Kbd dependency and update shortcut spec bindings. Kbd from #147 is already on main; do not edit it.
3. Add icon-only and icon-with-text Toggle and ToggleGroup examples, including selected and disabled states and single/multiple groups. Wire iconOnly to group items rather than the root. Icons are 16px up to lg and 20px in xl; icon-only controls retain names.
4. Simplify picker controls without removing public props. ColorPicker keeps variant, size, defaultValue, triggerLabel, swatches, disabled and invalid; accessibility strings follow page language, hex input stays visible, opening is interactive and alignment uses start. DatePicker keeps mode, disabled, numberOfMonths and placeholder; locale follows page language, week start follows locale, range labels follow page language, selection remains interactive.
5. Add behavior regression checks for rendered Kbd, compact inactive panels, picker defaults/localization, group item naming and selection. Run targeted tests, then required build:cli, npm test, docs typecheck/build. Capture browser evidence and write exact audit and results in a review note. Leave changes local for Joey.
