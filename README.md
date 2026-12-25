# Nightly render check

Nothing new. 4 still open, 0 fixed.

220 pages at desktop and phone width, dark and light. Commit d732fd8, finished 2026-12-25T23:42:07.017Z. [Run](https://github.com/joeynguyen1412/werewolf-ui/actions/runs/51861568307)

Findings are candidates for a person to look at, not a verdict. What each one means: `docs/proposals/render-check.md` on `main`.

## Still open

- small-target: `button[data-slot=button] "Decrease"`, 31x15px, needs 24px on [/components](https://www.werewolf-ui.dev/components), [/vi/components](https://www.werewolf-ui.dev/vi/components), [/components/number-input](https://www.werewolf-ui.dev/components/number-input), [/vi/components/number-input](https://www.werewolf-ui.dev/vi/components/number-input), since 2026-12-24, [picture](pictures/small-target-c7ac67e4.png)
- small-target: `button[data-slot=button] "Giảm"`, 31x15px, needs 24px on [/vi/components/number-input](https://www.werewolf-ui.dev/vi/components/number-input), since 2026-12-24, [picture](pictures/small-target-80049f39.png)
- small-target: `button[data-slot=button] "Increase"`, 31x15px, needs 24px on [/components](https://www.werewolf-ui.dev/components), [/vi/components](https://www.werewolf-ui.dev/vi/components), [/components/number-input](https://www.werewolf-ui.dev/components/number-input), [/vi/components/number-input](https://www.werewolf-ui.dev/vi/components/number-input), since 2026-12-24, [picture](pictures/small-target-7387575a.png)
- small-target: `button[data-slot=button] "Tăng"`, 31x15px, needs 24px on [/vi/components/number-input](https://www.werewolf-ui.dev/vi/components/number-input), since 2026-12-24, [picture](pictures/small-target-aa2c91c9.png)

## Known, left out

- small-target: `button[data-slot=emoji-picker-item]` on /components, /vi/components: The cards on this page show the component scaled down to fit. Its own page shows it at its real size and is checked there.
- small-target: `button "Today, Wednesday, December 23rd, 2026"` on /components, /vi/components: The cards on this page show the component scaled down to fit. Its own page shows it at its real size and is checked there.
- small-target: `button "Tuesday, December 1st, 2026"` on /components, /vi/components: The cards on this page show the component scaled down to fit. Its own page shows it at its real size and is checked there.
- small-target: `button[data-slot=carousel-indicator]` on /components, /vi/components, /components/carousel, /vi/components/carousel: The dot is a fixed 16px button on mouse and on touch, so the pill does not grow (components/carousel.spec.json).
- small-target: `button[data-slot=rating-option]` on /components/rating, /vi/components/rating: A half star is half of a full-size target: two options share one star's cell (registry/werewolf/ui/rating.tsx).
- small-target: `button "Tuesday, December 1st, 2026"` on /components/calendar, /vi/components/calendar: A grid of equal cells: the md control, 36px on touch, is above the 24px that WCAG 2.2 AA asks for, and a larger hit area would cover the next cell.
- small-target: `button "Today, Wednesday, December 23rd, 2026"` on /components/calendar, /vi/components/calendar: A grid of equal cells: the md control, 36px on touch, is above the 24px that WCAG 2.2 AA asks for, and a larger hit area would cover the next cell.
- small-target: `button[data-slot=emoji-picker-item]` on /components/emoji-picker, /vi/components/emoji-picker: A grid of equal cells: the md control, 36px on touch, is above the 24px that WCAG 2.2 AA asks for, and a larger hit area would cover the next cell. components/emoji-picker.spec.json asks for md buttons.
- heading-in-picture: `h3[data-slot=alert-title]` on /, /vi: The Alert in the component wall is a real Alert, and the whole wall is hidden from screen readers and inert, so its title is not read out or reachable.

## Known entries that match nothing: remove or correct them

- small-target: `button[data-slot=sidebar-item]` on /components, /vi/components: The cards on this page show the component scaled down to fit. Its own page shows it at its real size and is checked there.
