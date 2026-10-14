# Component documentation preview review

Joey's 2026-10-14 request, implemented locally on `fix/docs-component-previews`, based on `origin/main` at `c85cf24`. No PR, merge or publication is created.

## Changes

- Inactive Code panels remain mounted and invisible, but sit outside layout. The active tab sizes each demo. This fixes the shared cause of tall variant and example containers for DropdownMenu, Combobox, Select, Popover, Tooltip, ColorPicker, DatePicker and other components. Arbitrary 240px and 120px content minimum heights are removed. Changing to Code can change the cell height; returning to Preview restores its compact height and component state.
- Popup components keep their existing portals, focus and dismissal handlers. At 375 by 480, Combobox additionally bounds its surface and scrollable list by the visible viewport space above or below its field. Before this fix the menu starts at -44px; afterwards its top is 8px and every item is reachable by scrolling or arrow keys.
- DropdownMenuShortcut keeps its span attributes and class customization, rendering a small Kbd inside its alignment wrapper. The Kbd dependency is included in registry installation. The compact Kbd from #147 is already on the baseline main, including Geist, 12px text and a 16px small height. No other chat's checkout or Kbd source is modified.
- Toggle adds icon-with-text and disabled icon examples. ToggleGroup adds named icon-only single selection, multiple formatting with icons and text, and disabled icon selection. The playground puts iconOnly on items, keeps icon names, and uses 16px icons through lg and 20px in xl.

## Playground audit

All public props remain documented and available. Hiding controls changes the documentation playground only.

| Component | Visible controls |
| --- | --- |
| ColorPicker | defaultValue, variant, triggerLabel, size, swatches, disabled, invalid |
| DatePicker | mode, disabled, numberOfMonths, placeholder |

ColorPicker hidden or automatic props:

- `value`: omitted; the picker owns its value so dragging, keys and hex entry work. `defaultValue` remains editable. Controlled state and callbacks remain in the public API.
- `open`, `defaultOpen`: omitted; users open and dismiss the picker normally, with its default closed state. No permanently disabled state controls.
- `name`: omitted from this standalone example, as before. Form integration remains supported.
- `align`: omitted, using the start default on desktop; the component automatically uses a bottom Sheet below md.
- `showHexField`: omitted, keeping the true default. This demo has no alternative text entry, so removing the hex field is not a useful choice.
- `areaLabel`, `hueLabel`, `saturationLabel`, `brightnessLabel`, `hexLabel`, `hexPlaceholder`, `hexError`: supplied from the page language, including a usable validation error. Accessibility and translation strings are not design variations.
- `title`: omitted. The accessible label names the panel and the mobile Sheet without a redundant heading.
- `children`, `onValueChange`, `onValueCommit`, `onOpenChange` already have no primitive controls. These APIs remain unchanged.

DatePicker hidden or automatic props:

- `value`, `defaultValue`: omitted; users choose and clear dates interactively. An explicit value would require a paired controlled-state callback; a date object is not a free-text playground value.
- `minDate`, `maxDate`: omitted; this general preview adds no arbitrary booking restriction. Both Date APIs remain documented.
- `locale`: selected by page language, using the component's English default or the Vietnamese locale.
- `weekStartsOn`: omitted so the component follows the locale, Sunday in English and Monday in Vietnamese.
- `rangeStartLabel`, `rangeEndLabel`: supplied in range mode from the page language.
- `modal`: omitted, retaining the non-modal default as before.
- `placeholder` stays editable; a blank control supplies a translated single-date or range prompt automatically.
- `numberOfMonths` stays editable, with the existing one-month default. The Booking dates example still shows a two-month range.
- `onValueChange` already has no primitive control. The controlled single-date/range API remains unchanged.

The rendered playground and printed code are generated from the same tree, including Vietnamese locale imports and accessibility copy. Specs and example content remain English, following the current docs-site convention; page chrome and new picker copy work in both supported locales.

## Browser evidence

