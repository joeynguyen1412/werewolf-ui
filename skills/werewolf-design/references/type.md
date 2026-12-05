## Type

### 1. Content text is 14px

Checked by: judgment

Body copy, input values, table cells and `md` (default) and `lg` controls use 14px: `text-body` for paragraphs, `text-sm` inside controls. 14px is the size the whole scale is tuned around, and mixing 14 and 15 or 16 in the same block looks like a mistake, not a hierarchy.

- 14px (`text-sm`) is for secondary text next to a primary line: descriptions, helper and error text, `sm` controls.
- 12px (`text-xs`) is for badges, tokens, captions and timestamps.
- 16px and up (`text-md`, `text-heading-*`) is for headings and `xl` controls only.
- Hero metrics and countdown numerals use the `text-display` role (40px, light 300, 44px leading) with `tracking-display` and `tabular-nums`.

```tsx
// Do
<p className="text-body text-text-primary">Your trial ends in 12 days.</p>
// Avoid: body copy at 16px to "make it readable"
<p className="text-md text-text-primary">Your trial ends in 12 days.</p>
```

### 2. Headings use sentence case

Checked by: judgment

Capitalize only the first word and proper nouns. Product and feature names keep the casing their owner uses. Title Case and `uppercase` make headings slower to read and louder than the content under them.

```tsx
// Do
<h2 className="text-heading-3">Billing history</h2>
// Avoid
<h2 className="text-heading-3">Billing History</h2>
<h2 className="text-heading-3 uppercase">Billing history</h2>
```

### 3. Letter spacing comes from the role

Checked by: judgment

Never write `letter-spacing` in CSS, and add no `tracking-*` class of your own: components already set their tracking role. The one you write is `tracking-display` next to `text-display`. Geist and JetBrains Mono are spaced for the sizes in the scale; tightening or loosening them by hand is how generated UI starts to look generated.

```tsx
// Do
<span className="text-xs font-medium text-text-secondary">Last 30 days</span>
// Avoid
<span className="text-xs font-medium tracking-wide uppercase text-text-secondary">Last 30 days</span>
```

### 4. No bold

Checked by: lint WW_CLASS_REMOVED, judgment

The scale has regular (400), medium (500) and semibold (600). There is no 700, and `font-bold` does nothing in a Werewolf project.

- Headings: the weight comes with the role (`text-heading-1` to `-3` set it). Don't add a weight class on top.
- Emphasis inside text, labels, button text: `font-medium`.
- `font-semibold` only when medium can't separate a label from medium text right next to it.

```tsx
// Do
<p className="text-body">Payment failed. <span className="font-medium">Update your card</span> to keep access.</p>
// Avoid
<p className="text-body">Payment failed. <b>Update your card</b> to keep access.</p>
```

### 5. Inline code is 0.9em

Checked by: judgment

Mono text sitting inside a sans sentence looks bigger than the words around it at the same size. Use `code-inline`: it sets the mono family at `0.9em`, so it follows whatever size the sentence is.

```tsx
// Do
<p className="text-body">Run <code className="code-inline">npm run build</code> again.</p>
// Avoid
<p className="text-body">Run <code className="font-mono">npm run build</code> again.</p>
```
