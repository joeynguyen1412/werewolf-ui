# Component backlog

Build order for registry components that are not on `main` yet. Specs use the same shape as `components/button.spec.json`: props, slots, states, anatomy, token bindings, a11y, examples.

**Already on main (do not rebuild):** Button, Input, Select, Tabs, Card (+ CardAction), Dialog, AlertDialog, Badge, Token.

**Shared rules for every new control**

- Sizes `sm` | `md` | `lg` map to `size-element-*` when the control has a height.
- Disabled uses `background-disabled` + `text-disabled` / `icon-disabled` for every variant.
- Hit area: if visual size is under 44px on touch, extend with transparent `::before` to `size-target-min` (except replaced elements like `<input>` / `<textarea>`).
- Icons: Phosphor, `regular` default, `fill` only when selected/on; 16px in sm/md, 20px in lg.
- No hardcoded colors or spacing. No copied copy from other libraries.
- Compound parts use `data-slot` kebab-case and named exports.
- Prefer an MIT focus-trap / portal / roving-tabindex primitive when the control needs that behavior.

Suggested build order is the section order below.

---

## 1. Avatar

**Why first:** locked in DECISIONS (soft/solid); Token leading avatar lands with this PR; presale "Coming" lists it next.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `soft` \| `solid` | `soft` | soft: `background-<hue>` + `text-<hue>`; solid: `<hue>` + `text-on-<hue>` |
| `color` | `gray` \| `red` \| `orange` \| `yellow` \| `green` \| `teal` \| `blue` \| `purple` \| `pink` | `gray` | Hue pair only; never accent as a fill here |
| `size` | `sm` \| `md` \| `lg` | `md` | Circle; map to fixed sizes (e.g. 24 / 32 / 40) from spacing or a dedicated size if added |
| `src` | string? | — | Image URL; falls back to initials/icon when missing or error |
| `alt` | string | — | Required when `src` is set |
| `delayMs` | number? | — | Optional image load delay before showing fallback |

**Slots / parts:** `root`, `image`, `fallback` (initials or icon).

**Exports:** `Avatar`, `AvatarImage`, `AvatarFallback`.

**Notes:** `radius-full`. Initials use one or two characters, `font-medium`. No `icon-on-<hue>` on solid (text only). Soft is default for lists; solid for Token leading and busy backgrounds.

---

## 2. Label

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `htmlFor` | string? | — | Associates with control id |
| `required` | boolean | `false` | Shows required marker; marker must not rely on color alone |

**Slots:** `root` (text), optional `hint` sibling is owned by Field, not Label.

**Notes:** `text-sm text-text-primary`. Not a substitute for Input's visible label rule.

---

## 3. Field (form field shell)

Groups label + control + description + error. Prefer this over ad-hoc stacks in examples.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `name` | string? | — | Optional; wiring for forms |
| `orientation` | `vertical` \| `horizontal` | `vertical` | Horizontal: label beside control |

**Exports:** `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldControl` (slot/wrapper).

**A11y:** Description and error wired with `aria-describedby`; error sets `aria-invalid` on the control.

**Notes:** Gap `gap-xs` label→control, error uses `text-text-danger`. Matches Input preview pattern.

---

## 4. Textarea

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `size` | `sm` \| `md` \| `lg` | `md` | Padding/type scale aligned with Input; min-height per size |
| `disabled` | boolean | `false` | |
| `readOnly` | boolean | `false` | Same look as default; no hover restyle |
| `rows` | number? | — | Native rows |
| `resize` | `none` \| `vertical` \| `both` | `vertical` | Token-friendly; avoid arbitrary resize classes if a utility exists |

**States:** default, focus-visible, disabled, invalid (`aria-invalid` → `border-border-danger`).

**Notes:** Same fill/border as Input (`background-sunken` or whatever Input uses, `border-control`). `text-input` so iOS does not zoom. No `::before` hit area. Always pair with Label/Field in docs.

---

## 5. Checkbox

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `checked` | boolean \| `indeterminate` | — | Controlled |
| `defaultChecked` | boolean | `false` | |
| `disabled` | boolean | `false` | |
| `required` | boolean | `false` | |
| `name` / `value` | string? | — | Form |

**Exports:** `Checkbox` (button role or a checkbox primitive). Optional `CheckboxGroup` later.

**States:** default, hover, pressed, focus-visible, checked, indeterminate, disabled, invalid.

**Notes:** Box uses `radius-inner`. Checked fill `accent` with check icon `text-on-accent` (or equivalent). Hit area → `size-target-min`. Label is external (Field) or `children` next to the box.

---

