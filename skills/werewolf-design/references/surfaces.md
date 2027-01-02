## Surfaces

Pair with: `references/glass.md` when a floating layer or sticky bar uses glass; `references/motion.md` when a shadowed dialog, sheet or menu enters and exits; `references/identity.md` when highlighting a featured card without a ring.

### 9. A layer with a shadow gets a ring, not a border

Checked by: lint WW_SURFACE, WW_SHADOW_BORDER, judgment

Floating layers (menus, popovers, dialogs, toasts) use `ring-1 ring-border` for their edge. A ring is drawn with the shadow, outside the layout, so the edge stays sharp and the layer's size doesn't change. Page Cards are different: a Card is `surface-panel`, which carries its own `shadow-panel` and keeps only a transparent border for forced-colors mode. Never add `border border-border` or a ring to a page Card, and never give one a `shadow-*` class.

```tsx
// Do
<div className="rounded-container bg-background-raised ring-1 ring-border shadow-med">...</div>
// Avoid
<div className="rounded-container bg-background-raised border border-border shadow-med">...</div>
```

Glass layers follow the same rule: `material-thick` with `ring-1 ring-border` and a `shadow-*` (rule 21).

In dark mode the `shadow-*` tokens already carry the layer's edge: a darker shadow plus a 1px light line inside the top edge. Put the layer on `bg-background-raised` and use the shadow class; don't add a highlight of your own (no light `border-t`, no `inset-shadow-*`, no extra ring), or the edge shows twice. A layer that draws its own edge highlight sets `--werewolf-shadow-edge: 0 0 #0000` to drop the built-in one; the `material-*` classes already do.

The glossy Button variants (`glossy`, `destructive-glossy`) draw their own sheen and inner edges, and `glass` draws the `material-chrome` optics. Use the variant; don't build a raised control out of `shadow-*` classes and gradients.

Tactile surfaces and controls built from the public tokens:

- `surface-panel` (`color-background-surface` + `shadow-panel`): sculpted matte-obsidian (dark) or matte-ceramic-stone (light) container surface for Cards, grouped Lists and card RadioGroups. A page card is this surface with no border: depth comes from the surface, not from an edge.
- `surface-seat` (`color-background-seat-top` -> `color-background-seat-bottom` + `shadow-seat`): a lifted key: Button `secondary`, the active segment of segmented Tabs, a Toggle that is on. Near white with a hairline in light, a lit gradient in dark.
- `surface-picked` (`color-background-picked-top` -> `color-background-picked-bottom` + `shadow-picked`): the picked row of a panel, such as a RadioGroup card or a selected List row. Flat gray in light, because a white seat would vanish on the white panel; the same gradient as `surface-seat` in dark. Unselected sibling rows stay borderless inside the outer `rounded-shell` panel.
- Fields (Input, Textarea, Select, OTP and pickers) sit on `bg-background-well` with `border-border-strong`, so they read on a page, inside a Card and in a Dialog alike. Focus is `border-focus-ring` with `ring-4 ring-border` and `glow-accent`. Never `ring-accent` on a field; a ring that says "picked" is not a focus ring (rule 24).
- Rails (Switch, Slider, Progress, segmented Tabs) are `bg-background-track shadow-inset`: a recessed, translucent channel. Only the active part (Switch on, Slider range, Progress fill) is `surface-heat-track`. The exception is Slider `variant="inline"`: its fill holds the label, so it is `surface-seat` inside a segmented Tabs list (DESIGN.md rule 32). Never put `shadow-inset` on a card, a field or a floating layer.
- Checkbox is a 20px box in a 24px frame and Radio is a 24px ring with a 10px dot, so the two line up in a row. Use the components; don't redraw either.
- `surface-heat-track` (`color-accent-deep` -> `color-accent-hot`) + `glow-accent` (`shadow-glow-accent`): luminous accent fill gliding inside recessed channels (`bg-background-track shadow-inset` on Switch, Progress and Slider).

### 10. Nested corners are concentric

Checked by: judgment

When one rounded shape sits inside another and the gap between their edges is 8px or less, the outer radius equals the inner radius plus the gap. Otherwise the corners pinch at the inside and look wobbly.

With the `default` radius preset, Werewolf's steps follow proportional concentric jumps (`radius-inner` 6, `radius-item` 14, `radius-element` 14, `radius-container` 20, `radius-page` 28, `radius-shell` 36). Dialog, Sheet and grouped RadioGroup panels are `rounded-shell`:

- `radius-container` inside `radius-page` with an 8px gap (`p-sm`).
- `radius-page` inside `radius-shell` with an 8px gap (`p-sm`, such as a grouped RadioGroup shell around its picked row).
- A panel inside a Dialog or a Sheet: the dialog's `radius-shell` less the gap (rule 27). Never `radius-page` against a `rounded-shell` frame.
- `radius-item` inside `radius-container` on menus and selects (`p-xs` plus a 1px border, see below).
- Segmented Tabs, Progress and Slider: the recessed track uses `p-2xs` plus a 1px border, and the inner segment computes `radius-element` less that inset so corners stay concentric at every preset.

`radius-inner` never goes above 6px. So with the `default`, `round` or `pill` radius, or a px radius above 10px, `radius-inner` inside `radius-element` is not concentric. That is a known exception, and it's accepted. Where the corners must line up exactly, compute the inner radius: `max(outer - gap, 0)`.

A menu, select or combobox list has `p-xs` plus a 1px border, so its rows sit 5px in from the outer edge. Use `rounded-item` (`radius-item`, the container radius minus 6px: the 5px inset plus 1px for optical alignment, never below `radius-inner`) on those rows, not `rounded-inner`.

For any other gap up to 8px, compute the inner radius from the outer one. For gaps over 8px the corners are far enough apart that you just use the next step down. If the outer shape is `rounded-full`, the inner one is `rounded-full` too.

```tsx
// Do: 4px gap, steps line up
<div className="rounded-container p-xs ring-1 ring-border shadow-med bg-background-raised">
  <button className="rounded-element px-md h-element-sm w-full text-left">Rename</button>
</div>
// Do: 8px gap, compute it
<div className="rounded-container p-sm">
  <div className="rounded-[max(calc(var(--radius-container)-var(--spacing-sm)),0px)]">...</div>
</div>
// Avoid: 8px gap with the 4px-gap step
<div className="rounded-container p-sm">
  <div className="rounded-element">...</div>
</div>
```

### 11. Don't put a Card inside a Card

Checked by: judgment

Two panels and two paddings stacked inside each other waste space and blur what is grouped with what. Inside a Card, separate parts with spacing (rule 6), a divider (`border-t border-border`), or a sunken block (`bg-background-sunken rounded-element`). If the inner part really is its own object, the outer one probably shouldn't be a Card.

```tsx
// Do
<Card>
  <CardHeader>...</CardHeader>
  <CardContent className="flex flex-col gap-lg">
    <div className="rounded-element bg-background-sunken px-lg py-md">...</div>
  </CardContent>
</Card>
// Avoid
<Card>
  <CardContent>
    <Card>...</Card>
  </CardContent>
</Card>
```

### 12. Sticky bars are separated by a border

Checked by: judgment

A sticky header, toolbar or footer gets `border-b border-border` (or `border-t` for a footer) against the content scrolling under it. Shadows are reserved for floating layers (rule 9), and a sticky bar is not floating. If content should show through, use `material-thin`, which draws its own edge highlight and goes solid where blur is missing (rule 21).

```tsx
// Do
<header className="sticky top-0 bg-background-page border-b border-border">...</header>
// Avoid
<header className="sticky top-0 bg-background-page shadow-low">...</header>
```
