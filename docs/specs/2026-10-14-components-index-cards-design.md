# Components index cards: design

Date: 2026-10-14. Status: draft, waiting for Joey's approval in chat.

## Goal

The components index (`/components`, `/vi/components`) reads as a tidy gallery where every component can be tried in place. Today it fails in three ways, measured on the live site at a three-column width:

1. Card heights range from 154px to 370px. A grid row takes the height of its tallest card, so Calendar, Command or Sidebar stretch a whole row and the short cards next to them look empty.
2. The card text is the first sentence of the registry description. Those descriptions are written for agents and often list the API (`A menu of actions behind a button: DropdownMenu, DropdownMenuTrigger, ...`). The text runs from one to three lines, so each preview starts at a different height.
3. The preview is `inert` and the title link stretches over the whole card. Nothing in the preview responds; every click opens the component page.

## Decisions (Joey, 2026-10-14)

- Previews are live inside the card: a Switch switches, a DropdownMenu opens its menu, a Dialog opens. The component page is reached from the card's title area.
- Card layout: the preview on top in a stage of fixed height, the title and a short summary below. A preview taller than the stage scales down to fit.

## Scope

In:
- `apps/docs/app/[lang]/(docs)/components/component-cards.tsx`.
- `apps/docs/lib/nav.ts`: a card summary helper replaces `firstSentence` on the cards.
- The per-preview state hook (`useExampleValues`, now in `component-doc.tsx`) moves to a shared module so cards and the component page use one implementation.
- One new dictionary string in `en` and `vi` ("Show again").
- `apps/docs/test/component-cards.test.tsx` and a unit test for the summary and fit helpers.

Out:
- Registry descriptions and specs. They stay as they are; the card shortens them at render time.
- Translated summaries. The VI page shows the English registry description today, on the cards and on the component page alike; that is a separate change.
- Props controls on the index. Changing props stays on the component page.
- The group headings, their counts and the collapsible `<details>` stay as they are.

## Card anatomy

```mermaid
flowchart TB
  subgraph Card["article (aria-labelledby = title id)"]
    direction TB
    Stage["Stage: fixed height, live preview, scaled to fit when taller"]
    Footer["Footer: h3 with title link, arrow icon, two-line summary. The link stretches over the footer only"]
  end
  Stage --- Footer
```

- **Stage**: fixed height (256px, `h-64`; tuned during implementation against measured previews), `bg-background-page`, `p-lg`, `overflow-hidden`, bottom border. The preview is centred.
- **Footer**: `h3` holding the title link, an `IconArrowRight` (16px, `text-icon-secondary`) at the end of the title row, and the summary in `text-sm text-text-secondary`, clamped to two lines with two lines of height reserved, so every footer has the same height.
- The link's `after:absolute after:inset-0` covers the footer only. The footer carries `hover:overlay-hover transition-control`, so the hover shows exactly where a click navigates. The stage has no hover overlay.
- All cards in the grid have the same height at every breakpoint: fixed stage plus fixed footer.

### Reading and focus order

DOM order is footer first (heading, link, summary), then the stage; CSS `order` puts the stage on top visually. A screen reader user meets the component's name before its controls, and heading navigation (`h2` group, `h3` component) lands on each card. Keyboard focus goes title link, then the preview's controls, then the next card. The `article` is named by its title.

## Live previews

- `inert` is removed from the stage. The preview's buttons, inputs and triggers join the tab order and respond to pointer and keyboard.
- Each card owns its preview state through the shared hook (`open`, `setOpen`, command and alert state), started the same way as the component page Preview (`open` true).
- Overlays behave as on the component page: Dialog, AlertDialog and Sheet open over the page; Popover, DropdownMenu, Select, Combobox, DatePicker, ColorPicker and Tooltip render in a portal anchored to their trigger.
- The toast keeps `duration: Infinity` so it never dismisses itself.
- **Dismissed previews**: when a preview removes itself (the toast closed, a dismissible alert dismissed), the stage shows a small secondary "Show again" button (`sm`) that restores it. Nothing else in the card can bring it back.
- **Links inside a preview** (Link, Breadcrumb, Pagination, Alert action) keep hover and focus but do not navigate: the stage cancels the default action of clicks on anchors. Today these point at in-page hashes such as `#guide`; cancelling keeps the page from jumping.

## Fit to stage

A small client component wraps each preview:

- It measures the preview's natural size (`offsetWidth`, `offsetHeight`, not affected by transforms) and the stage's content box with a `ResizeObserver` on both.
- `scale = min(1, stageWidth / contentWidth, stageHeight / contentHeight)`, computed by a pure helper that is unit tested.
- The preview is laid out at the stage's content width and scaled with `transform: scale()` from its centre. Anchored overlays still position correctly, because their trigger's bounding box includes the transform.
- The observer reruns when the preview grows (an Accordion item opens, a Tab changes), so the content stays inside the stage.
- Today about six previews exceed a 224px content height at three columns (EmptyState 247px, Calendar 246px, Card 245px, Command 243px, Accordion 231px, plus Sidebar). They would render at roughly 0.9. If any falls below 0.75 at the narrowest width, raise the stage height before shrinking further.

## Summary text

`cardSummary(description)` returns the text up to whichever comes first:

- the end of the first sentence (`.`, `!` or `?` followed by a space or the end), or
- the first `: ` (colon and space), the point where descriptions start listing parts or props; a period is appended.

Examples:

| Component | Card summary |
| --- | --- |
| DropdownMenu | A menu of actions behind a button. |
| Pagination | Moves between pages. |
| Table | Rows of data. |
| Sheet | A dialog that slides in from an edge. |
| Sidebar | App shell navigation. |
| Button | Triggers an action. |

Descriptions without a colon that run past two lines (Token, Label) are clamped with an ellipsis; the full text is on the component page.

## Motion

- Footer hover: `transition-control duration-fast ease-standard` with the overlay, as every interactive surface.
- The scale change is not animated: it follows layout, and an animated resize behind a live control would lag the pointer.
- Previews keep their own component motion.

## Error handling and edge cases

- A component with no preview template keeps a stage with no content (none today; `hasPreview` guards it).
- A preview that throws at render is out of scope; the component page has the same exposure.
- Narrow screens (one column): the stage keeps its height; the fit helper scales by width as well, so wide previews (Table, Pagination) shrink instead of being cut.

## Testing

Update `apps/docs/test/component-cards.test.tsx`:

- every card has one `h3` with one link to `/components/<name>` (or `/en/...`), and the preview contains no link to a component page;
- the preview is not inert and its first control is focusable;
- a click on an anchor inside a preview is default-prevented;
- closing the toast and dismissing a dismissible alert shows "Show again", and pressing it restores the preview;
- every component with a preview still renders a registry part (`[data-slot]`) in its card (kept).

New unit tests:

- `cardSummary`: the six examples above, a description with no colon, and one with neither punctuation nor colon (returned whole);
- the fit helper: content smaller than the box (1), taller, wider, both, and zero-size content (1, no division by zero).

Manual check in the browser before the PR: three, two and one columns, light and dark, keyboard pass through one group, each overlay opened from its card, card heights equal per row (measured with a script, as in the audit above).
