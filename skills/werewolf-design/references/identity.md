## Identity and detail

### 23. Icons come from one set, logos are real or plain text

Checked by: judgment

Use one icon set for the whole product (the docs and registry use `@tabler/icons-react`), at its default stroke, with `size` on every icon and color from `text-icon-*`. Outline by default; the filled variant only for a selected or on state. Never draw an icon as inline SVG by hand: its weight and size never match the icons beside it, and a hand-drawn glyph is the first sign of generated UI.

A product's logo is its real mark. For another product (a sign-in provider, an integration, a connected account) use `Logo` with its `name`. For a product with no mark, write its name as plain text. A letter in a colored square is not a logo; initials in an `Avatar` are for people and accounts, not products.

```tsx
// Do
<Button variant="secondary"><Logo name="github" size={16} />Continue with GitHub</Button>
<span className="text-sm font-medium text-text-primary">Northwind</span>
// Avoid
<svg viewBox="0 0 16 16"><path d="M2 8l4 4 8-8" /></svg>
<span className="flex size-6 items-center justify-center rounded-inner bg-accent text-text-on-accent">N</span>
```

### 24. Don't ring the thing you want noticed

Checked by: lint WW_SURFACE, judgment

An accent ring or a glow around a featured card reads as a focus or selected state that nobody gave it. A ring means keyboard focus (`focus-visible:focus-ring`; on a field `ring-4 ring-border` with `glow-accent`) or a picked color swatch (`ring-accent`, ColorPicker only), nothing else. A picked card or row fills with `surface-picked` and takes no ring. `glow-accent` belongs to the lit parts of a control (Switch on, Slider range, Radio dot), never to a card. Lift what matters the way the system already does: its position (first, largest), its own surface (`bg-background-raised` beside sunken neighbours), a `Badge`, or the primary Button inside it.

```tsx
// Do
<Card>
  <CardHeader>
    <CardTitle>Team</CardTitle>
    <Badge>Most popular</Badge>
  </CardHeader>
  ...
</Card>
// Avoid
<Card className="ring-2 ring-accent">...</Card>
<Card className="glow-accent">...</Card>
```

### 25. AI features show what the AI does

Checked by: judgment

No sparkles, wands or stars as decoration, and no purple or gradient as the color of "AI". The accent stays the product's accent. Show the work instead: the question as sent, a typing indicator while it thinks, the answer arriving in place with its height, sources and actions after it. A product whose own icon for the feature is a sparkle keeps its icon; a sparkle added to say "this is AI" goes.

```tsx
// Do
<Button variant="secondary"><IconFileText size={16} />Summarize thread</Button>
// Avoid
<Button className="bg-linear-to-r from-violet-500 to-fuchsia-500"><IconSparkles size={16} />Ask AI</Button>
```

### 26. Edges line up or sit a gap apart

Checked by: judgment

Two edges 1 to 3px apart look like an accident: a card that ends just short of the column beside it, an icon a pixel off its text, a badge almost touching a border. Line them up exactly, or move them apart by at least `gap-sm`. Dots, badges and rings sit fully inside their parent's padding, and words never touch the edge of the box they are in.

```tsx
// Do: the Card and the Table share the column's edges
<section className="flex flex-col gap-lg"><Card>...</Card><Table>...</Table></section>
// Avoid: one block inset a hair from its neighbour
<section className="flex flex-col gap-lg"><Card className="mx-0.5">...</Card><Table>...</Table></section>
```
