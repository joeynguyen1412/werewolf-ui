## Native

Werewolf has three platforms: web, iOS and Android. Web screens use the class names in the other files. An iOS or Android screen reads the same tokens from `WerewolfTokens`, gives every interactive control the hit-area helper, and sends press scale through the reduce-motion helper.

A component that has native status is installed, never written by hand:

```
npx werewolf-ui@latest add button --platform ios
npx werewolf-ui@latest add button --platform android
```

`npx werewolf-ui@latest init --platform ios` or `--platform android` writes the token file and the runtime first. Later `add` commands use the same `--platform`. If `add` reports `WW_NATIVE_UNSUPPORTED`, that component is not generated for the platform. Leave it out of the screen.

#### Tokens

`WerewolfTokens` is generated from the seed. Swift gets `WerewolfTokens.swift`: `public struct WerewolfTokens`, with `WerewolfTokens.light` and `WerewolfTokens.dark`. Kotlin gets `WerewolfTokens.kt`: `class WerewolfTokens`, with the same `light` and `dark` instances. `npx werewolf-ui@latest theme` and `npx werewolf-ui@latest tokens build --platform ios` or `--platform android` rebuild the file. Leave the file as generated.

`WerewolfRoot` on iOS and `WerewolfTheme` on Android choose light or dark from the system scheme and from `colorMode` in `werewolf.json`. A component reads that choice. Android text uses `WerewolfText`, which takes its color from `LocalWerewolfContentColor`.

```swift
// Do
@Environment(\.werewolfTheme) private var theme
.background(theme.colorBackgroundSurface)
// Avoid
.background(Color.primary)
```

```kotlin
// Do
val theme = LocalWerewolf.current
Modifier.background(theme.colorBackgroundSurface)
// Avoid
Modifier.background(Color.Black)
```

A token name becomes a camelCase member: `color-accent` is `colorAccent`, `size-element-md` is `sizeElementMd`, `size-target-min` is `sizeTargetMin`. Duration members are `durationFast` (`TimeInterval`) on Swift and `durationFastMs` (`Int`, milliseconds) on Kotlin. Shadows and easing are members too (`shadowLow`, `easeStandard`). Native files use the touch sizes, so `sizeElementMd` is 36 and `sizeTargetMin` is 44. `z-index` and `spacing-safe-*` stay on the web and are absent here.

#### Surfaces and glass

The generated components already draw the v2 look from these members: `colorBackgroundSurface` with `shadowPanel` for a panel, `colorBackgroundSeatTop` and `colorBackgroundSeatBottom` with `shadowSeat` for a picked or selected row, `colorBackgroundWell` for a field, `colorBackgroundTrack` for a Switch, Slider or Progress rail, `radiusShell` for Dialog and Sheet. Use the component; don't rebuild a panel, field or rail from these members by hand.

Button `variant` `glass` is generated for both platforms. BottomNav is always `material-chrome` on iOS and Android (`colorBackgroundMaterialChrome`); its `material` prop with `thin` is web only for now, so a native BottomNav does not sit over photos, video or user content. Hero numbers use `displaySize`, `displayWeight` and `displayLeading`; there is no letter-spacing member, so add none.

#### Hit area

Every interactive root calls the hit-area helper. The control keeps its visual size. The helper grows the target to `sizeTargetMin`.

```swift
control.werewolfHitArea()
```

```kotlin
Modifier.werewolfHitArea()
```

On Swift, `werewolfHitArea()` sets the minimum width and height to `theme.sizeTargetMin` and a rectangular content shape. On Android, `Modifier.werewolfHitArea()` does the same from `LocalWerewolf`. A static piece such as a badge does not call it.

```swift
// Do
control.werewolfHitArea()
// Avoid
control.frame(minWidth: 44, minHeight: 44)
```

#### Reduce motion

Press scale goes through the reduce-motion helper. When reduce motion is on, the scale stays at 1. The pressed overlay still shows.

```swift
control.werewolfPressScale(pressed)
```

```kotlin
Modifier.werewolfPressScale(pressed)
```

Swift reads `WerewolfMotion.reduced`. Android reads `rememberReduceMotion()`, which is true when the animator duration scale is 0. Both helpers apply `scalePressed` only when motion is allowed.

```swift
// Do
control.werewolfPressScale(pressed)
// Avoid
control.scaleEffect(pressed ? theme.scalePressed : 1)
```