- Desktop DropdownMenu side variants: 158.5px closed and open; menu lives outside main. Small Kbd measures 16px with Geist. ArrowDown moves to Duplicate; Escape returns focus to Options.
- Desktop Combobox size variants: 305px closed and open at the tested width (two rows of fields). Filtering `pe` offers Grape, Peach and Pear. ArrowDown/Enter chooses Peach; Escape retains field focus.
- At 375 by 812, DropdownMenu is 246px closed and open, with its menu inside the viewport. Combobox menus render beyond the compact preview without page overflow.
- At 375 by 480, Combobox content is 214.1px tall and starts 8px from the top. Its list is 204px tall with 256px of content; seven ArrowDown presses scroll 52px to Pear, which Enter selects.
- Toggle responds to Space and Enter. ToggleGroup ArrowRight moves focus without selecting; Space selects alignment; multiple formatting keeps Bold and Italic selected and Underline disabled. Selection survives switching Code and Preview; inactive controls are absent from accessible role queries.
- ColorPicker: seven normal controls; Vietnamese slider and hex names; invalid hex shows the translated alert, valid hex commits, and Escape returns to the trigger. At 375px, the bottom Sheet fits the viewport and keeps the hex field.
- DatePicker: four normal controls; Vietnamese month/day formatting and Monday week start. Single selection closes immediately. A two-month mobile range remains open after the first date and closes after the second, displaying the selected range.
- Select, Popover and Tooltip also use their portals correctly. Popover's preview height stays 379px closed/open at 375px; Done closes it. Keyboard focus opens Tooltip, and Escape dismisses it.

Screenshots are saved in `/Users/nguyen/.codex/visualizations/2026/10/14/01a13942-4a98-78f3-adae-59bd0788aaca/`: dropdown-desktop.jpg, dropdown-mobile.jpg, combobox-desktop.jpg, combobox-mobile.jpg, combobox-short-viewport.jpg, toggle-examples.jpg, toggle-group-examples.jpg, toggle-group-mobile.jpg, color-picker-controls.jpg, color-picker-mobile.jpg, date-picker-controls.jpg and date-picker-mobile.jpg.

## Validation

- `npm run build:cli`: passed after the final component changes.
- `npm test`: 3,630 passed, 45 skipped, 0 failed. Docs 2,951; CLI 293; core 168; MCP 81; tokens 95; vibe-test 42.
- Targeted scrolling, registry classes and source-reference checks: 288 passed.
- `npm run typecheck -w @werewolf-ui/docs` and `npm run build -w @werewolf-ui/docs`: passed.
- TypeScript legibility: 12 changed files, 0 findings. `git diff --check`: passed. No em dash in added content.
- The initial Kbd, inactive-panel sizing and hidden-control regressions fail against the baseline (3 failures, 10 passing tests), then pass after implementation. The low-viewport browser comparison records the cropped menu before and the fitted, scrollable menu after.
- Local layered review checks the shared tab layout, registry dependency closure, public API preservation, language-specific copied code and viewport listener cleanup. No unresolved implementation finding remains.

Remaining review: Joey's visual sign-off. Kbd has no pending implementation dependency; no new external package is added.

## Follow-up: no nested scrolling in mobile previews

Joey reports scrollbars inside components while viewing their documentation previews on mobile. A 375px browser audit finds nested scrolling in Tabs and ToggleGroup xl variants, rotating Spinner variants, the vertical Slider hit area and Table demos. The shared variant wrapper creates scroll containers around decorative overflow and controls wider than the content region.

