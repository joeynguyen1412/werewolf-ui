## Size

### 17. Element sizes come from twelve classes

Checked by: lint WW_SIZE, judgment

Control heights, widths and square slots such as icon buttons come from exactly these 12 classes, so they line up with Button and Input of the same size. Components take the same steps as their `size` prop: `sm`, `md` (the default), `lg`, `xl`. Touch (`pointer: coarse`) moves `md`, `lg` and `xl` up the ladder; `sm` keeps its look.

| Step | Height | Width | Width and height | Mouse | Touch (`pointer: coarse`) |
| --- | --- | --- | --- | --- | --- |
| sm | `h-element-sm` | `w-element-sm` | `size-element-sm` | 28px | 28px, hit area via `size-target-min` |
| md | `h-element-md` | `w-element-md` | `size-element-md` | 32px | 36px |
| lg | `h-element-lg` | `w-element-lg` | `size-element-lg` | 36px | 44px |
| xl | `h-element-xl` | `w-element-xl` | `size-element-xl` | 44px | 48px |

Not valid: no `-xs` element size (`sm` is the smallest control), no `h-sm`, `w-sm` or `h-md` shorthand. Use these classes.

Each step brings its own text and icon size: `sm` 14px text (`text-sm`) with 16px icons, `md` and `lg` 14px (`text-sm`) with 16px icons, `xl` 16px (`text-md`) with 20px icons. Use `sm` for toolbars, tables and dense menus, `md` everywhere else by default (props panels included: `sm` keeps its small look on a phone), `lg` for roomy forms and settings, `xl` for the primary action and touch-first screens. Dense or roomy UI is not a global setting: pick the step per region, and keep one step per region. Two neighbouring steps in one row (an `md` Input next to an `lg` Button) differ by only 4px with a mouse and look like a mistake.

Controls shorter than 44px on touch (`sm`, `md`, checkboxes, icon buttons) keep their look and extend their hit area to `size-target-min`. Inputs and textareas can't: on touch, Input `sm` is 28px and `md` is 36px. On touch-first screens use Input `lg` or `xl`, or wrap the field in a padded `<label>`.

```tsx
// Do: one step for the whole row
<div className="flex gap-sm">
  <Input size="lg" aria-label="Email" />
  <Button size="lg">Subscribe</Button>
</div>
// Avoid: neighbouring steps side by side
<div className="flex gap-sm">
  <Input aria-label="Email" />
  <Button size="lg">Subscribe</Button>
</div>
```

## Loading

### 18. Never blank content while the next content loads

Checked by: judgment

When the user changes page, tab, filter or page of a table, keep what is on screen until the next content is ready. Make the change in a transition (`useTransition`) and mark the region pending: `pending` on `TabsContent` and `Table` dims it to `opacity-pending` and sets `aria-busy`. Show a Skeleton only when there is nothing to keep (the first load), only after about 150ms, and for at least 300ms once shown (`useSkeletonDelay`), so it never flashes. Shape the skeleton like the content: text lines at the same font size (each line is `h-lh` tall), controls at the same `size` (`shape="control"`), the same corners. Wrap it in `SkeletonGroup`, which sets `aria-busy` and says "Loading" in a polite status. The pulse runs on `duration-loop` and stops under reduced motion.

```tsx
// Do
const [isPending, startTransition] = useTransition()
<Tabs value={tab} onValueChange={(next) => startTransition(() => setTab(next))}>
  <TabsContent value={tab} pending={isPending}>...</TabsContent>
</Tabs>
// Avoid
{isLoading ? <Spinner /> : <TabsContent value={tab}>...</TabsContent>}
```

### 19. Images keep their space and fade in

Checked by: judgment

Reserve an image's space before it loads (`ratio`, an aspect class or a height), show a small blurred version of it at once, and fade the full image in over it when it has loaded. Use `Image` with `placeholderSrc`: a data URL of a few hundred bytes made when the image is added, so it needs no request. In a Next.js app, `next/image` with `placeholder="blur"` does the same for static images. No fade under reduced motion.

```tsx
// Do
<Image src={post.cover} placeholderSrc={post.coverBlur} alt={post.coverAlt} ratio="16 / 9" />
// Avoid
<img src={post.cover} alt={post.coverAlt} />
```

## Opacity

### 20. Opacity comes from three role tokens

Checked by: lint WW_OPACITY, judgment

There is no opacity scale. Use one of three tokens, by what the dim is for: `opacity-pending` on content kept on screen while the next content loads (`pending` on `TabsContent` and `Table` already applies it), `opacity-disabled` on non-text content in a disabled control whose color no token sets (a color swatch, an image, a photo avatar), `opacity-subtle` on decorative imagery that should recede. Never write another step (`opacity-50`, `opacity-[.7]`) or an alpha on a color class (`text-text-primary/60`, `bg-accent/50`). Fading something in or out goes between `opacity-0` and `opacity-100`; that hides or shows it, it doesn't dim it.

Never use opacity to make text lighter. Secondary text uses `text-text-secondary` (hints and metadata `text-text-tertiary`), which are solved to keep their contrast on every background; text at an opacity takes whatever is behind it and has no checked contrast. Disabled labels and icons use `text-text-disabled` and `text-icon-disabled`, not `opacity-disabled`.

```tsx
// Do
<p className="text-sm text-text-secondary">Updated 5 minutes ago</p>
<span className="size-4 rounded-inner opacity-disabled" style={{ background: value }} />
// Avoid
<p className="text-sm text-text-primary opacity-60">Updated 5 minutes ago</p>
<button disabled className="disabled:opacity-50">Save</button>
```
