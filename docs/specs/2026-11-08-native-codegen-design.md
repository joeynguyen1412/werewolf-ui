# Native components generated from specs: design

Date: 2026-11-08. Status: design proposed; Joey answered all eight open questions on 2026-11-08 (see [Decisions on the open questions](#decisions-on-the-open-questions-joey-2026-11-08)); pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `c033d3c`. Implementation plan: [docs/plans/2026-11-08-native-codegen-plan.md](../plans/2026-11-08-native-codegen-plan.md).

## Goal

A designer or engineer who builds an iOS or Android app with an AI coding agent gets the same Werewolf components they get on the web, as SwiftUI and Jetpack Compose source, from the same neutral JSON specs. One spec change reaches web docs, React, Swift and Kotlin.

This reverses the line "native components generated from specs are v2" (AGENTS.md, DECISIONS.md first lines). Joey decided on 2026-11-08 to start it now, staged in phases, with Button, Switch, Input and Badge as the pilot. The plan carries the dated `docs/DECISIONS.md` entry.

## Decisions already made (not reopened here)

- Architecture: code generation from `components/*.spec.json`. Not handwritten native components, not a theme-runtime-only offering.
- Pilot components: Button, Switch, Input, Badge.
- Native touch sizes: `size-element-sm` 28, `md` 36, `lg` 44, `xl` 48, `size-target-min` 44, `font-size-input` 16 (E1, 2026-10-13). The Swift and Kotlin token files already carry these values for both modes.

## Non-goals for this work

- Handwritten native components, SwiftUI or Compose previews as a design source of truth, or a Figma pipeline.
- Dynamic accent at runtime (see Theme runtime).
- macOS, watchOS, tvOS, Compose Multiplatform desktop and web targets. The first targets are iPhone and iPad (SwiftUI) and Android phones and tablets (Compose).
- React Native, Flutter, Kotlin Multiplatform shared UI.
- A native icon pack. Icons are passed in by the caller; the few glyphs a component draws itself come from an overridable icon set (see Fonts and icons).
- Lint rules for Swift and Kotlin source.

## What is true today

- 77 component specs in `components/*.spec.json`, one per registry component, all `draft`. `components/spec.schema.json` is their JSON Schema (draft 2020-12, `additionalProperties: false` at the top level).
- `apps/docs/lib/spec.ts` is the only code that reads the binding tree. `bindingsFor(spec, selection)` flattens `tokens` to `{ scope, state, part, property, token, className }`, and `apps/docs/test/button.test.tsx` checks that every binding appears as a Tailwind class on the React component. The spec is a description verified against the TSX, not the source the TSX is built from.
- `packages/tokens/src/write.mjs` emits Swift (`WerewolfDark`, `WerewolfLight` enums of `static let`) and Kotlin (`object WerewolfDark` of `val`) for colors, dimensions, font weights, numbers, durations and font family names. It skips shadows and cubic beziers (`default:` branch of `nativeLines`) and web-only tokens (`isWebOnly`: z-index, safe area). Touch values override the mouse values for both platforms (`theme.touch`).
- `npx werewolf-ui tokens build --platform ios|android --out <dir>` writes those files. `docs/cli.md` says "No native components exist."
- The CLI project model (`packages/cli/src/project.mjs`) requires a `package.json` in the selected app, a styling framework and a CSS file. A SwiftPM or Gradle project has none of these.
- The prop schema already has `platforms` (`web`, `ios`, `android`). Six specs use it, all with `["web"]` (for example `asChild`, `type`).
- DESIGN.md says shadows and easing are web only in v1, and that an overlay blend helper for SwiftUI and Compose is planned, not built.

## Spec audit: what is platform-neutral

The audit read all 77 specs, the schema, and the four pilots in full. Counts come from a script over `components/*.spec.json` (the script ships as plan task 0.2, so the numbers are reproducible).

| Spec field | Verdict | Evidence and consequence |
| --- | --- | --- |
| `name`, `title`, `description`, `status`, `guidelines` | Neutral | Used as is. |
| `props` (`type`, `values`, `default`, `required`, `description`) | Mostly neutral | Enum, boolean, string and number map directly. `node` maps to a view slot. `function` has no signature: `onCheckedChange` does not say it receives a boolean. `object` needs `tsType`, which is TypeScript. Gap: add typed parameters. |
| `props.platforms` | Neutral, underused | Only `["web"]` appears. Native-only props (keyboard type, press handler) have no representation. |
| Events inherited from the DOM element | Gap | Button has no `onClick`, Input has no `onChange` or `value`, because React forwards `button` and `input` props. A native generator has nothing to read. |
| `slots` | Neutral | Maps to a content closure. |
| `states` list | Mostly neutral | `hover` does not exist on touch. `focus-visible` exists only with a hardware keyboard or switch control. Needs a per-platform state table (below). |
| `stateAttributes` | Web only | `data-*` selectors. Ignored by the generator. |
| `element` | Web only | An HTML tag name. |
| `a11y.role` | Partly neutral | ARIA role names (`button`, `switch`, `textbox`, `generic`). Maps to native roles through a fixed table. |
| `a11y.keyboard` | Web only in practice | `Tab`, `Enter, Space` rows. Native focus and activation are provided by the platform control. Kept for docs, not generated. |
| `a11y.notes` | Prose | Mixed: some are neutral rules (`loading` sets busy, disabled leaves focus order), some are web (`type="button"`, `asChild`). |
| `anatomy` | Names neutral, text web-shaped | Part names are reused by `tokens`. Prose has Tailwind and CSS in it ("h-6 on the numeric size scale", "Transparent ::before", "interpolate-size"). Not machine-readable: there is no tree, order or conditional visibility. Gap: add `structure`. |
| `tokens.base`, `variants`, `states`, `variantStates`, `compoundVariants` | Neutral shape, CSS vocabulary | The token names are Werewolf aliases and are neutral. The 48 distinct property keys are CSS-like (`box-shadow`, `outline-offset`, `transition-timing-function`, `ring-color`). They need a closed, role-based vocabulary. |
| Property key `overlay` | Neutral | "Layer this token over the part's fill" already says what it means. |
| Property keys `gloss-highlight`, `gloss-shade`, `scrollbar-color`, `filter-blur`, `z-index`, `ring-offset-color`, `animation-duration` | Web only or unresolved | 2, 2, 1, 1, 4, 10, 2 uses. Generator skips or defers (see Binding roles). |
| `hitArea` as a part with `min-height`, `min-width` | Neutral intent, CSS expression | Native states the rule as a minimum touch target frame. |
| Computed geometry | Gap | The Switch track height is `size-element / 2 + 2 * border-width` and the thumb offset is a longer `calc`, living only in `switch.tsx`. The spec states them in prose. Badge `sm` is 20px and `md` 24px in `badge.tsx` (`h-5`, `h-6`), the spec has no size variant at all and no height token, and `sm` padding is `px-xs` in the code against `spacing-sm` in the spec. The spec has drifted from the code, which proves it cannot be a generation source today. |
| `examples[].code` | Web only | TSX. A native example needs Swift and Kotlin text. |
| Behavior | Gap | Switch toggles on press and can be controlled or uncontrolled; Input clears, reveals a password, shows a loading mark; Button swaps its label while loading. Only prose and props describe them. |
| Motion | Derivable | `transition-duration` and `transition-timing-function` on a part name the token for the animation of that part's state changes. Enough for the pilots. The reduced-motion rule is in `a11y.notes` as prose. |

Result: tokens, props, slots and the state vocabulary are the neutral core. Structure, computed geometry, behavior, event signatures and native accessibility are missing. The native layer adds those, and nothing else, and leaves the 77 specs valid.

## Neutral layer: schema changes

All additions are optional. The 77 existing specs keep validating unchanged. A component is generated for a platform only when it carries `native` (below) and passes the completeness checks.

### 1. Binding roles (new file `components/binding-properties.json`)

A closed table from each of the 48 existing property keys to a role, so the vocabulary is a reviewed contract rather than whatever strings the specs happen to hold. A new key in any spec fails a test until it is added here.

```json
{
  "background-color": { "role": "fill" },
  "color": { "role": "foreground" },
  "border-color": { "role": "stroke" },
  "border-width": { "role": "strokeWidth" },
  "border-radius": { "role": "corner" },
  "height": { "role": "size" },
  "min-height": { "role": "minSize" },
  "padding-inline": { "role": "inset" },
  "gap": { "role": "gap" },
  "font-size": { "role": "type" },
  "box-shadow": { "role": "elevation" },
  "overlay": { "role": "overlay" },
  "scale": { "role": "scale" },
  "outline-color": { "role": "focusRing" },
  "transition-duration": { "role": "motion" },
  "gloss-highlight": { "role": "gloss", "native": "deferred" },
  "z-index": { "role": "stacking", "native": "skip" }
}
```

(Abbreviated; the real file lists all 48.) Each role has one emitter per platform. `native: "skip"` means the key is web only and ignored. `native: "deferred"` means the component is not generated for that variant yet and the generator says so (gloss on `glossy`, `destructive-glossy`). The web side keeps reading the same keys, so nothing in `apps/docs` changes meaning.

### 2. `structure`: a tree of parts

`anatomy` stays as prose for the docs. `structure` is the machine-readable twin, and a test requires its part names to equal the `anatomy` keys that are rendered parts.

```json
"structure": {
  "root": {
    "kind": "box", "axis": "horizontal", "align": "center", "justify": "center",
    "children": [
      { "part": "icon", "kind": "slot", "slot": "leadingIcon", "when": "leadingIcon" },
      { "part": "label", "kind": "text", "slot": "label" },
      { "part": "icon", "kind": "slot", "slot": "trailingIcon", "when": "trailingIcon" }
    ]
  }
}
```

Closed set of `kind`: `box`, `text`, `slot`, `shape` (`rect`, `circle`), `field` (single-line text input), `spinner` (renders the Spinner component), `divider`. `when` is a prop name (truthy) or `prop=value`. A part may appear more than once (leading and trailing icon). `hitArea` is not a node; it is a rule (see Touch and hit area).

### 3. Expressions for computed geometry

A binding value is a token name, or an object `{ "expr": "..." }`. The grammar is numbers, token names, `+ - * /` and parentheses, with `${prop}` replaced by the current value of an enum prop. The generator turns it into Swift and Kotlin arithmetic over the token constants; a unit test evaluates it against the resolved token values and compares with the web `calc()` string in the TSX.

In `switch.spec.json`, under `tokens.base.root`:

```json
"height": { "expr": "size-element-${size} / 2 + 2 * border-width" }
```

`apps/docs/lib/spec.ts` treats an `expr` binding as "not a class" and skips it in the class check; a dedicated test covers it instead. Raw numbers are never allowed in bindings. The heights that today come from the numeric scale with no token (Badge 20 and 24px, Kbd 16 and 20px, Token 20px) get public tokens first (see [New tokens: inline sizes](#new-tokens-inline-sizes)), so every geometry value in a spec is a token or an expression over tokens.

### 4. `params` for functions, native props, and events

```json
"onCheckedChange": { "type": "function", "params": [{ "name": "checked", "type": "boolean" }], "description": "..." }
"onPress":         { "type": "function", "platforms": ["ios", "android"], "description": "Called when the button is pressed." }
"keyboard":        { "type": "enum", "values": ["default", "email", "number", "phone", "url"], "platforms": ["ios", "android"], "default": "default", "description": "..." }
```

Param types are `boolean`, `string`, `number` or a prop name for enums. The three web-only equivalents (`type` on Input, `onClick` inherited from the DOM) stay as they are. Pilot specs gain the missing events (`onPress`, `value` and `onValueChange` for Input).

### 5. `behavior`

A short, closed vocabulary, enough for the pilots and the first rollout wave:

```json
"behavior": {
  "toggle": { "prop": "checked", "default": "defaultChecked", "event": "onCheckedChange", "on": "press" },
  "busy": { "when": "loading", "blocksPress": true, "keepsFocus": true },
  "clear": { "when": "clearable", "part": "groupButton" },
  "reveal": { "when": "showPasswordToggle", "prop": "secure" }
}
```

Each key is a named behavior with a fixed generator template. An unknown key fails the schema. Behaviors the template library cannot express are `native.deferred` props, not silent omissions.

### 6. `native` block

```json
"native": {
  "status": { "ios": "pilot", "android": "pilot" },
  "deferred": { "variant": ["glossy", "destructive-glossy"], "props": ["asChild", "type"] },
  "a11y": {
    "ios": { "traits": ["isButton"], "label": "label", "hint": null },
    "android": { "role": "Button" }
  },
  "examples": [
    { "title": "Default", "swift": "WerewolfButton(\"Save\") { save() }", "kotlin": "WerewolfButton(onClick = { save() }) { Text(\"Save\") }" }
  ]
}
```

`status` per platform uses the existing `draft` / `stable` lifecycle plus `pilot`. `deferred` lists variants and props left out of generation, so the docs can say what is missing instead of a reader finding out. `examples` replace TSX on native pages; a test checks that every named parameter exists in `props`. `a11y` overrides the default mapping from the ARIA role (below) when a component needs it.

### 7. Completeness checks (new, in `packages/core`)

For each component with `native`, before generation: every enum value used in `tokens` exists in `props`; every part bound in `tokens` appears in `structure`; every rendered state has a native source in the state table; every `expr` token exists; no binding key is `native: "skip"` without a reason; every prop is generated or listed in `native.deferred`. These are the guard that prevents the Badge drift from happening again.

## Architecture

```
components/*.spec.json  ──┐
components/binding-properties.json
tokens/alias.json, seed ──┴─►  packages/core/src/native/
                                  resolve.mjs   spec -> IR (pure, no I/O)
                                  expr.mjs      expression parser and evaluator
                                  mapping/      roles, states, a11y, naming
                                  swift/emit.mjs, kotlin/emit.mjs
                                  runtime/ios/*, runtime/android/*   static theme and helper files
                                          │
                                          ▼
                       { path, content }[] per platform (same shape as renderTokens)
                                          │
        build:native ─► packages/core/data/native (bundled in the CLI like the web catalog)
        CLI add --platform ─► app's native source folder
```

### Generator interface

Same style as the existing core: a factory over loaded assets, pure functions, results as `{ path, content }[]`.

```js
const native = core.native;
native.list({ platform: 'ios' });
native.resolve({ name: 'button' });
native.generate({ name: 'button', platform: 'ios' });
native.runtime({ platform: 'ios' });
```

- `resolve` returns the IR: props, parts, and for every `(variant, size, state)` combination a list of `{ part, role, token | expr }`, with token values read from the built token JSON (touch values for sizes). The IR is the thing tests inspect.
- `generate` returns `{ files: [{ path, content }], warnings, deferred }`. It never writes. It throws `WW_NATIVE_SPEC` when completeness checks fail.
- `runtime` returns the handwritten theme and helper files (`WerewolfTheme` and `WerewolfModifiers` for each platform). The seed-dependent `WerewolfTokens` file comes from the token build, not from here.
- No Node I/O, no randomness, no dates. Output is byte-stable for a given spec, token set and generator version (header carries the generator version and the spec file name, not a timestamp).

### Output shape (examples, not final names)

SwiftUI: one file per component, `WerewolfButton.swift`. A public `View` struct with a `ButtonStyle` underneath so press state comes from the system.

```swift
public enum WerewolfButtonVariant { case solid, secondary, soft, ghost, link, destructive, destructiveSoft }

public struct WerewolfButton<Label: View>: View {
    public init(variant: WerewolfButtonVariant = .solid, size: WerewolfSize = .md,
                fullWidth: Bool = false, loading: Bool = false,
                action: @escaping () -> Void, @ViewBuilder label: () -> Label)
}
```

Compose: one file per component, a `@Composable` function with a `Modifier` parameter first after required ones, and slots as `@Composable` lambdas.

```kotlin
@Composable
fun WerewolfButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: WerewolfButtonVariant = WerewolfButtonVariant.Solid,
    size: WerewolfSize = WerewolfSize.Md,
    enabled: Boolean = true,
    loading: Boolean = false,
    fullWidth: Boolean = false,
    leadingIcon: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit,
)
```

Naming rules (fixed table in `mapping/naming.mjs`, applied to all components): prop names stay camelCase; enum values become `PascalCase` cases on Kotlin and `camelCase` on Swift; `disabled` is the SwiftUI `.disabled(_:)` environment and `enabled` (inverted) on Compose; `onPress` is `action` on SwiftUI and `onClick` on Compose; the `Werewolf` prefix is on every public type. Token references keep the exact token name in camelCase (`color-accent` is `t.colorAccent`), so a token name and its generated reference stay greppable both ways. One platform exception, matching the generated token files: duration tokens carry an `Ms` suffix as `Int` on Kotlin (`t.durationFastMs`), while Swift keeps `t.durationFast` as `TimeInterval`. A test compares every reference with the rendered token files.

## Theme runtime (phase 0)

A small hand-written, versioned runtime, not generated from specs. It is the only handwritten native code.

Token files today are static enums per mode. Components must not pick a mode, so the runtime has two halves:

- Generated by the token build (one more file per platform, task 0.8): Swift `WerewolfTokens.swift` with `public struct WerewolfTokens` (every color as `Color`, every dimension as `CGFloat`, durations as `TimeInterval`, easing and shadow as small value types) and `WerewolfTokens.light` and `.dark` built from the existing `WerewolfLight` and `WerewolfDark`; Kotlin `WerewolfTokens.kt` with `class WerewolfTokens` and `light` and `dark` instances. These carry the seed, so they are rebuilt by `npx werewolf-ui theme` and `tokens build`.
- Handwritten, seed-independent (tasks 0.9 and 0.10): Swift `WerewolfTheme.swift` with an `EnvironmentKey`, a `View.werewolfTheme(_:)` modifier and `WerewolfRoot { }` that follows `@Environment(\.colorScheme)` and the `werewolf.json` `colorMode`; Kotlin `WerewolfTheme.kt` with `LocalWerewolf` (a `staticCompositionLocalOf`), `LocalWerewolfContentColor` and `WerewolfTheme(darkTheme: Boolean = isSystemInDarkTheme(), content)`. Plus `WerewolfModifiers` on both platforms.
- In the theme: the font resolver and the replaceable `WerewolfIcons` set (see Fonts and icons).
- In `WerewolfModifiers`: a reduce-motion reader (Swift `WerewolfMotion.reduced` over `accessibilityReduceMotion`; Kotlin `rememberReduceMotion()` over the animator duration scale), the overlay compositing helper (the planned "overlay blend helper"), the focus-ring modifier, and the minimum-target modifier `werewolfHitArea()`.
- The existing `WerewolfDark` / `WerewolfLight` enums stay, so nothing already shipped breaks.
- New token output the pilots need: `shadow-low` and `shadow-med` as layer lists (color, x, y, blur, spread), `ease-standard` as four control points, `opacity-*` (already `number`, emitted), `scale-pressed` (emitted). This reverses "Shadows and easing are web only in v1" for the native files only. The web token output does not change.

Accent and runtime theming: the accent comes from the seed and is solved at build time, with contrast checks against every surface in `theme.mjs`. A runtime accent would bypass those checks. So `light`, `dark` and `accent` are covered as: light and dark switch at runtime; accent changes by editing `tokens/seed.json` and running `npx werewolf-ui theme` and `tokens build` again. A runtime accent picker needs the color math in Swift and Kotlin and is out of scope (decided out of scope, 2026-11-08).

## Fonts and icons

Joey (2026-11-08): Werewolf defaults to Geist, respects the font and icons an app already uses, and always has a fallback.

Fonts, in order:

1. The app's own font, when it passes one to the theme: `WerewolfRoot(fonts: .init(sans: "BrandSans", mono: nil))` on SwiftUI, `WerewolfTheme(fonts = WerewolfFonts(sans = myFamily))` on Compose. A `nil` entry keeps the next step for that role only.
2. Geist (`font-family-sans`) and JetBrains Mono (`font-family-mono`), when the app has them installed: the runtime checks `UIFont(name:size:)` on iOS and a registered `FontFamily` on Android, once at startup.
3. The system font (`Font.system` / `FontFamily.Default`, and the system monospaced design for mono), with the token's size, weight and line height unchanged.

The font files are not bundled in v1. `docs` explains how to add Geist and JetBrains Mono (both SIL OFL 1.1; ship the OFL text with the files) to an Xcode target or `res/font`. `init --platform` prints that hint when neither font is found in the project.

Icons, in order:

1. Icon slots (`leadingIcon`, `trailingIcon`, `icon`) take whatever view the app passes: its own icon set, SF Symbols, vector drawables.
2. The few glyphs a component draws itself (Input clear and show password in the pilot; later a Select chevron or a Checkbox check) come from `WerewolfIcons`, an environment value (SwiftUI) or composition local (Compose) the app can replace whole or per glyph: `WerewolfRoot(icons: .init(clear: Image("my-x")))`.
3. Defaults: SF Symbols on iOS (`xmark.circle.fill`, `eye`, `eye.slash`, `chevron.down`, `checkmark`), part of the OS. On Android, a small set of outline paths drawn by the runtime itself (`ImageVector` built in code, no icon package, no copied artwork), stroked in the icon color token at 16 or 20 by size as on web.

Icon sizes and colors still come from the spec: 16 in `sm` to `lg`, 20 in `xl`, `color-icon-*` tokens through the content color, whatever icon the app passes.

## New tokens: inline sizes

Joey (2026-11-08): add height tokens for the compact pieces that sit in a line of text or a row, and apply them to every existing component whose height matches.

Audit of `registry/werewolf/ui/*.tsx` (numeric `h-*`, `min-h-*` and padded heights):

| Height | Used by today | Token |
| --- | --- | --- |
| 16px | Kbd `sm` (`h-4 min-w-4`) | `size-inline-xs` |
| 20px | Badge `sm` (`h-5`), Kbd `md` (`h-5 min-w-5`), Token (12px text, `leading-none`, `py-xs`), ConversationList unread count (`h-5 min-w-5`) | `size-inline-sm` |
| 24px | Badge `md` (`h-6`), MessageBubble reaction pill (`h-6`), Input group button (`h-6 min-w-6`) | `size-inline-md` |

- Name: property first, a role word, scale steps, like `size-element-*` and `size-panel-*`. "Inline" says what they are for: pieces inside text, rows and fields, not standalone controls. They are not context names (not `size-badge`), so Kbd, Token and counts share them.
- Values are fixed and do not grow on touch, unlike `size-element-*`: a badge is not a control, and an inline control (Token remove, Input group button) already extends its hit area to `size-target-min`. They are shared non-color tokens, so they land in the `:root` block and in the native files with the same value.
- Tailwind output: `h-inline-*`, `w-inline-*`, `size-inline-*`, `min-h-inline-*`, `min-w-inline-*`, added to `cn` (`registry/werewolf/lib/utils.ts`), like the element size classes.
- Applied: Badge (`sm`, `md`), Kbd (`sm`, `md`), Token (explicit `h-inline-sm`, block padding removed so the height no longer depends on line height), ConversationList count, MessageBubble reaction, Input group button. Each spec gains the `height` (and `min-width` where the code has it) binding, so the class tests cover them.
- Not applied: Avatar `xs` (20) and `sm` (24) also match, but Avatar is a square size ladder up to 48px with its own steps; moving two of five steps to another family would split it. Avatar stays on the numeric scale and its native output uses expressions over `size-element-*` or its own ladder in a later decision. Icon sizes (`size-4`, `size-5`) stay on the numeric scale as DESIGN.md 9.1 defines them.
- Process (AGENTS.md "Tokens"): `tokens/alias.json`, `derive.mjs`, DESIGN.md (size section and token catalogue), a DECISIONS entry, and the PR body says a public token was added. No visual change: every value equals today's rendered height, and screenshots in the PR prove it.

## Mapping rules

### Binding roles to native

| Role | SwiftUI | Compose |
| --- | --- | --- |
| `fill` | `.background(shape.fill(color))` | `Modifier.background(color, shape)` |
| `foreground` | `.foregroundStyle(color)`, `Font` for the text | `LocalWerewolfContentColor` via `CompositionLocalProvider`, read by `BasicText` and icon slots, `TextStyle` |
| `stroke`, `strokeWidth` | `.overlay(shape.strokeBorder(color, lineWidth: w))` | `Modifier.border(w, color, shape)` |
| `corner` | `WerewolfRoundedRectangle(cornerRadius:, theme:)`, continuous while `corner-smoothing` is above 0 and circular once the radius reaches 45% of the short side (SwiftUI breaks the stroke of a continuous corner that close to a pill), `Capsule()` when `radius-full` | `werewolfCornerShape(r)`, `CircleShape` when `radius-full` |
| `size`, `minSize` | `.frame(height:)`, `.frame(minHeight:)`; `width`, `min-width` use the width arguments | `Modifier.height()`, `heightIn(min =)`; `width()`, `widthIn(min =)` |
| `inset`, `gap` | `.padding(.horizontal, v)`, `HStack(spacing:)` | `Modifier.padding(horizontal =)`, `Arrangement.spacedBy` |
| `type` | `.font(.custom(family, size:)).fontWeight()` | `TextStyle(fontFamily, fontSize, fontWeight)` |
| `elevation` | one `.shadow` per layer; spread not supported, approximated | a `drawBehind` shadow layer per layer; approximated |
| `overlay` | helper: composite the overlay over the clipped fill | helper: `drawWithContent` over the clipped fill |
| `scale` | `.scaleEffect(pressed ? s : 1)` | `Modifier.graphicsLayer { scaleX = s; scaleY = s }` |
| `opacity` | `.opacity(v)` | `Modifier.alpha(v)` |
| `offset` | `.offset(x:)`, mirrored for right to left | `Modifier.offset(x =)`, mirrored for right to left |
| `margin` | skipped (only BottomNav binds it, web layout offset) | skipped |
| `focusRing` | helper: offset opaque gap plus colored stroke | helper: same, drawn outside the bounds |
| `motion` | `.animation(.timingCurve(...), value:)` | `animateColorAsState(tween(ms, CubicBezierEasing(...)))` |

Fonts: generated code never names a font. It reads `t.fontFamilySans` and `t.fontFamilyMono` through the theme's font resolver (see [Fonts and icons](#fonts-and-icons)).

### States

| Spec state | iOS source | Android source |
| --- | --- | --- |
| `default` | none | none |
| `hover` | pointer hover (`onHover`) on iPad pointer, otherwise never fires | `hoverable` interaction source, otherwise never fires |
| `pressed` | `ButtonStyle.Configuration.isPressed`; a `DragGesture` fallback for parts that are not buttons | `collectIsPressedAsState` |
| `focus-visible` | `@FocusState` with keyboard or switch control; the ring only draws when focus came from that, not from touch | `collectIsFocusedAsState` with `focusable()` |
| `disabled` | `@Environment(\.isEnabled)` | `enabled` parameter |
| `checked`, `indeterminate`, `selected`, `open`, `loading`, `invalid`, `read-only`, `placeholder` | prop values | prop values |
| `a+b` compounds (`checked+hover`, `selected+disabled`, ...) | both parts hold; never fires on touch when one part never does | same |
| `highlighted`, `current`, `completed`, `dragging`, `unread` | prop or component state | prop or component state |

A state in the spec that the table maps to "never fires" on touch is still generated, because the same code runs on iPad with a pointer and on Android devices with a mouse. `stateAttributes` are ignored.

### Motion

- The `motion` role uses the part's own `transition-duration` and `transition-timing-function` tokens (`duration-fast` 160ms, `ease-standard`) for every state change on that part, matching the web's `transition-control`.
- Press scale (`scale-pressed` 0.96) is dropped when reduce motion is on; the pressed overlay still shows. This is the rule in `button.spec.json` notes, now enforced by the runtime helper.
- Enter and exit motion (`ease-enter`, `animate-exit-*`) is not needed by the pilots. The state table and token output are ready for it; the rollout task for Dialog, Sheet and Toast defines their native equivalents (platform sheet and snackbar transitions) in their own specs.

### Touch and hit area

Native tokens always carry the touch values, so the web's mouse/touch split disappears: `size-element-md` is 36, `size-target-min` is 44.

- SwiftUI: the visual frame uses `size-element-*`; the control then gets `.frame(minWidth: t.sizeTargetMin, minHeight: t.sizeTargetMin)` with `.contentShape(Rectangle())`, so `sm` (28) keeps its look and a 44 hit area. A helper modifier `werewolfHitArea()` does both.
- Compose: the runtime `Modifier.werewolfHitArea()`, a layout modifier that measures the control at least `t.sizeTargetMin` square and centers the visual inside it, so touches in the margin reach the control. Compose foundation has no built-in minimum target outside the component libraries, which the generated code does not import.
- A generated-output check asserts that every interactive root has the hit-area call (see Testing).

### Accessibility

- ARIA role to native role (fixed table, overridable by `native.a11y`): `button` to `.isButton` / `Role.Button`; `switch` to a `Toggle`-backed control with `.isToggle` semantics / `Role.Switch` with `toggleable`; `textbox` to the platform text field semantics; `generic` to no role; `img` to `.isImage` / `Role.Image`.
- `loading`: the spec rule "aria-busy, button stays focusable, not disabled" maps to an accessibility value "busy" and removing the action while keeping the element; both platforms.
- Labels: a required label slot becomes the accessibility label. An `iconOnly` Button takes a required `accessibilityLabel` parameter (Swift `String`, Kotlin `contentDescription`), enforced by the type system as on web.
- Dynamic type and font scale: sizes come from tokens in points / `sp`, text scales with the system setting; control heights are `minHeight`, never a fixed height, so large text does not clip.
- Keyboard rows in `a11y.keyboard` are not generated; native controls provide activation, and the focus ring covers hardware keyboards.
- Right to left: leading and trailing, never left and right (`padding-inline`, `HStack` order, thumb direction mirrored via layout direction).

## Pilot components

| Component | Generated on native | Deferred (listed in `native.deferred`) |
| --- | --- | --- |
| Button | all variants except the two glossy ones; sizes `sm` to `xl`; `iconOnly`; `fullWidth`; `leadingIcon`, `trailingIcon`; `loading` and `loadingText` with the cross-fade; pressed overlay and scale | `glossy`, `destructive-glossy` (gloss layers need the planned native gloss helper); `asChild`, `type` (web only) |
| Switch | track, thumb with offset animation, checked and uncontrolled forms, label and description row, `required` text, `invalid`, hit area | `name`, `value` (form fields) |
| Input | the field box, sizes, placeholder, `disabled`, `readOnly`, `invalid`, `leadingIcon`, `trailingIcon`, `leadingText`, `trailingText`, `clearable`, `showPasswordToggle`, `loading`; native props `keyboard`, `secure` | `type` (replaced by `keyboard` and `secure`), `InputGroup`, `InputGroupButton`, `InputGroupAddon` compounds |
| Badge | all 15 variants, `sm` and `md`, `dot`, label, icon | none |

Input is the hardest pilot: a styled field box around a platform text field, with focus border state and an add-on structure. It is the first real test of `structure` with a `field` kind. Switch is the first test of `expr` geometry and `toggle` behavior. Badge is the first test of the `metrics` literal and of the 15-variant color table (it is the pure-binding case with no interaction). Button covers states, overlays, motion and loading.

## Dependency policy

- No third-party dependency in generated code. SwiftUI is system. Compose uses AndroidX `compose.ui`, `compose.foundation` and `compose.animation` only (Apache-2.0, versions are the app's own BOM; `kotlinx.coroutines` arrives with `compose.runtime`). No Compose component library is imported, and no icon package. One addition (Joey, 2026-11-16, [native overlays addendum](2026-11-16-native-overlays-design.md)): `androidx.activity:activity-compose` (Apache-2.0, own version, not in the BOM), imported only by the layer runtime (`WerewolfLayers.kt`) for `BackHandler` so the back button closes the open layer. No generated component imports it, and a runtime test enforces both.
- Icons: a `slot` that takes `some View` (Swift) or `@Composable () -> Unit` (Kotlin), so the app keeps its own icon set. Examples use SF Symbols and Android vector drawables. The Tabler set stays web only. The few glyphs a component draws itself come from the runtime icon set (see Fonts and icons).
- Build-time dependencies in this repository: none planned. The generator is plain `.mjs` with no parser library (the expression grammar is small). If tests later want a Swift or Kotlin syntax parser (tree-sitter grammars), that is a dev-only addition and follows the repo rule: license check, name it in the PR body, pin the version, the ceiling for registry npm dependencies (8) does not apply to build tooling but is recorded.
- Platform baseline (decided 2026-11-08): iOS 16 and Xcode 15 (Swift 5.9) for SwiftUI; minSdk 24 and a current Compose BOM for Android. Anything newer is guarded by `#available` / API checks and listed in the component's native notes.
- Generated files carry the header `// Generated file, must not be edited by hand. Source: components/<name>.spec.json (werewolf-ui <version>).` The wording keeps the directive and passes the comment checks that flag attribution lines starting with "Generated by".

## Testing strategy

What runs in this repository's `npm test`, with no Xcode, Gradle, JDK, emulator or network:

1. **Schema and vocabulary** (`packages/core/test/native-spec.test.mjs`): all 77 specs still validate; every binding key is in `binding-properties.json`; `native` blocks validate; completeness checks pass for the four pilots and fail on crafted bad specs (missing part, unknown enum value, unknown token, prop neither generated nor deferred).
2. **Resolver** (`resolve.test.mjs`): the IR for each pilot `(variant, size, state)` equals expected values. Includes numeric checks: Switch track height is 16 / 20 / 24 / 26 on the touch ladder (sm 28, md 36, lg 44, xl 48, halved, plus two 1px borders), thumb sizes and offsets, Badge heights, hit area at least 44.
3. **Expression evaluator**: unit tests, and an equivalence test that parses the `calc(...)` strings out of `switch.tsx` and compares the numbers with the spec's `expr` for every size. This is what stops the drift between spec and web code.
4. **Golden files** (`packages/core/test/golden/ios/*.swift`, `.../android/*.kt`): the generated source for each pilot and for a fixed matrix of fixture specs is committed and compared byte for byte. A change in the generator shows as a reviewable diff, which also gives Joey something to read. Updating goldens is an explicit script (`UPDATE_GOLDEN=1`).
5. **Token-binding checks** (the native twin of `apps/docs/test/button.test.tsx`): from the resolver output, for every `(variant, size, state)`, each expected `token` must appear in the generated source as the exact camelCase reference (`t.colorAccent`), inside the code path of that variant and state; the reverse check fails when generated code references a token that no binding names; every referenced token exists in the generated `WerewolfTokens` file. This is a textual check on emitted code, so it needs no compiler.
6. **Structural lint of output**: balanced braces and parentheses, no `TODO`, no hardcoded colors (`Color(red:`, `0xFF` literals outside the token files), no numeric literal that is not a token reference (0, 1 and the fixed math in expressions excepted), header present, no em dash, file name equals type name. Cheap and catches most emitter bugs.
7. **Determinism**: generate twice, compare; generate from a spec with reordered keys, compare.
8. **Token file tests** (existing `packages/tokens/test`): the new `WerewolfTokens` struct lists exactly the public tokens, matches `json/<mode>.json`, and the old enums are byte-identical to today's output.

What needs a toolchain, run by hand or by a manual workflow (like the Consumers workflow, never automatic, to save Actions minutes):

- iOS: `swiftc -typecheck` of the generated sources against the iOS simulator SDK on macOS (a fixture SwiftPM package under `packages/cli/consumers/native/ios`). Then a screenshot of a gallery view in the simulator for Joey's visual review, both modes.
- Android: a fixture Gradle module under `packages/cli/consumers/native/android` that compiles with a Compose BOM, plus an emulator screenshot (a JVM screenshot-test library would be a new dependency, so it is not part of the first gate).
- The gate is part of the pilot's "done": phase 1 is not accepted until the compile gate has passed once on Joey's machine; after that it runs before each CLI release that touches native.

What cannot be verified automatically at all: pixel parity between web and native (shadows are approximated, fonts differ), real VoiceOver and TalkBack behavior, dynamic type at the largest sizes. These go in a short manual checklist in `docs/release.md`.

## CLI, docs and MCP (phase 2)

- `npx werewolf-ui init --platform ios|android` writes `werewolf.json` (`platforms`, `native.ios.directory`, `native.android.directory`, package or module name), the seed (shared with web when it exists), the token files and the runtime files. Project detection by marker files (`Package.swift`, `*.xcodeproj`, `build.gradle(.kts)`, `settings.gradle(.kts)`), not by `package.json`.
- `npx werewolf-ui add button --platform ios` writes `WerewolfButton.swift` under the configured folder, using the existing write plan, managed ledger and `--overwrite` rules unchanged. Native files are recorded in `.werewolf/managed.json` with their platform.
- Without `--platform` the behavior is exactly today's. New error codes: `WW_NATIVE_PROJECT` (no marker files), `WW_NATIVE_UNSUPPORTED` (component not generated for that platform, with its status), `WW_NATIVE_SPEC` (completeness check failed at build).
- Docs site: the component page gets a Web / iOS / Android switch for Usage and Install, the props table marks platform-only and deferred props, the spec JSON `native.status` drives a badge. A native page needs real generated source and a screenshot, not mockups.
- MCP: `get_component` returns `native` status, deferred list and, when requested, the generated source for a platform; `list_components` and `search` accept a `platform` filter. Offline, from the bundled catalog, like the web items.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Spec is not complete enough to be a source (Badge already drifted) | Generated components look wrong while all tests pass | Completeness checks; numeric equivalence test against the web code; spec fixes are part of phase 0 |
| Shadows and gloss cannot be reproduced exactly | Native looks flatter than web | Declared approximation, goldens cover code only, deferred gloss, visual review by Joey on simulator |
| No compile in CI | A generated file fails in Xcode or Gradle | Golden plus structural lint; manual compile gate before each release; fixtures kept small |
| Compose and SwiftUI API drift (new OS versions) | Generated code deprecated | Baseline recorded; `#available` guards; generator version in headers |
| Generator grows into a second compiler | Slow, hard to review | Closed vocabularies (kinds, roles, behaviors); unsupported things are `deferred`, never emulated |
| Scope: 77 components | Native never reaches parity | Rollout is by waves with a per-component native status; web-only components (code editors, charts) are marked `none` |
| Token output changes break consumers | Existing `WerewolfDark` users | Old enums stay byte-identical; new output is additive |
| Project detection for native apps (no `package.json`) | CLI cannot run in a pure Xcode project | Phase 2 task with its own fixtures; `--cwd` stays explicit, no guessing |

## Decisions on the open questions (Joey, 2026-11-08)

| # | Question | Decision |
| --- | --- | --- |
| 1 | Distribution | Copy-in source, like the web registry. `add --platform` writes files the app owns. Packages may follow later as a new decision. |
| 2 | Heights without a token | New public tokens `size-inline-xs/sm/md` (16, 20, 24px), applied to every existing component whose height matches ([New tokens: inline sizes](#new-tokens-inline-sizes)). No raw numbers in specs. |
| 3 | Platform baseline | iOS 16, Xcode 15 (Swift 5.9); Android minSdk 24 with a current Compose BOM. |
| 4 | Runtime accent | Out of scope. Accent changes through the seed and a rebuild. |
| 5 | Fonts | Geist by default, the app's own font when it has one, the system font as fallback ([Fonts and icons](#fonts-and-icons)). |
| 6 | Icons | Supplied by the app through slots; component glyphs from a replaceable icon set with platform defaults. |
| 7 | Shadow fidelity | Approximations accepted. |
| 8 | Native-only props | In the shared spec, with `platforms`. No `<name>.native.json`. |

Still open (not blocking phase 0): the Avatar ladder on native, the native equivalents of enter and exit motion for layered surfaces (before rollout wave C), and the components with native status `none`.

## What this changes in the repository

New: `components/binding-properties.json`, `packages/core/src/native/`, native runtime templates, native tests and goldens, `consumers/native` fixtures, plan and spec documents. Changed: `tokens/alias.json` and `packages/tokens/src/derive.mjs` (three inline size tokens), the components that switch to them (Badge, Kbd, Token, ConversationList count, MessageBubble reaction, Input group button), `components/spec.schema.json` (optional fields), the four pilot specs, `apps/docs/lib/spec.ts` (skip `expr`), `packages/tokens/src/write.mjs` (additive native outputs), CLI project detection and `add`, `docs/cli.md`, DESIGN.md (shadows and easing line), AGENTS.md (the v2 line and repo map). Unchanged: the look of every web component (the token values equal today's heights), existing public token names, seed, thresholds, native touch sizes.
