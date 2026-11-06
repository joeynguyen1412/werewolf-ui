## Spacing and alignment

### 6. Related things sit closer than unrelated things

Checked by: judgment

A title and its description are one unit, so the gap between them is smaller than the gap to the next unit. If every gap is the same, the reader can't tell what belongs to what.

- Title to description, label to field, label to helper text: `gap-xs` or `gap-sm`.
- Field to field, header to body inside a card or dialog: `gap-lg`.
- Group to group: `gap-xl`. Section to section: `gap-2xl` or more.

The inner gap must always be at least one step smaller than the gap outside it.

```tsx
// Do
<div className="flex flex-col gap-lg">
  <div className="flex flex-col gap-xs">
    <h3 className="text-heading-3">Webhooks</h3>
    <p className="text-sm text-text-secondary">Send events to your server.</p>
  </div>
  <Button>Add endpoint</Button>
</div>
// Avoid: one gap for everything
<div className="flex flex-col gap-md">
  <h3 className="text-heading-3">Webhooks</h3>
  <p className="text-sm text-text-secondary">Send events to your server.</p>
  <Button>Add endpoint</Button>
</div>
```

### 7. Vertical padding around text is one step smaller

Checked by: judgment

Line height already adds space above and below the letters, so equal padding on all sides looks taller than it is wide. Around text, use one spacing step less on top and bottom than on the sides. Fixed-height controls (`h-element-*`) already handle this; the rule is for blocks you pad yourself: banners, callouts, list rows, table cells.

```tsx
// Do
<div className="rounded-element bg-background-sunken px-lg py-md text-body">Changes are saved automatically.</div>
// Avoid
<div className="rounded-element bg-background-sunken p-lg text-body">Changes are saved automatically.</div>
```

### 8. Icons line up with the first line of text

Checked by: judgment

An icon next to text that can wrap goes in a box exactly one line tall, so it centers on the first line and stays there when the text wraps. Centering it on the whole block makes it drift to the middle of a paragraph. Use the icon size that matches the text (12px with `text-xs`, 16px with `text-sm`, 20px with `text-md` and up) and `color-icon-*` for its color.

```tsx
// Do
<div className="flex gap-sm text-body">
  <span className="flex h-[1lh] shrink-0 items-center">
    <IconInfoCircle size={16} className="text-icon-secondary" aria-hidden />
  </span>
  <p>Keys can't be viewed again after you close this dialog.</p>
</div>
// Avoid
<div className="flex items-center gap-sm text-body">
  <IconInfoCircle size={16} className="text-icon-secondary" aria-hidden />
  <p>Keys can't be viewed again after you close this dialog.</p>
</div>
```
