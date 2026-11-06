## Glass

### 21. Glass only on floating layers, two at most

Checked by: judgment

Glass is one class per level: `material-thin` for bars (header, nav bar, tab bar), `material-thick` for sheets, popovers, dialogs and menus, `material-refract` for fixed-size elements only (tab bar, floating action button, nav bar), `material-clear` for see-through showcase glass over Werewolf colors (a floating tab bar or hero card over an effect or hue fills). The class draws the fill, the blur, a 1px border around it, and the solid fallbacks; never build glass from `bg-*`, `backdrop-blur-*` and an alpha color yourself. Its fill is just opaque enough for `text-text-primary` and `text-text-secondary` to keep 4.5:1 over anything behind it, so use only those two for text on glass. `material-clear` is the exception: it is solved only over Werewolf colors, so it takes `text-text-primary` and icons only, and never sits on photos, video or user content.

- At most two glass layers visible on a screen at once. No glass on glass beyond that, so a menu over a glass sheet is the limit.
- Only floating and overlay layers. Never the page background, never a Card, never inside a long scrolling list or on list rows.
- `material-refract` only on an element whose size and corner radius never change. Anything that resizes, reflows with its content or animates its size uses `material-thick`. Refraction draws only in Chromium-based browsers, after `enableMaterialRefraction()` from the `material` registry item marks the root and `refractMaterial(element)` builds the element's map (call it in an effect and return its cleanup); everywhere else the level keeps its blur without displacement. Before a component uses it, check scrolling and animation by hand on an older iPhone and on a low-end Android phone.
- Under reduced motion, no animated highlight: anything that moves a highlight goes behind `motion-safe:`.

```tsx
// Do
<SheetContent className="material-thick ring-1 ring-border shadow-high">...</SheetContent>
<header className="sticky top-0 material-thin">...</header>
// Avoid
<div className="bg-background-raised/60 backdrop-blur-lg">...</div>
<li className="material-thin">...</li>
```
