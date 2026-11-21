## Surfaces

### 9. A layer with a shadow gets a ring, not a border

Checked by: judgment

Floating layers (menus, popovers, dialogs, toasts) use `ring-1 ring-border` for their edge. A ring is drawn with the shadow, outside the layout, so the edge stays sharp and the layer's size doesn't change. Cards that sit on the page have no shadow and keep `border border-border`.

```tsx
// Do
<div className="rounded-container bg-background-raised ring-1 ring-border shadow-med">...</div>
// Avoid
<div className="rounded-container bg-background-raised border border-border shadow-med">...</div>
```

Glass layers follow the same rule: `material-thick` with `ring-1 ring-border` and a `shadow-*` (rule 21).

In dark mode the `shadow-*` tokens already carry the layer's edge: a darker shadow plus a 1px light line inside the top edge. Put the layer on `bg-background-raised` and use the shadow class; don't add a highlight of your own (no light `border-t`, no `inset-shadow-*`, no extra ring), or the edge shows twice. A layer that draws its own edge highlight sets `--werewolf-shadow-edge: 0 0 #0000` to drop the built-in one; the `material-*` classes already do.

The glossy Button variants (`glossy`, `destructive-glossy`) are the one control with a shadow, and they draw their own edges. Use the variant; don't build a raised control out of `shadow-*` classes and gradients.

### 10. Nested corners are concentric

Checked by: judgment

When one rounded shape sits inside another and the gap between their edges is 8px or less, the outer radius equals the inner radius plus the gap. Otherwise the corners pinch at the inside and look wobbly.

With the `default` radius, Werewolf's element, container and page steps are 4px apart (`radius-element`, `radius-container`, `radius-page`), so those steps are concentric exactly when the gap is 4px (`p-xs`):

- `radius-container` inside `radius-page` with a 4px gap (a well in a dialog).
- `radius-element` inside `radius-container` with a 4px gap (a menu item in a menu).
- Segmented Tabs: the track keeps a 2px gap so the segment fits a 28px `sm` track, and the segment's corner is `radius-element` less that gap and the border, so it stays concentric at every preset.

`radius-inner` never goes above 6px. So with the `default`, `round` or `pill` radius, or a px radius above 10px, `radius-inner` inside `radius-element` is not concentric. That is a known exception, and it's accepted. Where the corners must line up exactly, compute the inner radius: `max(outer - gap, 0)`.

A menu, select or combobox list has `p-xs` plus a 1px border, so its rows sit 5px in from the outer edge. Use `rounded-item` (`radius-item`, the container radius minus 5px) on those rows, not `rounded-inner`.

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

Two borders and two paddings stacked inside each other waste space and blur what is grouped with what. Inside a Card, separate parts with spacing (rule 6), a divider (`border-t border-border`), or a sunken block (`bg-background-sunken rounded-element`). If the inner part really is its own object, the outer one probably shouldn't be a Card.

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
