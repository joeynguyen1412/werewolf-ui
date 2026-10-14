# Pending review queue (2026-10-14)

**Result (Joey, 2026-10-14):** every item is approved or closed except C9, which waits for the Designer's sign-off. Recorded in [DECISIONS.md](../DECISIONS.md) under "2026-10-14: pending review backlog closed".

Everything below is already on `main` (checked at `17bb6b5`) and covered by tests, but still labelled "pending review" in [DECISIONS.md](../DECISIONS.md) or the [AGENTS.md](../../AGENTS.md) status table. Approving an item changes its label to approved and records it in DECISIONS. It does not change code. Approving a component means its API is accepted for the alpha; specs keep their `draft` status. An item that is not approved gets its own follow-up.

"Open" lists the sub-question the original entry left for review. Approving the item accepts that sub-question as it is on `main` unless you say otherwise.

## A. Housekeeping (no design judgment)

| # | Item | Where | Recommendation |
| --- | --- | --- | --- |
| A1 | CLI/MCP delivery A1 to E3, the publish workflow and its fix: about 20 DECISIONS headings still say "pending review" | DECISIONS 2026-10-11 to 2026-10-13; merged #117 to #141; `werewolf-ui@0.1.0-alpha.0` published | Close: all merged and published |
| A2 | AGENTS.md and DESIGN.md | Status row "Pending review"; PR #7 merged 2026-10-04 | Close |
| A3 | AGENTS.md intro says Alert, Kbd, Toggle, ToggleGroup, Link, EmptyState and Command are "implemented in this PR" | AGENTS.md first paragraph | Fix wording to "on main" (they are) |

## B. Components on main

Approving a group accepts these components for the alpha. Their specs stay `draft`, so API changes are still allowed.

| # | Components | Recorded in | Open | Recommendation |
| --- | --- | --- | --- | --- |
| B1 | Separator, Skeleton, Spinner, Progress, Popover, DropdownMenu, Sheet, Slider, Accordion, Toast | DECISIONS 2026-10-06 | none recorded | Approve |
| B2 | Breadcrumb, Pagination, Table (+ slots, selection), Tokenizer, Combobox, Metadata | DECISIONS 2026-10-06 | Pagination `disabled` stays P3 | Approve |
| B3 | Calendar, DatePicker, Sidebar | DECISIONS 2026-10-08 | none beyond the Chief of Staff calls already recorded | Approve |
| B4 | Alert, Kbd, Toggle, ToggleGroup, Link, EmptyState, Command | DECISIONS 2026-10-08 | none recorded | Approve |
| B5 | ColorPicker, Image | DECISIONS 2026-10-08, 2026-10-09 | none recorded | Approve |

## C. Token values and system rules

| # | Item | Recorded in | Open | Recommendation |
| --- | --- | --- | --- | --- |
| C1 | `color-danger` darkened so text and icons on it are white (4.53:1); new `info` status tokens (8 per mode) | 2026-10-09 | `destructive-glossy` loses its top highlight (any lightening breaks 4.5:1 with white text) | Approve; losing the highlight is the cost of the contrast floor |
| C2 | Opacity by role: `opacity-pending` 0.6, `opacity-disabled` 0.4, `opacity-subtle` 0.3; never on text | 2026-10-09 | values of disabled and subtle (only ColorPicker uses disabled so far; subtle has no use yet) | Approve |
| C3 | The material (glass) levels: `material-thin/thick/refract`, solved alphas, fallbacks; replaces `color-background-glass` | 2026-10-09 (spec and implementation) | before any component uses a displacement (refraction) filter, test on an older iPhone and a low-end Android phone | Approve; the device check stays a gate |
| C4 | Dark elevation: darker, wider dark shadows plus a 10% white inset top edge; light unchanged | 2026-10-09 | none recorded | Approve |
| C5 | Motion retune: fast 160ms, medium 250ms, slow 400ms, `scale-pressed` 0.96; rule "no visible state change without motion"; overlays animate on open | 2026-10-12 | close is instant (portal primitives unmount on close) | Approve; animated close can be a later task |
| C6 | No flash while loading: `duration-loop` 2000ms, skeleton after 150ms for at least 300ms, `pending` on TabsContent and Table, Image with blurred placeholder | 2026-10-09 | Spinner still uses Tailwind's `animate-spin` rather than a token | Approve |
| C7 | Unified size scale: `size-element-sm/md/lg/xl` 28/32/36/44 (mouse), 28/36/44/48 (touch); density removed | 2026-10-10 (Joey decided) | none | Approve (formalize) |
| C8 | Element size classes `h-/w-/size-element-*` | 2026-10-08 | superseded by C7 (12 classes, no `xs`) | Close as superseded |
| C9 | Non-color values: type scale, spacing, focus ring, blur, shadows and motion easings (two AGENTS status rows) | AGENTS status "pending designer sign-off" and "pending review" | needs the Designer's sign-off, not only Joey's | Keep open unless you sign off for the Designer |
| C10 | Solid hover/pressed overlays, disabled colors (101 color tokens per mode) | AGENTS status | none recorded | Approve |
| C11 | Gloss layers for glossy Button variants, `gloss-on-<solid>` | AGENTS status, 2026-10-07 | only Button may use gloss | Approve |
| C12 | Tailwind v4 output (`tailwind.css`, `@theme` utilities, cleared default scales) | AGENTS status | none recorded | Approve |

## D. Component-level decisions

| # | Item | Recorded in | Open | Recommendation |
| --- | --- | --- | --- | --- |
| D1 | Switch takes `size` sm/md/lg from the element scale | 2026-10-09 | sm labels are 12px, a step under Button sm's 13px | Approve |
| D2 | Disabled ColorPicker dims its swatch and panel with `opacity-disabled` | 2026-10-09 | none | Approve |
| D3 | Tabler Icons replace Phosphor; consumers may use any icon set | 2026-10-12 | Spinner's `IconLoader2` must read as loading at 16px; `docs/component-backlog.md` still says Phosphor (separate task) | Approve |
| D4 | Spec schema gains `compoundVariants`, `stateAttributes` and checked states | AGENTS status | none recorded | Approve |

## E. Docs site

| # | Item | Recorded in | Open | Recommendation |
| --- | --- | --- | --- | --- |
| E1 | Centered page frame, glossy CTAs, separate collapsible component navigation, compact theme and accent controls | 2026-10-08 (two entries) | none | Approve |
| E2 | Docs site fits a 375px phone; props panel controls take `md` | 2026-10-11 | none | Approve |
| E3 | `/llms.txt`, a `.md` per page, Copy page button | AGENTS status, 2026-10-08 PR 5 | none | Approve |