## 6. RadioGroup

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` / `defaultValue` | string | — | |
| `onValueChange` | fn | — | |
| `disabled` | boolean | `false` | |
| `orientation` | `vertical` \| `horizontal` | `vertical` | |
| `name` | string? | — | |

**Exports:** `RadioGroup`, `RadioGroupItem`.

**Item props:** `value`, `disabled`, `id`.

**Notes:** Same size language as Checkbox. One tab stop in the group; arrows move selection (APG).

---

## 7. Switch

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `checked` / `defaultChecked` | boolean | `false` | |
| `onCheckedChange` | fn | — | |
| `disabled` | boolean | `false` | |
| `size` | `sm` \| `md` | `md` | Track height; keep touch hit area |

**Notes:** Track `radius-full`. Off: sunken/border; on: `accent`. Thumb raised/white with shadow-low if needed. Do not use for mutually exclusive choices (use Radio). Label external.

---

## 8. Separator

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `orientation` | `horizontal` \| `vertical` | `horizontal` | |
| `decorative` | boolean | `true` | If false, expose `role="separator"` |

**Notes:** `bg-border` or `border-border` 1px. Used in menus, card sections, toolbars.

---

## 9. Skeleton

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `shape` | `text` \| `circular` \| `rectangular` | `text` | circular → avatar pulse; text → line |
| `width` / `height` | string? | — | Prefer className + tokens over arbitrary where possible |

**Notes:** Pulse or shimmer with muted fill (`background-sunken` / disabled). `aria-hidden` when decorative; page should use `aria-busy` on the live region.

---

## 10. Tooltip

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `delayDuration` | number | `200` | Match `duration-medium` spirit |
| `side` | `top` \| `right` \| `bottom` \| `left` | `top` | |
| `sideOffset` | number | `4` | spacing-xs |
| `disabled` | boolean | `false` | |

**Exports:** `TooltipProvider`, `Tooltip`, `TooltipTrigger`, `TooltipContent`.

**Notes:** Surface `background-raised` + `shadow-med` + `ring-1 ring-border` (not `border` with shadow). `text-sm`. Esc and blur dismiss. No rich interactive content (use Popover).

---

## 11. Popover

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `open` / `defaultOpen` | boolean | — | |
| `onOpenChange` | fn | — | |
| `modal` | boolean | `false` | |

**Exports:** `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverAnchor`.

**Content props:** `side`, `align`, `sideOffset`.

**Notes:** Same raised surface recipe as Tooltip/Select content. Focus return on close. For menus of actions, prefer DropdownMenu.

---

## 12. DropdownMenu

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `open` / `onOpenChange` | — | — | |
| `dir` | `ltr` \| `rtl` | — | Optional |

**Exports:** `DropdownMenu`, `Trigger`, `Content`, `Item`, `CheckboxItem`, `RadioItem`, `Label`, `Separator`, `Shortcut`, `Sub`, `SubTrigger`, `SubContent`, `Group`, `Portal`.

**Item props:** `disabled`, `destructive` (boolean → danger text), `inset`.

**Notes:** `shadow-med`, `radius-container`, `background-raised`, `ring-1 ring-border`. Item height ~ `size-element-sm`/`md`, `radius-inner`. Keyboard per APG menu. Shortcut text: mono, `text-text-tertiary`.

---

## 13. Sheet (drawer)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `side` | `top` \| `right` \| `bottom` \| `left` | `right` | |
| `open` / `onOpenChange` | — | — | |
| `showCloseButton` | boolean | `true` | Unlike AlertDialog |

**Exports:** Same compound shape as Dialog: `Sheet`, `Trigger`, `Portal`, `Overlay`, `Content`, `Header`, `Footer`, `Title`, `Description`, `Close`.

**Notes:** Scrim `overlay-scrim`. Content `radius-page` on the inner corners, `shadow-high`, `background-surface` or raised. Motion `duration-slow` + `ease-enter`/`exit`. Esc and scrim dismiss (unlike AlertDialog).

---

## 14. Toast

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `default` \| `success` \| `danger` \| `warning` | `default` | Soft status fills or icon + neutral surface |
| `duration` | number | `4000` | |
| `action` | `{ label, onClick }`? | — | Optional button |

**Exports:** `ToastProvider` / viewport, `toast()` helper or `Toaster`, `Toast`, `ToastTitle`, `ToastDescription`, `ToastClose`, `ToastAction`.

**Notes:** Inverse or raised surface per DESIGN (toasts listed under inverse). Do not block focus like a dialog. Stack from a corner; max visible count documented in spec.

---

## 15. Progress

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` | number \| `null` | — | `null` → indeterminate |
| `max` | number | `100` | |
| `size` | `sm` \| `md` | `md` | Track thickness |
| `label` | `none` \| `percent` \| `value` | `none` | Visible text optional; always expose valuetext to AT |

**Notes:** Track sunken; fill accent. Indeterminate: motion under `prefers-reduced-motion` safe.

---

## 16. Spinner (loading icon)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `size` | `sm` \| `md` \| `lg` | `md` | 16 / 20 / 24 |
| `label` | string | `"Loading"` | Visually hidden by default |

**Notes:** Phosphor `CircleNotch` or SVG arc; `text-icon-secondary` / accent. Prefer Progress for determinate.

