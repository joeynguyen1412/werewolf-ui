# Alert, Kbd, Toggle, ToggleGroup, Link, EmptyState and Command

Date: 2026-10-08. Status: approved by Joey in chat on 2026-10-08; implemented in `feat/feedback-command-components`, pending Chief of Staff review.

## Goal and scope

Add the seven requested components to the React registry, with a JSON spec and a docs page for each. Complete the proposed backlog rows for these components. Use existing public tokens, fonts, icons and component patterns. Do not add or change public tokens.

Each component includes named exports, kebab-case data slots, native attribute and ref forwarding where appropriate, registry dependencies, usage guidance, runnable examples and interactive previews. Docs interface labels follow the existing English and Vietnamese dictionaries; component specs and technical prose stay English.

## Approaches

1. Recommended: use semantic HTML for presentational components, accessible toggle primitives for selection, and the existing Dialog and Combobox list styles for Command. This keeps styling consistent and limits new behavior code to command filtering and activation.
2. Implement all behavior locally. This avoids toggle dependencies but adds responsibility for roving focus, selection and RTL keyboard handling.
3. Add a separate command behavior dependency. This reduces local filtering code but introduces another dependency and a second list behavior convention. The initial scope does not require ranking, remote search or nested pages.

The recommended approach requires checking the license of any new toggle dependencies before installation. Package identifiers appear only in imports and dependency manifests.

## Alert

- An inline banner, distinct from AlertDialog. Exports `Alert`, with `variant` (`info`, `success`, `warning`, `danger`; default `info`), required `title`, optional `icon`, `action`, and body through `children`.
- The default icon communicates the variant. `icon={null}` hides it; a supplied decorative icon replaces it. Icons use the existing status text token on soft status backgrounds, following the current soft destructive Button pattern; info uses the blue soft pair. No icon sits on a hue solid.
- Soft fill, matching text and border, `radius-container`, and token spacing. The title and body retain the variant's contrast-safe text color. Actions are caller-supplied nodes such as Button or Link.
- Dismissal is opt-in: `dismissible={true}` requires `dismissLabel` and `onDismiss` by type. The parent removes the banner; Alert does not hide itself independently of its owner.
- Semantic section with its title as its accessible name by default. Callers can set `role="status"` or `role="alert"` for dynamic updates; variant alone does not make static content a live region.
- The close button has a minimum target area, an accessible name and a visible focus ring.

## Kbd

- Exports `Kbd`, a native `kbd` element, and `KbdGroup`, a wrapper for a shortcut sequence.
- `size` is `sm` or `md`, default `md`. Use mono type, sunken fill, a neutral border, primary text, `radius-inner` and token padding. It is a hint, not a focusable control.
- KbdGroup arranges separate keys with token spacing. Symbol-based shortcuts provide readable names in examples, such as `aria-label="Command"` for the command symbol.
- Kbd only displays a shortcut; it does not register a keyboard handler.

## Toggle and ToggleGroup

- Toggle exports `Toggle` and its variant class function. Props: `pressed`, `defaultPressed`, `onPressedChange`, `variant` (`default`, `outline`; default `default`), `size` (`sm`, `md`, `lg`; default `md`), `disabled`, and `iconOnly`.
- An icon-only Toggle requires `aria-label` by type. Text children are the label otherwise. The underlying button defaults to `type="button"` and exposes `aria-pressed`.
- Off state is neutral: transparent for default, surface and border for outline. On state uses `accent-muted`, `text-on-muted` and `icon-accent`. Both states use neutral hover and pressed overlays. Disabled uses the existing disabled fill, text and icon tokens.
- Heights use `size-element-*`; small controls extend their target with a transparent pseudo-element. Icons are regular off and may use fill on, 16px for sm/md and 20px for lg.
- ToggleGroup exports `ToggleGroup` and `ToggleGroupItem`. A group requires `aria-label` or `aria-labelledby`. `type="single"` takes a string value; `type="multiple"` takes a string array. Both support `value`, `defaultValue`, `onValueChange`, `disabled`, `orientation`, `dir`, `loop`, `variant` and `size`.
- Group-level variant and size are defaults for its items. Each item requires a unique `value`, and may be disabled or icon-only. Types preserve the relationship between group type and value.
- Single selection may be cleared by pressing the selected item; use RadioGroup when one selection must remain. Multiple selection toggles independently.
- The group has one tab stop with arrow navigation, Home/End, wrapping by default and disabled-item skipping. Orientation and RTL control the arrow direction. Space and Enter activate the focused item.

## Link

- Exports `Link`, using an anchor by default with optional `asChild` for a caller's router adapter.
- Props: `variant` (`default`, `subtle`; default `default`) and `external`, plus native anchor attributes.
- Both variants are always underlined: default uses `text-accent`, subtle uses `text-secondary`. Hover can strengthen emphasis with existing text tokens; keyboard focus uses the standard focus ring.
- `external` adds a decorative external-link icon. It does not force a new tab. An explicit `target="_blank"` merges safe `noopener noreferrer` values into the caller's `rel` without dropping existing values.
- Preserve the child link, destination, ref, event handlers and accessible name when using `asChild`; do not render nested anchors.

## EmptyState

