# Component backlog

Build order for registry components that are not on `main` yet, the props each one should have, and the gaps in the components that are. Specs use the same shape as `components/button.spec.json`: props, slots, states, anatomy, token bindings, a11y, examples.

Status: proposed, pending Chief of Staff review. Everything below is planned unless a row says otherwise.

**On main (do not rebuild):** Button, Input, Select, Tabs, Card (+ CardAction), Dialog, AlertDialog, Badge, Token, Avatar, Label, Field, Tooltip, Textarea, Checkbox, RadioGroup, Switch. Separator, Skeleton, Spinner, Progress, Popover, DropdownMenu, Sheet, Slider, Accordion, Toast, Breadcrumb, Pagination, Table, Combobox, Tokenizer and Metadata are built and pending review. Their missing props are in [Gaps in shipped components](#gaps-in-shipped-components).

## Priority

Every prop row has a priority, so a long prop list still ships in small PRs.

| Priority | Meaning |
| --- | --- |
| **P1** | Ships with the component (new components) or in the next PR (shipped components). Agents reach for it on the first prompt. |
| **P2** | Next pass, once the P1 API has had review. Common, but there is a workaround (composition, `className`, a native element). |
| **P3** | When a product screen needs it. Niche, or it needs a decision first. |
| **Done** | Built, pending review (see DECISIONS 2026-10-06). |

## Shared rules for every new control

- Sizes `sm` | `md` | `lg` | `xl` map to `size-element-*` when the control has a height (28, 32, 36, 44px on mouse; 28, 36, 44, 48px on touch), with `md` as the default. Each size takes the text, icon, gap and padding of its row in the DESIGN.md 9 bundle table.
- Disabled uses `background-disabled` + `text-disabled` / `icon-disabled` for every variant.
- Hit area: if the visual size is under 44px on touch (`sm` and `md`), extend it with a transparent `::before` to `size-target-min` (except replaced elements like `<input>` / `<textarea>`, which use `lg` or `xl` on touch-first screens).
- Icons: the docs and registry use Tabler Icons; consumers can use any icon set or icon font. Use outline by default and the `*Filled` variant only when selected or on. Import `Icon`-prefixed names from `@tabler/icons-react` and always pass `size`: 16px in inputs, selects and `sm`/`md`/`lg` controls, 20px in `xl` controls and navigation. Never change the `stroke` width (DESIGN.md 9.1).
- No hardcoded colors or spacing. No copy taken from other libraries.
- Compound parts use `data-slot` in kebab-case and named exports.
- Prefer the MIT `@radix-ui/react-*` primitives when behavior needs a focus trap, a portal or roving tabindex.
- Checkbox, RadioGroupItem and Switch take `label` and `description` (Joey, 2026-10-06) and lay them out with the shared `LabelRow` from `label.tsx`: the control, then the Label pointing at it, then the description outside the label, linked with `aria-describedby`. The type allows `description` only with `label`.
- Everything an icon-only control needs to be named is enforced by the type (`iconOnly` requires `aria-label`, `onRemove` requires `removeLabel`), not only by docs.

## Prop naming conventions

One name per idea across every component, so an agent that learned one component guesses the next one right. A new component uses these names or explains in its spec why not.

| Idea | Prop names | Used by (shipped or planned) |
| --- | --- | --- |
| Look | `variant` | Button, Badge, Tabs, Card, Avatar, Toast, Accordion, Sidebar |
| Hue of a soft or solid pair | `color` | Token, Avatar, Progress |
| Height | `size` (`sm` \| `md` \| `lg` \| `xl`) | every control with a height |
| Width of a floating panel | `size` (`sm` \| `md` \| `lg` \| `xl` \| `full`) | Dialog, Sheet |
| Decorative icon before or after the text | `leadingIcon`, `trailingIcon` | Input, Select, Combobox, Button (P2), Accordion, DropdownMenu item, MetadataItem (`leadingIcon` only) |
| Square control with only an icon | `iconOnly` (requires `aria-label`) | Button, TabsTrigger, Toggle |
| Fills its container | `fullWidth` | TabsList, Button (P3) |
| Async work in progress | `loading` | Button, Input, Combobox, AlertDialogAction |
| Invalid value | `invalid` (sets `aria-invalid`) | every form control (P2), Field passes it down |
| A built-in close or remove button | `show<Name>Button`, or `on<Action>` + `<action>Label` | `showCloseButton` on Dialog, Sheet, Popover; `onRemove` + `removeLabel` on Token |
| Open state | `open`, `defaultOpen`, `onOpenChange` | Dialog, AlertDialog, Select, Popover, DropdownMenu, Sheet, Combobox, Tooltip |
| Value | `value`, `defaultValue`, `onValueChange` | Select, Tabs, RadioGroup, Slider, Combobox, Tokenizer, Accordion |
| Checked | `checked`, `defaultChecked`, `onCheckedChange` | Checkbox, Switch, DropdownMenu CheckboxItem |
| Position of a floating panel | `side`, `align`, `sideOffset` | Tooltip, Popover, DropdownMenu, Select (P3) |
| Orientation | `orientation` (`horizontal` \| `vertical`) | Tabs (P2), RadioGroup, Separator, Slider, Field, Metadata |

Avoid two ways to do one thing. When a prop duplicates composition that already works (an icon as a Button child and `leadingIcon`), the spec names one as the way to write it and the other as an alias, so generated code stays consistent.

## Gaps in shipped components

| Component | Prop or export | Priority | Notes |
| --- | --- | --- | --- |
| **Input** | `leadingIcon`, `trailingIcon` | Done | Decorative. With an icon, a group wrapper draws the field box; the input's focus ring, disabled look and danger border show on it through `:has()`. A press on the icon focuses the input. |
| | `leadingText`, `trailingText` | Done | Fixed text such as `https://`, `USD`, `kg`: a sunken segment edge to edge in the group, split by a `border-border` line; the input is described by it. Not named `prefix`: that is an existing HTML attribute. |
| | `clearable` + `onClear` | Done | A clear button (`clearLabel`, default "Clear") while there is a value; it refocuses the input. Escape clears a `type="search"` field. |
| | `showPasswordToggle` | Done | `type="password"` only (ignored on other types). Toggle with `aria-pressed`, `showPasswordLabel` default "Show password". |
| | `loading` | Done | Spinner sm at the end and `aria-busy`; `loadingLabel` names it. |
| | `invalid` | Done | Sets `aria-invalid`. Also on Textarea, Checkbox, Combobox and Tokenizer. |
| | `InputGroup`, `InputGroupAddon`, `InputGroupButton` | Done | The group draws the box; an Input inside draws none. InputGroupButton is a 24px ghost button with a target-min hit area. |
| | `type`: `date`, `time`, `file` | P3 | Native pickers need their own styling review. |
| **Button** | `variant="ghost"` | Done | No fill or border until hover; neutral overlays. |
| | `iconOnly` | Done | Square; the type requires `aria-label`. |
| | `variant="soft"` | Done | `bg-accent-muted` + `text-text-on-muted`, neutral overlays. |
| | `loading` + `loadingText` | Done | Spinner replaces `leadingIcon`, or sits over the hidden label. `aria-busy`, presses ignored, not `disabled`. Not with `asChild`. |
| | `leadingIcon`, `trailingIcon` | Done | The spec names `leadingIcon` as the way to write a button icon. Works with `asChild`. |
| | `variant="link"` | Done | Underlined `text-accent`, no height or padding of its own. |
| | `fullWidth` | Done | `w-full`. |
| **Select** | `SelectGroup`, `SelectLabel`, `SelectSeparator` | Done | Groups are labelled by their heading; the separator is decorative. |
| | Spec: `required`, `open`, `defaultOpen`, `onOpenChange`, `dir` | Done | The primitive already supports them; now documented. |
| | Item `leadingIcon`, `description` | P2 | Today's guideline says an option is one line of text; changing it is a design decision. |
| | Trigger `leadingIcon`, `invalid` | Done | 16px icon before the value (20px in xl), aria-hidden. `invalid` sets aria-invalid for the danger border. |
| | Content `position` (`item-aligned` \| `popper`), `side`, `align` | Done | The primitive already passes them through; now documented with a popper example. |
| **Tabs** | `TabsList fullWidth` | Done | Tabs share the width equally. |
| | `orientation="vertical"` | Done | The list stacks at the start, the bar moves to the end edge, Up and Down arrows move between tabs. |
| | Overflow scroll for a long underline row | P2 | Behavior, no prop. |
| | Example: a tab with a count (Badge) | Done | Example with `Badge size="sm"` after the label. |
| | `activationMode` | Done | Documented with a manual example. |
| **Badge** | `pink` | Done | Badge now has every category hue Token and Avatar have. |
| | `dot` | Done | 6px decorative dot on the hue's solid, aria-hidden. |
| | `size` | Done | `sm` 20px (like Token), `md` 24px default. |
| **Token** | `onRemove` + `removeLabel` | Done | 16px remove button inside the 20px pill, `size-target-min` hit area. Tokenizer builds on it. |
| | Leading `avatar` | Done | A solid Avatar passed as a node, drawn at 16px with 12px initials and pulled into the padding, so the token stays 20px tall. Hidden from screen readers: the label names the person. |
| | `disabled` | Done | Hides the remove button, keeps the value, sets data-disabled. |
| | `selected` (filter chip) | Dropped | Decided (Joey, 2026-10-15): filter chips are a ToggleGroup variant `chip` (`aria-pressed`). Token stays a display element. |
| **Card** | `variant` (`outline` \| `elevated` \| `sunken`) | Done | Done 2026-10-24: `outline` and `sunken` only; `elevated` removed after the design audit (page cards take no shadow). Sunken keeps `border-border`. |
| | `size` (padding) | Done | Dense dashboards. Done 2026-10-24: `sm` uses spacing-lg on every part. |
| | `interactive` / `asChild` | P2 | The whole card is one link: hover overlay, focus ring, no other controls inside. |
| | `CardMedia` | Done | Full-bleed image at the top. Done 2026-10-24. |
| **Dialog** | `DialogContent size` (`sm` \| `md` \| `lg` \| `xl` \| `full`) | Done | `md` is the old 512px. |
| | Spec: `defaultOpen`, `onOpenChange`, `modal` | Done | |
| | `DialogBody` | Done | Scrolls on its own; header and footer stay put. Done 2026-10-24: the panel becomes a flex column when it has a body. |
| | `dismissible` | Done | Stop a scrim click from closing a dialog with unsaved input. Done 2026-10-24: on DialogContent; Escape still closes. |
| **AlertDialog** | Spec: `defaultOpen`, `onOpenChange` | Done | |
| | Action `loading` | P2 | Keeps the dialog open while the action runs. Needs Button `loading`. |
| | `AlertDialogMedia`, `size` | Done | A warning icon above the title; `sm` \| `md`. Done 2026-10-24: danger soft circle; `sm` is max-w-sm. |

## New components, in build order

### 1. Avatar

**Why first:** soft and solid are locked in DECISIONS; Token's leading avatar lands with this PR.

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `variant` | `soft` \| `solid` | `soft` | Done | soft: `background-<hue>` + `text-<hue>`; solid: `<hue>` + `text-on-<hue>` |
| `color` | `gray` \| `red` \| `orange` \| `yellow` \| `green` \| `teal` \| `blue` \| `purple` \| `pink` | `gray` | Done | Hue pair only; never accent as a fill here |
| `size` | `sm` \| `md` \| `lg` | `md` | Done | Circle, 24 / 32 / 40 from the numeric size scale (`size-6`, `size-8`, `size-10`). No size token yet, see [Open questions](#open-questions) |
| `src` | string? | | Done | Image URL; the children (initials, or an icon on soft) show until it loads and stay when it fails |
| `alt` | string | | Done | Always required by the type. Names the root (`role="img"`), so the photo and the initials share one name; `alt=""` hides an avatar whose name is written next to it |
| `delayMs` | number? | | Done | Wait before showing the fallback, so a fast image doesn't flash initials. Done 2026-10-24: passed to the fallback only when there is a `src`. |
| `name` | string? | | Done | Derives the initials (one or two letters) and, without `color`, a stable hue from the name. Done 2026-10-24: `initialsFromName` and `hueFromName` are exported. |
| `status` | `online` \| `away` \| `busy` \| `offline` | | Done | Dot on the edge: `success` / `warning` / `danger` / `gray` solid on a `background-surface` rim (away adds a `border-warning` edge). Also named in text (`aria-label` or visually hidden). Done 2026-10-24: the word is added to the root aria-label; `statusLabel` translates it; with `alt=""` it is visually hidden text. |
| `shape` | `circle` \| `square` | `circle` | Done | Square (`radius-element`) for workspaces and orgs. Done 2026-10-24. |
| `size` `xs`, `xl` | | | Done | 20 / 48 for dense lists and profile headers. Done 2026-10-24: xl initials use text-lg. |
| `AvatarGroup` | `max`, `size` | | P2 | Overlapping stack with a `+N` avatar; the group names the total |

**Slots / parts:** `root`, `image`, `fallback` (initials or icon), `status`.

**Exports:** `Avatar` (photo and fallback in one element, see DECISIONS 2026-10-06 (avatar)), `AvatarGroup` (P2).

**Notes:** `radius-full`. Initials use one or two characters, `font-medium`. No `icon-on-<hue>` on solid (text only). Soft is the default for lists; solid for Token leading and busy backgrounds.

### 2. Label

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `htmlFor` | string? | | Done | Points at the control's id |
| `required` | boolean | `false` | Done | A Required note at the end of the row (xs, regular, tertiary), hidden from screen readers; the control's `required` is what they announce. `requiredText` translates it |
| `optional` | boolean | `false` | Done | An Optional note in the same place and style, read with the label. `optionalText` translates it. The type rejects `required` with `optional` |
| `disabled` | boolean | `false` | Done | `text-disabled` through `data-disabled` (a label has no `:disabled`) |
| `tooltip` + `tooltipLabel` | node, string | | Done | Info button after the label with a Tooltip; the type requires the button's name. The button sits outside `<label>`, so it never joins the control's name. A press toggles it, for touch screens |
| `size` | `sm` \| `md` | `md` | P3 | Follows the control size in dense forms |

**Slots:** `root` (text). A `hint` sibling belongs to Field, not Label.

**Notes:** `text-sm font-medium text-text-secondary`, so the value stays louder. Checkbox, switch and radio keep `text-text-primary`, because that text is the value. Not a substitute for Input's visible label rule.

### 3. Field (form field shell)

Groups label, control, description and error. Prefer it over hand-built stacks in examples.

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `name` | string? | | Done | Optional; form wiring. For a Select, `name` goes on Select |
| `orientation` | `vertical` \| `horizontal` | `vertical` | Done | Horizontal: label in the first third, beside the control |
| `id` | string? | auto | Done | Id of the control, generated when missing. The description and error get their own generated ids |
| `required`, `disabled`, `invalid` | boolean | `false` | Done | Passed down to Label and the control through context, so they are set once. A FieldError with text sets `invalid` on its own |
| `label`, `description`, `error` | string? | | P2 | Shortcut for the common case, instead of the compound parts |
| `showCount` + `maxLength` | | | Done (on Textarea) | Pass them to the Textarea inside the Field: "12 / 80" at the bottom end of the field, which describes the textarea; the characters left are announced only near the limit, once typing pauses |

**Exports:** `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldControl` (slot or wrapper).

**A11y:** description and error wired with `aria-describedby`; an error sets `aria-invalid` on the control.

**Notes:** `gap-xs` from label to control; the error uses `text-text-danger`. Matches the Input preview pattern.

### 4. Textarea

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `size` | `sm` \| `md` \| `lg` \| `xl` | `md` | Done | Padding and min-height match the Input of the same size; one line plus padding is the Input height |
| `disabled` | boolean | `false` | Done | Unlike Input, no `pointer-events-none`, so a long disabled value still scrolls |
| `readOnly` | boolean | `false` | Done | Same look as default; no hover restyle |
| `rows` | number? | `3` | Done | Native rows |
| `resize` | `none` \| `vertical` \| `both` | `vertical` | Done | |
| `invalid` | boolean | `false` | Done | Sets `aria-invalid` |
| `autoResize` | boolean | `false` | P2 | Grows with the text between `minRows` and `maxRows`, then scrolls |
| `minRows`, `maxRows` | number? | | P2 | With `autoResize` |
| `maxLength` + `showCount` | | | Done | Count inside the field box at the bottom end; `countLabel` translates what a screen reader hears |

**States:** default, focus-visible, disabled, invalid (`aria-invalid` sets `border-border-danger`).

**Notes:** same fill and border as Input (`background-raised`, `border-strong`, `border-control` on hover). `text-input` so iOS does not zoom, at `body-leading`. No `::before` hit area. Always pair with Label or Field in docs.

### 5. Checkbox

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `checked` | boolean \| `indeterminate` | | Done | Controlled |
| `defaultChecked` | boolean | `false` | Done | Also takes `indeterminate` |
| `onCheckedChange` | fn | | Done | Called with `true` or `false` (a press never sets partly on) |
| `disabled` | boolean | `false` | Done | |
| `required` | boolean | `false` | Done | |
| `name` / `value` | string? | | Done | Form; a hidden input submits `value` (default `on`) while the box is on |
| `invalid` | boolean | `false` | Done | Sets `aria-invalid`; error text through Field |
| `label`, `description` | node? | | Done | Label after the box (a press toggles it) and a second line under it, through `LabelRow` |
| `size` | `sm` \| `md` | `md` | P3 | |
| `CheckboxGroup` | `value[]`, `onValueChange`, `orientation` | | P2 | A labelled group (`fieldset` + `legend`) |

**States:** default, hover, pressed, focus-visible, checked, indeterminate, disabled, invalid.

**Notes:** 16px box, `radius-inner`, `border-control` on `background-sunken`. Checked fill `accent` with the check (or the minus) in `icon-on-accent`, 16px regular. Hit area to `size-target-min`. The label is external (Field) or `children` next to the box.

### 6. RadioGroup

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `value` / `defaultValue` | string | | Done | |
| `onValueChange` | fn | | Done | |
| `disabled` | boolean | `false` | Done | On the group it dims every label too |
| `orientation` | `vertical` \| `horizontal` | `vertical` | Done | Column `gap-md`; row `gap-x-lg gap-y-md`, wraps |
| `name` | string? | | Done | |
| `required` | boolean | `false` | Done | |
| `aria-labelledby` or `aria-label` | string | | Done | The type requires one: a group is always named |
| `loop` | boolean | `true` | P2 | Arrow keys wrap from last to first (the primitive's default already) |
| `variant` | `default` \| `card` | `default` | Done | Card: each option is a tile with a title and description (plan pickers); a press anywhere on it picks it. The default stays the plain circle |
| `size` | `sm` \| `md` | `md` | P3 | Same scale as Checkbox |

**Exports:** `RadioGroup`, `RadioGroupItem`.

**Item props:** `value`, `disabled`, `id`, `label`, `description` (Done; `label` and `description` through `LabelRow`, like Checkbox).

**Notes:** same size language as Checkbox. One tab stop for the group; arrows move the selection (APG).

### 7. Switch

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `checked` / `defaultChecked` | boolean | `false` | Done | |
| `onCheckedChange` | fn | | Done | |
| `disabled` | boolean | `false` | Done | |
| `size` | `sm` \| `md` \| `lg` \| `xl` | `md` | Done | Track as wide as `size-element-*` and half as tall plus the border (28 by 16, 32 by 18, 36 by 20, 44 by 24px on mouse; on touch md 36 by 20, lg 44 by 24, xl 48 by 26), so it follows touch; label and description 12, 13 and 14px in sm, md and lg, and xl keeps 14px; `size-target-min` hit area (2026-10-09, xl 2026-10-10) |
| `name` / `value` | string? | | Done | Form |
| `required` | boolean | `false` | Done | |
| `label`, `description` | node? | | Done | Through `LabelRow`, like Checkbox (Joey, 2026-10-06) |
| `labelPosition` | `start` \| `end` | `end` | P2 | Settings rows put the switch at the end |

**Notes:** track `radius-full`. Off: sunken with a border; on: `accent`. The thumb is `bg-current` in the track's icon color (secondary off, on-accent on), not a raised fill. Never for mutually exclusive choices (use RadioGroup). The change applies at once; a switch that needs Save is a Checkbox.

### 8. Separator

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `orientation` | `horizontal` \| `vertical` | `horizontal` | Done | |
| `decorative` | boolean | `true` | Done | When false, `role="separator"`; a vertical one adds `aria-orientation` |
| `label` | node? | | Done | Text in the middle, such as "or" between two sign-in options. Horizontal only (the type rejects it on vertical). Shipped with P1, see DECISIONS 2026-10-06 (separator, skeleton, spinner, progress) |
| `variant` | `solid` \| `dashed` | `solid` | P3 | |

**Notes:** `border-border`, 1px (`border-t` / `border-s`). Used in menus, card sections and toolbars.

### 9. Skeleton

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `shape` | `text` \| `circular` \| `rectangular` | `text` | Done | circular for an avatar; text for a line |
| `width` / `height` | number \| string? | | Done | Inline style for runtime values; prefer `className` with size utilities |
| `lines` | number | `1` | Done | Several text lines, the last one shorter. Shipped with P1 |
| `animate` | boolean | `true` | P2 | The pulse ships on, under `motion-safe`, timed by `duration-loop`; the prop to turn it off is still P2 |
| `shape="control"` + `size` | `sm` \| `md` \| `lg` \| `xl` | `md` | Done | A control-sized block (`h-element-*`, `radius-element`); `size` also gives circular the Avatar sizes, and circular `xl` equals the `lg` circle because Avatar has no `xl` (DECISIONS 2026-10-09, 2026-10-10) |
| `SkeletonGroup`, `useSkeletonDelay` | | | Done | The loading region (`aria-busy`, a polite "Loading"); show a skeleton only after 150ms, keep it 300ms (DECISIONS 2026-10-09) |

**Notes:** soft gray fill (`background-gray`), not `background-sunken`: on the dark page sunken is one step darker and barely shows (DECISIONS). `aria-hidden`; the region that loads sets `aria-busy`.

### 10. Tooltip

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `content` | node | | Done | `<Tooltip content="Copy">` around the trigger: the one way to write it in v1 |
| `delayDuration` | number | `200` | Done | |
| `side` | `top` \| `right` \| `bottom` \| `left` | `top` | Done | |
| `align` | `start` \| `center` \| `end` | `center` | Done | |
| `sideOffset` | number | `4` | Done | `spacing-xs` |
| `disabled` | boolean | `false` | Done | |
| `open` / `defaultOpen` / `onOpenChange` | | | Done | Controlled; Label's info button needs it |
| `shortcut` | string? | | P2 | Kbd after the text: "Copy ⌘C" |
| `showArrow` | boolean | `false` | P3 | |
| `TooltipGroup` `delayDuration` / `skipDelayDuration` | number | `200` / `300` | Done | Moving between toolbar buttons shows the next tooltip at once, with no fade |

**Exports:** `Tooltip` (with `content`) and `TooltipGroup` (shared delays, Done). The compound parts are still P2.

**Notes:** surface `background-raised` + `shadow-med` + `border border-border`, like Select's list (see [Open questions](#open-questions)). `text-sm`. Escape and blur dismiss. No interactive content (use Popover). Never the only name of an icon button: the button still needs `aria-label`.

### 11. Popover

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `open` / `defaultOpen` | boolean | | Done | |
| `onOpenChange` | fn | | Done | |
| `modal` | boolean | `false` | Done | |
| Content `side`, `align`, `sideOffset` | | `bottom`, `center`, `4` | Done | |
| Content `showCloseButton` | boolean | `false` | P2 | Corner close like Dialog |
| Content `showArrow` | boolean | `false` | P3 | |
| Content `collisionPadding` | number | `8` | P3 | The 8px default ships; documenting the prop is P3 |

**Exports:** `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverAnchor`, `PopoverClose` (Done; `PopoverClose` shipped with P1, it only wraps the primitive's close).

**Notes:** same raised surface as Tooltip and Select content. Focus returns to the trigger on close. For a menu of actions, use DropdownMenu.

### 12. DropdownMenu

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `open` / `defaultOpen` / `onOpenChange` | | | Done | |
| `modal` | boolean | `true` | Done | |
| `dir` | `ltr` \| `rtl` | | P2 | |
| Content `side`, `align`, `sideOffset`, `loop` | | `bottom`, `start`, `4`, `false` | Done | `align` defaults to `start`, not the primitive's `center` |

**Exports:** `DropdownMenu`, `Trigger`, `Content`, `Item`, `CheckboxItem`, `RadioGroup`, `RadioItem`, `Label`, `Separator`, `Shortcut`, `Group`, `Portal` (Done); `Sub`, `SubTrigger`, `SubContent` (P2).

**Item props:** `disabled`, `destructive` (danger text), `inset` (Done); `leadingIcon`, `shortcut` (string, instead of the compound part), `asChild` for links (Done; with `asChild`, put the icon inside the link); `description` (P2).

**Notes:** `shadow-med`, `radius-container`, `background-raised`, `border border-border` like Select's list (see [Open questions](#open-questions)). Item height `size-element-md`, `radius-inner`. Keyboard per the APG menu pattern. Shortcut text: mono, `text-text-tertiary`.

### 13. Sheet (drawer)

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `side` | `top` \| `right` \| `bottom` \| `left` | `right` | Done | |
| `open` / `defaultOpen` / `onOpenChange` | | | Done | |
| `showCloseButton` | boolean | `true` | Done | Unlike AlertDialog |
| `size` | `sm` \| `md` \| `lg` \| `full` | `md` | Done | Width for left and right (320 / 448 / 672px), height for top and bottom (a third, half, three quarters); `full` covers the screen with no corners |
| `dismissible` | boolean | `true` | P3 | |
| `swipeToDismiss` | boolean | `true` | Done | Bottom only: a drag handle and a swipe down to close, like the iOS system sheet (2026-11-18). Replaces the planned `showHandle` |
| `handleLabel` | string | `Close` | Done | Native only: the accessible name of the handle, whose accessibility action closes the sheet. The web handle is decorative and a tap never closes the sheet, like the iOS grabber (2026-11-18) |

**Exports:** the same compound shape as Dialog: `Sheet`, `Trigger`, `Portal`, `Overlay`, `Content`, `Header`, `Body` (P2), `Footer`, `Title`, `Description`, `Close` (Done, except `Body`).

**Notes:** scrim `overlay-scrim`. Content `radius-page` on the inner corners, `shadow-high`, `background-raised`. Motion `duration-slow` + `ease-enter` on open, a fade only under reduced motion; on close it slides back out to its edge with `animate-exit-slide-<side>` (`duration-medium`, `ease-exit`), a fade under reduced motion (DECISIONS 2026-10-14). A bottom Sheet follows the iOS system sheet instead: scrim `overlay-scrim-sheet`, present, settle-back and dismiss on `ease-spring` with `duration-spring`, exits `animate-exit-spring-bottom` and `animate-exit-spring-fade`. While the on-screen keyboard is open it sits on top of it, capped to the visible viewport (DECISIONS 2026-11-18). Escape and a scrim click dismiss (unlike AlertDialog).

### 14. Toast

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `variant` | `default` \| `success` \| `danger` \| `warning` \| `info` | `default` | Done | Status icon on a neutral surface |
| `title` | node | | Done | Required by the type |
| `description` | node? | | Done | |
| `duration` | number | `4000` | Done | Paused while hovered or focused |
| `action` | `ToastAction` element? | | Done | One button; the same action must also be reachable outside the toast. An element instead of `{ label, onClick }`, so the type can require its `altText` (DECISIONS) |
| `dismissible` | boolean | `true` | Done | Close button, named "Dismiss" |
| `icon` | node? | | P2 | Replaces the status icon |
| `id` | string? | | P2 | Update or replace a toast that is already shown |
| `onDismiss` | fn | | P2 | |
| `toast.promise` | | | P2 | One toast that moves from loading to success or error |
| Toaster `position` | `top-right` \| `top-center` \| `bottom-right` \| `bottom-center` | `bottom-right` | P2 | |
| Toaster `max` | number | `3` | P2 | Older toasts collapse |

**Exports:** `Toaster` (viewport), `toast()` helper with `toast.dismiss(id?)`, `Toast`, `ToastTitle`, `ToastDescription`, `ToastClose`, `ToastAction` (Done).

**Notes:** raised surface, not inverse: the status icons use the status text colors, which are made for the normal surfaces (DECISIONS). Never takes focus like a dialog. Status toasts are a polite live region; errors that block work belong in the page, not a toast.

### 15. Progress

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `value` | number \| `null` | | Done | `null` or no value is indeterminate |
| `max` | number | `100` | Done | |
| `variant` | `bar` \| `circle` \| `semicircle` | `bar` | Done | The bar is Slider's 12px track. A circle or half circle uses that stroke |
| `size` | `sm` \| `md` | `md` | Done | Ring diameter only: 80 / 112px. The stroke stays 12px, on the bar too |
| `label` | node? | | Done | The visible name above the bar, like Checkbox and Switch `label`. Without it the type requires `aria-label` or `aria-labelledby` |
| `showValue` | boolean | `false` | Done | The percentage at the end of the label row, in the middle of a circle, or along the bottom of a half circle; `aria-valuetext` is always set. Replaces the planned `label` enum (`none` \| `percent` \| `value`), so `label` means the name everywhere and matches Slider's `showValue` |
| `formatValue` | fn | | P2 | "3 of 12 files" |
| `color` | `accent` \| `success` \| `warning` \| `danger` | `accent` | P2 | Status only when the value means it (storage almost full) |

**Notes:** the accent and the gray remainder are separate tracks, 4px (`spacing-xs`) apart, `radius-full`, with no end dot. Track `background-gray` (not sunken, which barely shows on the dark page). Indeterminate is a third of the meter in the middle that pulses, with gray 4px away on both sides; it holds still under `prefers-reduced-motion`. A bar in the docs is 256px (`w-64`), the same as Slider. In an app the bar stays as wide as its parent.

### 16. Spinner (loading icon)

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `size` | `sm` \| `md` \| `lg` | `md` | Done | 16 / 20 / 24 |
| `label` | string | `"Loading"` | Done | Visually hidden; the root is `role="status"` |
| `tone` | `secondary` \| `accent` \| `current` | `secondary` | Done | `current` takes the text color, for Button `loading` on any variant |

**Notes:** Tabler `IconLoader2`, outline, with an explicit `size`. Still under reduced motion. Prefer Progress when the amount is known.

### 17. Slider

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `value` / `defaultValue` | number[] | | Done | One thumb per value, so a range is two values |
| `onValueChange` | fn | | Done | While dragging |
| `onValueCommit` | fn | | Done | On release; for saving or fetching |
| `min` / `max` / `step` | number | 0 / 100 / 1 | Done | |
| `disabled` | boolean | `false` | Done | |
| `orientation` | `horizontal` \| `vertical` | `horizontal` | Done | |
| `aria-label` / `aria-labelledby`, `thumbLabels` | string, string[] | | Done | The type requires a name, which every thumb takes; `thumbLabels` names each thumb of a range |
| `name` | string? | | Done | Form; the primitive already submits it, so it is documented with P1 |
| `size` | `sm` \| `md` | `md` | P2 | Track and thumb |
| `variant` | `default` \| `steps` \| `inline` | `default` | Done | `steps` draws a stop at each step and the thumb lands on those stops. With no `step`, the stops split the range into four even parts. `inline` (web, 2026-12-17) prints `label` and the value inside a segmented-Tabs track with a `surface-seat` fill; native deferred |
| `label` | string | | Done | iOS and Android: the name argument. Web: printed by `inline`, and the thumb's name when there is no `aria-label` or `aria-labelledby` |
| `showValue` + `formatValue` | boolean, fn | `false` | Done | `showValue` prints the value beside the track. The tooltip always shows while dragging or on keyboard focus; `formatValue` also sets `aria-valuetext` |
| `marks` | `{ value, label? }[]` | | P2 | Named ticks. `variant="steps"` already draws an unnamed stop at each step |
| `minStepsBetweenThumbs` | number | `0` | P3 | Range sliders |

**Exports:** `Slider`, a single component that draws one thumb per value (Done). `SliderGroup` lines up the labels and values of inline sliders (Done, 2026-12-17).

**Notes:** track `background-gray` like Progress (not sunken, which barely shows on the dark page), range accent, thumb raised with the control border and a focus ring. Thumb hit area at least `size-target-min`. Every thumb needs a name (`aria-label` per thumb in a range).

### 18. Accordion

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `type` | `single` \| `multiple` | `single` | Done | |
| `collapsible` | boolean | `true` | Done | For single; the primitive defaults to `false` |
| `value` / `defaultValue` / `onValueChange` | string \| string[] | | Done | |
| `headingLevel` | `2` \| `3` \| `4` | `3` | Done | The trigger sits in a real heading at the right level for the page |
| Item `disabled` | boolean | `false` | Done | |
| Trigger `leadingIcon` | node | | P2 | |
| `variant` | `default` \| `card` | `default` | P2 | Card: each item is a bordered tile |

**Exports:** `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`.

**Notes:** trigger row at least `size-element-md`; the Tabler `IconChevronDown` caret turns, with `size={16}`. Content opens with `duration-medium` (a grow and fade, only a fade under reduced motion) and closes in reverse with `animate-exit-collapse` (DECISIONS 2026-10-14). `border-border` between items.

### 19. Breadcrumb

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `separator` | node | caret | P2 | Tabler `IconChevronRight` with `size={16}` by default |
| `maxItems` | number? | | P2 | Collapses the middle into a menu behind `BreadcrumbEllipsis` |

**Exports:** `Breadcrumb`, `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink` (with `asChild`), `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis` (Done).

**Notes:** the current page is text (`text-primary`, `aria-current="page"`), ancestors are links (`text-secondary`, underline on hover). `aria-label="Breadcrumb"` on the nav.

### 20. Pagination

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `page` | number | | Done | Controlled |
| `pageCount` | number | | Done | |
| `onPageChange` | fn | | Done | |
| `siblingCount` | number | `1` | Done | |
| `getHref` | fn? | | Done | Real links when pages have URLs; buttons otherwise |
| `boundaryCount` | number | `1` | P2 | Pages always shown at each end |
| `showFirstLast` | boolean | `false` | P2 | |
| `size` | `sm` \| `md` | `md` | P2 | |
| `variant` | `full` \| `compact` \| `simple` | `full` | P2 | simple: "Page 2 of 10" with previous and next only |
| `disabled` | boolean | `false` | P3 | While a page loads. For now keep the rows with Table `pending` (Done, DECISIONS 2026-10-09) |

**Exports:** `Pagination`, `PaginationContent`, `PaginationItem`, `PaginationLink`, `PaginationPrevious`, `PaginationNext`, `PaginationEllipsis` (Done). `Pagination` with `page` and `pageCount` draws every part; with children it holds your own `PaginationContent`.

**Notes:** items look like Button `secondary` / `ghost` at `sm`. Previous and next disabled at the ends. `aria-current="page"` on the current page; the nav is labelled "Pagination".

### 21. Table

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| Cell `align` | `start` \| `center` \| `end` | `start` | Done | Numbers end-aligned |
| Cell `numeric` | boolean | `false` | Done | Mono, tabular figures, end-aligned; on `TableHead` too |
| `size` | `sm` \| `md` \| `lg` | `md` | P2 | Row height |
| `stickyHeader` | boolean | `false` | P2 | |
| `striped` | boolean | `false` | P3 | |
| Head `sortDirection` | `ascending` \| `descending` \| `none` | `none` | Done | Sets `aria-sort` on the sorted column, shows the caret (Joey asked, 2026-10-06) |
| Head `onSort` | fn | | Done | Turns the header into a button |
| Row `selected` | boolean | `false` | Done | With a Checkbox column; the muted accent fill. Not `aria-selected`, which a plain table doesn't support: the row's Checkbox says it |
| `TableEmpty` | `colSpan` | | Done | One full-width row for "no results" |
| Cell and head `fit` | boolean | `false` | Done | The column takes only the room its content needs: a Checkbox, a row's actions |
| `TableToolbar`, `TableActions` | | | Done | Bars above and below the table: search, filters and actions; the count and Pagination |
| `TableSelection` | `defaultValue`, `value`, `onValueChange` | | Done | Row picking (Joey asked, 2026-10-06): the header checkbox follows the rows, picked rows take the muted accent, a status region reads the count |
| `TableSelectAll`, `TableRowSelect` | `value`, `label` on the row's | | Done | The header and row checkboxes; a row's is named "Select <label>" |
| `TableSelectionBar` | `max` (3) | | Done | Shows while a row is picked: the count, up to `max` names then +N, Select all, the app's actions, Clear selection |
| `pending` + `pendingLabel` | boolean, string | `false`, `"Loading"` | Done | The next page, sort or filter is loading: rows stay, dim slightly, `aria-busy`, polite status (DECISIONS 2026-10-09) |

**Exports:** `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`, `TableEmpty`, `TableToolbar`, `TableActions`, and from `table-selection.tsx`: `TableSelection`, `TableSelectAll`, `TableRowSelect`, `TableSelectionBar`. Cells hold any component (Avatar with a name, Badge, Checkbox, a DropdownMenu of row actions).

**Notes:** full-bleed with `radius-none` is fine. Header `text-secondary` / `font-medium`. Row hover `overlay-hover`. Data features beyond sorting state are out of scope for v1.

### 22. Combobox (searchable select)

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `value` / `defaultValue` | string | | Done | |
| `onValueChange` | fn | | Done | |
| `open` / `onOpenChange` | | | Done | |
| `disabled` | boolean | `false` | Done | |
| `size` | `sm` \| `md` \| `lg` \| `xl` | `md` | Done | Trigger uses Input sizing |
| `placeholder` | string? | | Done | |
| `emptyText` | string | | Done | When the filter has no hits; Writer supplies final copy |
| `name` | string? | | Done | Form |
| `invalid` | boolean | `false` | Done | Sets `aria-invalid` on the input |
| `onSearchChange` | fn | | P2 | Async search; the app filters |
| `loading` | boolean | `false` | P2 | Spinner and a polite "Loading" while results arrive |
| `clearable` | boolean | `false` | P2 | |
| `leadingIcon` | node | | P2 | |
| `creatable` | boolean | `false` | P3 | "Create <text>" as the last option |
| `multiple` | boolean | `false` | P3 | Or Tokenizer, see below |

**Exports:** `Combobox`, `ComboboxItem`, `ComboboxGroup` (Done). One root, like Tokenizer: `Combobox` reads its items and groups from its children and draws the field, the list and `emptyText` itself, so `ComboboxInput`, `ComboboxContent` and `ComboboxEmpty` are not separate parts (DECISIONS).

**Notes:** builds on the Select list and an Input. Do after Select and Popover are stable. APG combobox with list autocomplete.

### 23. Tokenizer (multi-value chips)

**Name reserved** (DECISIONS): a multi-value input that renders `Token` chips. Do not ship it under the name `Token`.

| Prop | Type | Default | Priority | Notes |
| --- | --- | --- | --- | --- |
| `value` / `defaultValue` | string[] | `[]` | Done | |
| `onValueChange` | fn | | Done | |
| `placeholder` | string? | | Done | |
| `disabled` | boolean | `false` | Done | |
| `size` | `sm` \| `md` \| `lg` \| `xl` | `md` | Done | |
| `max` | number? | | Done | Optional cap |
| `name` | string? | | Done | One hidden input per value |
| `separators` | string[] | `["Enter", ","]` | P2 | Keys that turn the text into a token; paste splits on them too |
| `validate` | fn | | P2 | Rejects a value with a message (not an email) |
| `allowDuplicates` | boolean | `false` | P2 | |
| `suggestions` | string[] | | P2 | Reuses the Combobox list |
| `maxVisible` | number? | | P3 | "+3 more" after N tokens |
| `invalid` | boolean | `false` | Done | Sets `aria-invalid` on the input |

**Exports:** `Tokenizer`, a single root (Done). Each value is a `Token` with `onRemove`; Backspace in an empty input removes the last one, and focus moves to the input after a remove.

**Notes:** field look matches Input.

### 24. Calendar / DatePicker (later)

Ship only when a product screen needs it. A thin Calendar grid plus a Popover DatePicker.

| Prop (DatePicker) | Type | Priority | Notes |
| --- | --- | --- | --- |
| `value` / `onValueChange` | Date \| range | P1 | A Date, or a `DateRange` (`{ from, to }`) with `mode="range"` |
| `mode` | `single` \| `range` | P2 | Done (pending review): on Calendar and DatePicker. DatePicker sends only a complete range. Design: `docs/specs/2026-10-08-calendar-range-design.md` |
| `disabled` | boolean \| fn | P1 | A function disables single days |
| `minDate` / `maxDate` | Date | P1 | |
| `locale` | string | P1 | |
| `weekStartsOn` | `0` or `1` | P2 | Done: Sunday or Monday only (Joey, 2026-10-08). Follows the locale by default |
| `numberOfMonths` | number | P3 | Done (pending review): side by side from `sm`, stacked below it |
| `rangeStartLabel` / `rangeEndLabel` | string | P2 | Done (pending review): words added to the range ends' accessible names, English defaults |
| Minimum and maximum range length | number | P3 | Planned |
| Preset ranges ("Last 7 days") | | P3 | Planned |
| `placeholder`, `clearable`, `size`, `invalid` | | P2 | Same as Input |

**Notes:** separate PR; heavy a11y (APG date picker dialog). Not required for the MVP registry.

### 25. Sidebar / Navigation (later)

App shell navigation. A large surface; design it after Avatar, Sheet and Tooltip exist.

**Likely exports:** `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarSection`, `SidebarItem`, `SidebarTrigger`.

| Prop | Type | Priority | Notes |
| --- | --- | --- | --- |
| `collapsed` / `defaultCollapsed` / `onCollapsedChange` | boolean | P1 | |
| `collapsible` | `icon` \| `offcanvas` \| `none` | P1 | icon: a rail of icons with Tooltips |
| `side` | `left` \| `right` | P2 | |
| `variant` | `default` \| `inset` \| `floating` | P3 | |
| Item `active` | boolean | P1 | `aria-current="page"`; the icon switches to `fill` (DESIGN 9.1) |
| Item `asChild` / `href` | | P1 | Items are links |
| Item `count` | number? | P2 | Badge after the label |

**Notes:** below the `md` breakpoint the sidebar becomes a Sheet. A keyboard shortcut to toggle it is documented in its Tooltip.

## Proposed new components

The seven requested components below are built in `feat/feedback-command-components`, pending Chief of Staff review. Other rows remain proposed and await placement in the build order.

| Component | Why | Key props |
| --- | --- | --- |
| **Alert** (inline banner) | DESIGN mentions banners; nothing on main shows a status inside the page. Name check: agents may confuse it with AlertDialog | `variant`, `title`, `icon`, `action`, `dismissible`, `dismissLabel`, `onDismiss` (built, pending review) |
| **Kbd** | Shortcut hints in Tooltip, DropdownMenu, Input | `size`; KbdGroup; native mono hint, radius-inner, sunken fill (built, pending review) |
| **Toggle**, **ToggleGroup** | Toolbar on/off buttons (bold, italic), single or multiple choice | pressed state, default/outline, sizes, iconOnly; single/multiple groups with named keyboard navigation (built, pending review) |
| **Collapsible** | One show-more section without Accordion | `open`, `defaultOpen`, `onOpenChange`, `disabled`; `CollapsibleTrigger`, `CollapsibleContent` (built 2026-11-29, pending review) |
| **CopyButton** | One-press clipboard copy with in-place icon confirmation | `value`, `label`, `copiedLabel`, `size`, `variant`, `iconOnly`, `timeout`, `disabled`, `onCopy` (built 2026-11-29, pending review) |
| **ScrollArea** | Scrollable panels with a styled scrollbar | `orientation`, `type` (on main; expanded previews and examples pending review) |
| **EmptyState** | No results, first use | `icon`, `title`, `description`, `action` (built, pending review) |
| **Link** | Underlined text links (dark `text-accent` equals `text-primary`, so links must be underlined) | `variant` (`default` \| `subtle`), `external`, `asChild`; always underlined (built, pending review) |
| **NumberInput** | Quantities with a ruled stepper and an optional ruler handle | `min`, `max`, `step`, locale-aware `formatOptions`, controlled or uncontrolled value, `scrub` to drag, step arrows split from the value by a vertical line and from each other by a horizontal line (implemented on `main`) |
| **InputOTP** | One-time codes | `length`, `pattern`, `onComplete` |
| **FileUpload** (dropzone) | Attachments | `accept`, `multiple`, `maxSize`, `maxFiles`, `value` / `onValueChange`, `onFilesAdd`, `onRetry` (built 2026-10-24, pending review) |
| **Command** (palette) | Search everything, run actions | inline Command and CommandDialog, search, groups, item actions, disabled results and shortcuts (built, pending review) |
| **Image** | Joey asked (2026-10-09): images on the site and in apps must never show an empty box or pop in | `src`, `alt`, `placeholderSrc` (inline blurred data URL), `ratio`; the full image fades in once loaded, no fade under reduced motion (built, pending review) |
| **HoverCard** | Preview of a linked user or item | `openDelay`, `closeDelay`, `side` (on main; expanded previews and examples pending review) |
| **ContextMenu** | Right-click menus | same items as DropdownMenu (on main; expanded previews and examples pending review) |
| **BottomNav** | Mobile top-level navigation below md | `label`, `value`, `showLabels`, `href`, `icon`, `activeIcon`, `count`, `asChild` (on main; floating capsule redesign and optional visible labels pending review) |
| **Stepper** | Steps of a flow in order (Tabs must not be used for this) | `steps` (with optional `icon`), `current`, `orientation`, `size` (built, pending review) |
| **Toolbar** (P2) | A row of Toggle, Button and ToggleGroup that takes one Tab stop; RichTextEditor's toolbar is built on it | `role="toolbar"`, `orientation`, `loop`, required `aria-label`, `dir`, `ToolbarGroup`, `ToolbarSeparator`; arrows, Home and End move between any focusable children through `useCompositeFocus` in `lib/behaviors-focus.ts` (DOM order, so it works with Buttons and ToggleGroups it does not render), and a ToggleGroup inside leaves its arrow keys to it (built 2026-11-25, pending review; RichTextEditor's toolbar is a Toolbar since the #491 follow-up) |
| **Tree** (P2) | Nested lists such as a file tree or an outline | `role="tree"` with expandable items; Right opens or goes to the first child, Left closes or goes to the parent; typeahead through `useTypeahead`; `selectionMode` (single or multiple), optional checkboxes, `expanded` / `defaultExpanded` / `onExpandedChange`, `value` / `onValueChange`; file tree example. Built 2026-11-25, pending review: flat rows with `aria-level`, `onAction`, `trailing`, `size` sm and md, `*` opens siblings, Shift ranges and Ctrl+A through `useSelection`; check boxes cascade to children and show mixed |
| **ToolCall** | Expandable agent tool and function invocation step | `title`, `tool`, `status` (`running` \| `success` \| `error`), `duration`, `input`, `output`, `open` / `defaultOpen` / `onOpenChange`, `labels` (built 2026-11-29, pending review) |
| **Citation** | Inline numbered source pill for RAG and AI answers | `index`, `title`, `href`, `domain`, `snippet`, `showDomain`, `open` / `defaultOpen` / `onOpenChange` (built 2026-11-29, pending review) |
| **Virtualized list** (P3) | Long lists in Table, ConversationList, MessageList and Command with many results. A behavior, not a component | `useVirtualList({ count, estimateSize, overscan, getScrollElement })` in `lib/behaviors-virtual.ts` returns the mounted items with offsets, `totalSize`, `measureElement` for rows of unknown height (rows above the viewport keep their place when they grow), `scrollToIndex` and `scrollToOffset`; no new npm dependency (behavior built 2026-11-25, pending review; no component uses it yet) |

## Open questions

1. **Edge of floating surfaces.** This backlog first said `ring-1 ring-border` (not `border` with a shadow) for Tooltip, Popover and DropdownMenu, but Select content and Dialog ship `border border-border` with a shadow. Pick one for every floating surface and update the shipped ones in the same PR.
2. **Avatar sizes.** 24 / 32 / 40px have no token. Use the numeric size scale (`size-6`, `size-8`, `size-10`) or add `size-avatar-*` tokens (a design decision, Joey). Avatar ships on the numeric scale for now; moving to tokens later does not change its API.
3. **Disabled ghost button.** The shared rule gives every variant the disabled fill, so a disabled ghost icon button in a toolbar shows a box. Keep the rule, or let ghost stay transparent when disabled.
4. **Alert vs AlertDialog.** Resolved by Joey's approved spec: Alert is the inline banner; AlertDialog remains the modal confirmation (built, pending review).
5. **Token as a control.** Resolved (Joey, 2026-10-15): a selectable filter chip is a ToggleGroup variant `chip` with `aria-pressed`, not `Token selected`.
6. **Select options with icons or descriptions.** The Select spec says an option is one line of text. Allow `leadingIcon` and `description` on items (P2), or send those lists to Combobox.

## Done checklist per component

1. `components/<name>.spec.json` and the registry file under `registry/werewolf/ui/`.
2. An entry in `registry.json` with MIT dependencies only.
3. Docs preview and usage in `apps/docs/lib/usage.ts`, examples without copy from another library.
4. Tests: markup, token bindings both ways, a11y and keyboard where an APG pattern applies, and a type check for every prop the type requires.
5. Do not add prices or sale dates to public docs pages.

## Out of scope for this backlog

- Unbounded visualization grammars and chart forms outside the approved dashboard inventory. Chart itself is in Wave 2, approved on 2026-10-16.
- Native SwiftUI and Compose components. They are generated from the specs and tracked in DECISIONS.md, not in this backlog.
- Pro items: screens (whole pages, app templates) and large agent components are Pro and are built in the private Pro repository, never here (Joey, 2026-10-17).

## Build waves (Joey, 2026-10-15)

Scope and order agreed in the team room. Plan only: each item ships as its own small PR, reviewed by Chief of Staff before merge. No Map component.

| Wave | Theme | New components | Props or variants on existing components |
| --- | --- | --- | --- |
| 1 | Foundation and mobile | NumberInput, Stepper (steps of a flow), Rating, ScrollArea, HoverCard, ContextMenu (reuses DropdownMenu items), BottomNav | DatePicker `mode="range"`; Sheet `side="bottom"` covers Drawer, plus `swipeToDismiss`; ActionSheet is DropdownMenu rendering as a bottom Sheet below md; safe area spacing, chart role aliases, z-index scale and panel widths (implemented in #159 and #160) |
| 2 | SaaS dashboard | DataTrend (shipped in #169), then Chart (approved 2026-10-16, implementation pending review), Navbar (links, one submenu of links, no menubar), ResizablePanels, Checklist, SortableList (reorder by drag and by keyboard). Navbar, ResizablePanels, Checklist and SortableList are built with draft specs, pending review (DECISIONS 2026-10-22). FilterBar was removed on 2026-11-06: a search row is Input, Select and Button, not its own component | Joey approves DataTrend first on 2026-10-16: metric label, value, optional leading icon and automatic tone from trend, composed inside Card and future chart demos. StatCard remains a composition; filter chips are a ToggleGroup variant `chip` (`aria-pressed`), not Token |
| 3 | Checkout | InputOTP (one input, `autocomplete="one-time-code"`), PhoneInput (built 2026-11-29, pending review), PaymentMethod | CardInput as a three-field pattern (`autocomplete` `cc-number`, `cc-exp`, `cc-csc`, each `inputmode="numeric"`); CouponInput as Input with a trailing action; AddressForm, OrderSummary, PriceTag as Field / Card / Metadata patterns, not components |
| 4 | Chat and agent | MessageList (own PR, with tests), MessageBubble, Composer, AttachmentPreview, ConversationList (these five, plus MessageActions and EmojiPicker, are built with draft specs, pending review, DECISIONS 2026-10-23), CodeBlock (registry item, separate from the docs site's CodeBlock; built 2026-10-24 with a draft spec, pending review), Timeline (ordered events, such as the steps of an agent run; built 2026-10-24 with a draft spec, pending review), ToolCall and Citation (built 2026-11-29 with draft specs, pending review), agent components (small primitives free, large components Pro; list not set) | TypingIndicator as part of MessageList (`role="status"`), not a Spinner variant; Reaction picker as a Popover pattern |
| 5 | Travel and booking | Carousel (built 2026-10-30, pending review), TimeSlotPicker, SeatMap | A guest count uses Counter; a formatted amount stays NumberInput. Listing card is a Card pattern |

Patterns ship as documented examples (docs page plus a registry example), not new exports, so the API surface stays small.

Additions (Joey, 2026-10-17): CodeBlock, Timeline and SortableList join the waves, and wave 4 becomes Chat and agent with the agent components. Joey had no preference on placement; CodeBlock and Timeline in wave 4 and SortableList in wave 2 were chosen on 2026-10-18 (DECISIONS 2026-10-17).

Corrections (Joey, 2026-10-15): header `collapsible` is dropped from wave 1. A menubar (`role="menubar"`) is an application menu, not site navigation, so Navbar has no Menubar mode. A filter chip is a pressed toggle, so it belongs to ToggleGroup, which also answers open question 5. One input for a one-time code lets the platform fill it from a message.

Owners per wave: Designer writes the specs (`components/*.spec.json`) and tokens, Writer writes EN and VI copy and docs, Marketer builds one demo screen from the wave, Engineer tracks PRs and CI, Chief of Staff reviews and merges.

## 2026-10-16: approved Chart scope (pending review)

The approved [Chart design](specs/2026-10-16-chart-design.md) covers line, area, bar, sparkline, composition, donut, funnel, timeline, cohort and uptime. Activity, a weekday-by-week calendar, was added on 2026-10-19 and is pending review. Dashboard screens are not part of Chart: on 2026-10-18 they moved to the private Pro repository as a page block. Separate table templates remain outside scope. Chart uses its own typed API and the existing ordered chart-role aliases; DataTrend retains automatic tone from trend. Interactive motion is approved without chart drawing or number animation.