- The variant wrapper uses visible overflow instead of becoming a scroll container. Focus rings and transparent hit areas remain usable.
- Demo padding uses spacing-md below md, spacing-xl from md. This changes layout space only, not control sizes.
- A shared pure adapter makes both the rendered examples and copied JSX responsive. ToggleGroup wraps its items; Tabs wraps rows while retaining the trigger heights inside each list variant's padding and border. Image and Skeleton examples cap their widths to the available space.
- Table examples use dense token padding and wrap headings and cell content. Member avatars, names and emails can stack. Every row, column and value remains present; selection, sorting and action buttons remain available.
- Preview, Variants, Examples and the English/Vietnamese Markdown and Copy page output use the same adapter. Public components and APIs are unchanged by this follow-up. No scrollbar-hiding rule or content clipping is introduced.
- Browser matrix: all 45 component pages, 262 active preview panels per run, at 320px and 375px in English and Vietnamese. Each run has zero nested overflowing scroll containers and zero page-width overflow. Each page is checked after its preview renders.
- On a 320px phone viewport, xl underline Tabs wrap to two rows, with 39px trigger interiors and an 87px list. ArrowRight still moves focus and selects the next tab. The controls retain the original interior height calculated from the 44px list size, padding and border. Members keeps all table data and controls with no nested scrollbar.
- Tests: `npm test` passes 3,634 tests, with 45 skipped and zero failed (docs 2,955; other workspaces 679). Docs typecheck/build and CLI catalog build pass. Targeted responsive-example and component-doc tests pass 543 tests, 45 skipped. Adapter checks preserve state, names, copied-code round trips and complete table markup other than classes.
- Evidence: `mobile-scroll-before.json`, `mobile-scroll-en-320.json`, `mobile-scroll-375.json`, `mobile-scroll-vi-320.json`, `mobile-scroll-vi-375.json`, `tabs-mobile-no-inner-scroll.jpg` and `table-mobile-no-inner-scroll.jpg` in the screenshot directory above.

## Follow-up: Command shortcut rendering

The Command preview nests its supplied CommandShortcut inside another CommandShortcut created by the item renderer. The fix puts end alignment on a neutral wrapper, automatically styles text hints once, and preserves supplied keycaps or groups as provided. Kbd itself stays unchanged.

Tests confirm one keycap for text or a supplied shortcut, two unnested keycaps for a group, preserved accessible names and refs, and no shortcut text in search matches. Before the fix two composed-hint regressions fail; after it the targeted suite passes 39 tests. Full workspace validation passes 3,637 tests, 45 skipped, zero failures (docs 2,958 and other workspaces 679). CLI catalog build, docs typecheck and production build pass.

Browser evidence: Command renders one 16px Geist keycap with the Command N name, search filters New project and Enter activates it. The 375px page does not overflow. Screenshots in the evidence directory: command-kbd-before.jpg, command-kbd-fixed-desktop.jpg, command-kbd-fixed-mobile.jpg and command-kbd-fixed-detail.jpg.

## Pre-PR review corrections

- Wrapped tab rows initially retain only `spacing-xs` between them. On touch, md underline triggers have a 31px interior and 44px minimum targets, so the 35px distance between row centers overlaps their transparent hit areas. The adapter now uses token-based row gaps for every tab size/variant and ToggleGroup size, retaining the original control heights. Geometry regression coverage evaluates the emitted CSS arithmetic for both mouse and touch token sets.
- The Vietnamese DatePicker playground initially imports a date locale without calendar accessibility translations. It now uses the extended locale from the existing calendar dependency in both the preview scope and copied JSX. A rendered regression checks translated navigation and today's selected-day accessible name.
- The targeted responsive-example, picker-playground and DatePicker suites pass 30 tests. Browser checks at 320px retain zero page-width overflow for Tabs and show Vietnamese previous/next month labels in the DatePicker. Evidence: `date-picker-vi-accessibility.jpg` in the directory above.
- Coarse-pointer hit testing on a native device and the software-keyboard viewport are not exercised by the desktop browser matrix. Touch row spacing is checked through source calculations and regression tests, not claimed as device-level validation.
- Final validation: `npm test` passes 3,639 tests, 45 skipped, zero failures (docs 2,960 and other workspaces 679). CLI catalog build, docs typecheck and production build pass. Deslop and TypeScript legibility pass, with 18 changed code files and zero legibility findings. The repository has no configured lint/formatter; its full test suite enforces source and generated-class rules.