- Exports `EmptyState`, with required `title`, optional `description`, `icon` and `action`, plus native section attributes.
- A named section with a heading, centered token spacing, primary title, secondary description and secondary icon. The caller supplies actions through Button, Link or other nodes.
- It does not draw a card border or add a live region by default. Compose it inside an existing container. A caller may opt into status announcements when results change.
- Examples cover first use and filtered results, with original copy. It represents an empty successful result; loading and errors use other components.

## Command

- Exports `Command`, `CommandDialog`, `CommandGroup`, `CommandItem`, `CommandSeparator` and `CommandShortcut`. Command works inline; CommandDialog hosts it in the existing Dialog.
- Command owns its search input and list. It requires `label` for the search field and supports `placeholder`, `emptyText`, `search`, `defaultSearch`, `onSearchChange` and `loop` (default true).
- CommandDialog adds `open`, `defaultOpen`, `onOpenChange`, a required dialog `title`, and optional `description`. The existing Dialog provides the focus trap, dismissal and focus restoration.
- CommandGroup has a required `heading`. CommandItem has a required unique `value`, visible children, optional `textValue`, `keywords`, `leadingIcon`, `shortcut`, `disabled`, and `onSelect(value)`.
- Items and groups describe the list declaratively, matching the current Combobox composition. Plain text children supply searchable text; custom labels use `textValue`. Match trimmed, case-insensitive text across label and keywords while retaining caller order. Hide groups and separators that no longer separate visible results.
- Search input has combobox semantics and remains focused while ArrowUp/Down, Home/End and pointer movement highlight enabled visible items. `aria-activedescendant` always points to a mounted item. Enter or a pointer click activates it exactly once; disabled items never activate. Do not activate while IME composition is in progress.
- `aria-selected` communicates the current highlighted option, not a persisted value. Command runs actions; Combobox chooses a form value.
- When a selected item disappears or becomes disabled, highlight the first enabled visible result. No matches shows the named empty status and clears the active descendant. All-disabled results have no active descendant or activation.
- CommandDialog closes after selection; action handlers own their application side effects. Escape dismisses the dialog and returns focus; inline Command leaves Escape to its owner. Search resets when the dialog closes unless controlled by the caller.
- Reuse existing list radius, spacing, typography and highlight overlay styles. CommandShortcut composes Kbd styling. A displayed shortcut is a hint; no global keyboard shortcut is installed.

### Diagram: command composition

```plantuml
@startuml
component CommandDialog
component Dialog
component Command
component "Search input" as Search
component "Filtered list" as Results
component "Combobox list styles" as ListStyles
component CommandItem
component Kbd
CommandDialog --> Dialog : modal behavior
CommandDialog --> Command : content
Command --> Search : query and focus
Command --> Results : filtered items and active ID
Results ..> ListStyles : shared styling
Results --> CommandItem : enabled result activation
CommandItem --> Kbd : shortcut hint
@enduml
```

## Integration and verification

- Add seven registry items and JSON specs: `alert`, `kbd`, `toggle`, `toggle-group`, `link`, `empty-state`, `command`. Add docs entries to the shared specs, preview, usage and example rendering maps, so HTML, Markdown and llms.txt stay in sync.
- Categories: Alert and EmptyState are Feedback, Kbd is Data display, Toggle and ToggleGroup are Actions, Link is Navigation, Command is Overlays.
- Update backlog and AGENTS.md for actual repo status. Append implementation decisions only after approval, marked pending review. Do not update presale claims before merge.
- Test spec schema, both directions of token bindings, registry dependencies, generated classes, docs rendering and translated preview controls.
- Add behavioral and type coverage for dismissal labels, Toggle controlled/uncontrolled state, single/multiple group typing and keyboard interaction, Link composition and rel merging, Command filtering and activation, disabled results, IME, dialog focus restoration and controlled search.
- Run the full workspace tests with pass counts, docs typecheck, registry build and production docs build. Manually verify new docs previews and keyboard flows in both themes. Report any blocked verification accurately.
- Open a draft PR with test counts, remaining review items and the required Chief of Staff review notice. Agents do not merge it.

## Deferred scope

No new public tokens, native components, global shortcut listeners, asynchronous Command search, fuzzy ranking, nested command pages or selectable Token changes. No custom animation is proposed; interactive controls follow the existing focus, overlay and transition conventions.

## Changes during implementation

- ToggleGroup uses the installed selection primitive's semantics: single choice is a radiogroup with radio items; multiple choice is a toolbar of pressed buttons. Arrow navigation moves focus without activating. Single choice may still clear to an empty string.
- The spec schema adds the selected+disabled state and permits the explicit data-[state=on] selectors used by toggle primitives, including their disabled combination. This records the disabled overrides that win over selected styling; no public token changes.
- Command item token bindings use the root part and the outer panel uses content, matching the existing menu spec convention. Shortcut bindings include the medium font weight supplied by Kbd.
- Command guards the shared activation path during composition, including pointer activation, and scrolls its active result only while its search input is focused. Both review findings have regression coverage.
- CommandDialog keeps composition Escape inside the input and preserves outside focus after nonmodal dismissal. Command IDs encode UTF-16 code units so arbitrary string values cannot throw or collide. The separator remains within the list width.
- Docs selection feedback follows the page language. Existing Toast examples keep their fixed open state while Command examples use independent dialog state.
