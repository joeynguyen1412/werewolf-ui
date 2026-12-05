## Glass

### 21. Glass only on floating layers, two at most

Checked by: lint WW_GLASS, judgment

Glass is one class per level: `material-thin` for bars (header, nav bar), `material-thick` for sheets, popovers, dialogs and menus, `material-chrome` for tactile liquid-glass pills and buttons (BottomNav capsule, Button `variant="glass"`), `material-refract` for fixed-size refractive surfaces, and `material-clear` for see-through showcase glass over Werewolf colors (a floating tab bar or hero card over an effect or hue fills). The class draws the fill, the blur, the border or rim, and the solid fallbacks; never build glass from `bg-*`, `backdrop-blur-*` and an alpha color yourself. Its fill is just opaque enough for `text-text-primary` and `text-text-secondary` to keep 4.5:1 over anything behind it, so use only those two for text on glass. Two levels are exceptions. `material-clear` is solved only over Werewolf colors, so it takes `text-text-primary` and icons only, and never sits on photos, video or user content. `material-chrome` is a fixed veil that keeps contrast only over the system's own surfaces (page, surface, raised, sunken): when photos, video or user content scroll under a BottomNav, set `material="thin"`.

- At most two glass layers visible on a screen at once. No glass on glass beyond that, so a menu over a glass sheet is the limit.
- Only floating, overlay, and tactile chrome layers. Never the page background, never a page Card (Card `variant="glass"` is a floating card over an effect or hue backdrop), never inside a long scrolling list or on list rows.
- `material-chrome`, `material-refract`, and `material-clear` optics are mounted by `enableMaterialRefraction()`, `refractMaterial(element)`, or `observeMaterialRefraction()` from the `material` registry item: every browser gets the lit rim and inner glow, matched to the corner shape, and Chromium browsers add a curved bezel refraction with color dispersion. Without one of them, Button and Card `variant="glass"` stay flat frosted glass. Under `prefers-contrast: more` every glass level turns solid. Keep refraction on elements whose size rarely changes; anything that reflows freely uses `material-thick`. Before a component uses refraction, check scrolling and animation by hand on an older iPhone and on a low-end Android phone.
- Under reduced motion, no animated highlight: anything that moves a highlight goes behind `motion-safe:`.

```tsx
// Do
<SheetContent className="material-thick ring-1 ring-border shadow-high">...</SheetContent>
<header className="sticky top-0 material-thin">...</header>
// Avoid
<div className="bg-background-raised/60 backdrop-blur-lg">...</div>
<li className="material-thin">...</li>
```
