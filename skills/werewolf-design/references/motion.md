## Motion and state

### 13. Hover and press fade over 160ms

Checked by: lint WW_TRANSITION, WW_MOTION, judgment

Hover, press and focus changes use `duration-fast` (160ms) with `ease-standard`. Only the part that latches (the Switch thumb, the RadioGroup dot) uses `duration-tactile` (320ms) with `ease-tactile`, and only the part that slides (the Tabs indicator, the BottomNav pill, the Progress fill) uses `duration-seat` (380ms) with `ease-seat`. The control around them keeps `duration-fast` for its hover and pressed overlays. On anything with a hover or pressed overlay, use `transition-control`: it fades the colors, the shadow, the press scale and the overlay, which is a gradient layer that a listed `background-color` can't fade. On an element with no overlay, list its color properties. Never `transition-colors` or `transition-all`: they include `outline-color`, so the focus ring would fade in instead of appearing at once. The ring itself is never animated.

```tsx
// Do
<button className="transition-control duration-fast ease-standard hover:overlay-hover active:overlay-pressed motion-safe:active:scale-pressed focus-visible:focus-ring">...</button>
<a className="transition-[color] duration-fast ease-standard hover:text-text-primary focus-visible:focus-ring">...</a>
// Avoid
<a className="transition-colors duration-300 hover:overlay-hover">...</a>
<a className="transition-all hover:overlay-hover">...</a>
<a className="transition-[background-color] hover:overlay-hover">...</a> {/* the overlay still changes in one step */}
```

Respect `prefers-reduced-motion`: color can still change, movement (press scale, slides) goes behind `motion-safe:`.

### 14. Every state change a component makes is visible in motion

Checked by: lint WW_MOTION, judgment

A component is not done until its visible state changes animate. Interactive elements (buttons, toggles, checkboxes, tabs, close buttons) use `transition-control duration-fast ease-standard` (rule 13), and pressable controls add `motion-safe:active:scale-pressed`. Things that arrive (dialogs, sheets, popovers, menus, tooltips, expanding rows, toasts) animate in with `ease-enter`, `duration-medium` (`duration-slow` for dialogs and sheets, `duration-fast` for tooltips), on the Sheet pattern:

```tsx
<div className="transition-[translate,opacity] duration-slow ease-enter starting:opacity-0 motion-safe:starting:-translate-y-full">
```

They leave with `data-[state=closed]:animate-exit-fade`, `-scale`, `-slide-top`, `-slide-right`, `-slide-bottom`, `-slide-left` or `-collapse`: keyframes with `ease-exit`, one step faster than the arrival, and only a fade under reduced motion. A layer that unmounts on close stays in the page only while an animation runs, so a transition can't play its exit.

```tsx
<div className="transition-[translate,opacity] duration-slow ease-enter starting:opacity-0 motion-safe:starting:-translate-y-full data-[state=closed]:animate-exit-slide-top">
```

A popover or menu grows from the side that faces its trigger: `data-[side=bottom]:origin-top data-[side=top]:origin-bottom data-[side=left]:origin-right data-[side=right]:origin-left`. A dialog stays centered. The more often something happens, the less it moves: a command palette opened from the keyboard opens at once, and tooltips that sit together go in a `TooltipGroup` so the next one opens at once.

Static containers (Card, Separator, Badge, Kbd, EmptyState, Metadata, Field) need no motion of their own, but any interactive child they render must carry it. A component whose interactive parts are other components (Pagination uses Button, ToggleGroup uses Toggle, TableSelection uses Checkbox) inherits their motion.

Four more things the motion is judged on:

- **Interrupted, it carries on.** Anything the user can reverse quickly uses a transition, which continues from where it is. Never remount or re-key an element to replay its entrance.
- **Neighbours move with it.** A new row opens its space while it arrives; an icon added beside a label opens its width and gap together; a label that grows carries the button next to it. Nothing beside the change jumps at the end.
- **Text and icons change in place.** Keep the old and the new in one grid cell and cross-fade them, instead of rendering one or the other.
- **Feedback before the result.** The press shows first, then the result. A spinner is turning on its first visible frame.

```tsx
// Do: both marks mounted, one cell, cross-faded
<span className="grid *:col-start-1 *:row-start-1 *:transition-opacity *:duration-fast *:ease-standard">
  <IconCopy size={16} className={cn(copied && "opacity-0")} />
  <IconCheck size={16} className={cn(!copied && "opacity-0")} />
</span>
// Avoid: one swaps for the other in a single frame
{copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
```

### 15. Collapsing content keeps its size

Checked by: judgment

When a section opens or closes, animate the height of a wrapper that clips (`overflow-hidden`), and let the content inside keep its full width and height the whole time. Don't animate the content's padding, font size or scale, and don't let it reflow while the wrapper shrinks; text that rewraps mid-animation looks broken. Use `duration-medium`, `ease-enter` to open and `ease-exit` to close.

```tsx
// Do: the wrapper animates, the content stays the same size
<div className="grid transition-[grid-template-rows] duration-medium ease-enter data-[state=closed]:grid-rows-[0fr] data-[state=open]:grid-rows-[1fr]">
  <div className="overflow-hidden"><div className="pt-md">...</div></div>
</div>
// Avoid: padding and content shrink together
<div className="transition-all data-[state=closed]:h-0 data-[state=closed]:py-0">...</div>
```

### 16. Dialogs stay mounted and use `open`

Checked by: judgment

Render the Dialog all the time and show or hide it with `open` and `onOpenChange`. Mounting it only when it should show skips the exit animation and can lose track of where focus should go back when it closes.

```tsx
// Do
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent>...</DialogContent>
</Dialog>
// Avoid
{open && (
  <Dialog open onOpenChange={setOpen}>
    <DialogContent>...</DialogContent>
  </Dialog>
)}
```