---

## 17. Slider

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` / `defaultValue` | number[] | — | Multi-thumb ready; v1 single thumb OK |
| `min` / `max` / `step` | number | 0 / 100 / 1 | |
| `disabled` | boolean | `false` | |
| `orientation` | `horizontal` \| `vertical` | `horizontal` | |

**Exports:** `Slider`, `SliderTrack`, `SliderRange`, `SliderThumb` (or single compound).

**Notes:** Track sunken; range accent; thumb raised + focus ring. Hit area on thumb ≥ `size-target-min`.

---

## 18. Accordion

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `type` | `single` \| `multiple` | `single` | |
| `collapsible` | boolean | `true` | For single |
| `value` / `defaultValue` | string \| string[] | — | |

**Exports:** `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`.

**Notes:** Trigger row height `size-element-md`; chevron rotates. Content motion `duration-medium`. Borders `border-border` between items.

---

## 19. Breadcrumb

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| — | — | — | Mostly compound; no variant prop in v1 |

**Exports:** `Breadcrumb`, `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis`.

**Notes:** Current page is text (`text-primary`), ancestors are links (`text-secondary` / accent underline). Separator: Phosphor caret or `/` in mono. `aria-label="Breadcrumb"`.

---

## 20. Pagination

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `page` | number | — | Controlled |
| `pageCount` | number | — | |
| `onPageChange` | fn | — | |
| `siblingCount` | number | `1` | |

**Exports:** `Pagination`, `PaginationContent`, `PaginationItem`, `PaginationLink`, `PaginationPrevious`, `PaginationNext`, `PaginationEllipsis`.

**Notes:** Links or buttons styled like `Button` secondary/sm. Disabled prev/next at ends. `aria-current="page"`.

---

## 21. Table

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| — | — | — | Presentational wrappers first; data features later |

**Exports:** `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`.

**Notes:** `radius-none` full-bleed OK. Header `text-secondary` / `font-medium`. Row hover `overlay-hover`. Numeric cells: mono tabular. Checkbox column uses Checkbox. Sorting headers: button + Phosphor caret; v1 can document without built-in sort state.

---

## 22. Combobox (searchable select)

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` / `defaultValue` | string | — | |
| `onValueChange` | fn | — | |
| `open` / `onOpenChange` | — | — | |
| `disabled` | boolean | `false` | |
| `size` | `sm` \| `md` \| `lg` | `md` | Trigger = Input sizing |
| `placeholder` | string? | — | |
| `emptyText` | string | — | When filter has no hits; Writer supplies final copy |

**Exports:** `Combobox`, `ComboboxTrigger` / Input, `ComboboxContent`, `ComboboxItem`, `ComboboxEmpty` (pick one naming shape and keep it consistent).

**Notes:** Builds on Select patterns + filter input. Prefer after Select/Popover are stable.

---

## 23. Tokenizer (multi-value chips)

**Name reserved** (DECISIONS): multi-select input that renders `Token` chips. Do not ship under the name `Token`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` / `defaultValue` | string[] | `[]` | |
| `onValueChange` | fn | — | |
| `placeholder` | string? | — | |
| `disabled` | boolean | `false` | |
| `size` | `sm` \| `md` \| `lg` | `md` | |
| `max` | number? | — | Optional cap |

**Exports:** `Tokenizer`, `TokenizerInput`, `TokenizerList` (or single root). Uses `Token` for each value; backspace removes last; paste splits.

**Notes:** Field chrome matches Input. Suggestions list can reuse Combobox list.

---

## 24. Calendar / DatePicker (later)

Ship only when needed for product UI. Prefer a thin Calendar grid + Popover DatePicker.

| Prop (DatePicker) | Type | Notes |
| --- | --- | --- |
| `value` / `onChange` | Date \| range | v1 single date |
| `disabled` | boolean \| fn | |
| `locale` | string | |

**Notes:** Separate PR; heavy a11y. Not required for MVP registry.

---

## 25. Sidebar / Navigation (later)

App shell nav. Large surface; design after Avatar, Sheet, and Tooltip exist.

**Likely exports:** `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarItem`, `SidebarSection`.

**Props to expect:** `collapsed` boolean, `collapsible` mode; item `active` uses icon `fill` (DESIGN 9.1).

---

## Done checklist per component

1. `components/<name>.spec.json` + registry file under `registry/werewolf/ui/`.
2. Entry in `registry.json` with MIT deps only.
3. Docs preview + usage in `apps/docs/lib/usage.ts` + examples without library-stock copy.
4. Tests: markup, token bindings both ways, a11y/keyboard where APG applies.
5. Update `docs/landing/presale.md` Coming list only after merge (Writer).

## Out of scope for this backlog

- Chart primitives (tokens + `chartPalette` only for now).
- Native SwiftUI/Compose components (v2).
- Pro-only packs (undecided).
