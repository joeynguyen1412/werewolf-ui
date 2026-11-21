# Native Chart spike: what to run on a phone

Status: waiting for Joey's results. Written 2026-11-21 for answer 6 of [docs/specs/2026-11-19-native-chart-design.md](specs/2026-11-19-native-chart-design.md). Nothing past the line form is built until the results are in.

## What the spike is

A line chart on both platforms, in a vertical scroll, with the scrub, the pinned readout, the guide rule, the haptic tick, and the accessibility element. It has two charts: three series and 12 rows (the realistic one), and eight series with 60 rows and clipped stripe patterns under every line (the worst case for draw time). The spike screens are `ChartSpike` in `packages/cli/consumers/native/ios/Sources/ChartSpike.swift` and `packages/cli/consumers/native/android/src/main/kotlin/dev/werewolfui/gallery/ChartSpike.kt`. They are not part of the shipped runtime. Delete both when the spike closes.

The screen has three toggles: Haptics, Left to right or Right to left, and Patterns. Under the eight series chart it prints the draw time of the plot (time to issue the drawing commands, in ms: last, average, max, passes) and the frame times (frames, frames over 20 ms, longest frame). "Reset draw and frame numbers" clears both.

## Run it on an iPhone

1. In Xcode, make a new iOS App (SwiftUI, minimum deployment iOS 16).
2. Drag the folder `packages/cli/consumers/native/ios/Sources/Generated` and the file `packages/cli/consumers/native/ios/Sources/ChartSpike.swift` into the project (Create groups; copying is fine).
3. In `ContentView.swift`, make the body `ChartSpike()`.
4. Choose your iPhone, set a signing team, and press Run.

## Run it on an Android phone

1. In Android Studio, make a new Empty Activity (Compose) project with minimum SDK 24.
2. Copy the folder `packages/cli/consumers/native/android/src/main/kotlin/dev/werewolfui` into `app/src/main/java/dev/werewolfui` (it holds the runtime, the tokens and the gallery).
3. In `MainActivity`, call `dev.werewolfui.gallery.ChartSpike()` inside `setContent`.
4. Choose your phone and press Run.

## What to try, in this order

Do each on the three series chart unless it says otherwise.

1. **Scrub.** Drag sideways. The readout above the chart follows the finger and snaps to a row. Lift. It must stay on the last row (answer 2). Tap the pinned row: it closes. Tap another row: it moves there.
2. **Scroll from the chart.** Put a finger on the chart and drag vertically. The page must scroll. Then drag diagonally and slowly. Report if the page ever locks, jumps, or fails to scroll for the first 8 points of movement.
3. **Haptics.** With Haptics on, scrub across the rows: one light tick per row change, no tick for a tap. Then turn Haptics off in the screen and confirm silence. On iPhone also try with the system Haptics setting off (Settings, Sounds and Haptics, System Haptics): there must be no tick.
4. **Right to left.** Switch the toggle. The first row moves to the right edge, the value labels to the right, and scrubbing still lands on the row under the finger.
5. **Large text.** Set the largest accessibility text size (iPhone) or font scale 2.0 (Android) and reopen the screen. Report if the axis labels overlap or the plot stops being readable.
6. **Draw time of eight patterned series.** Turn Patterns on. Under the eight series chart, press Reset. Scrub back and forth across it for about 10 seconds. Write down the numbers under the chart. Then turn Patterns off, press Reset, scrub again for 10 seconds, and write down those numbers. Run this on the slowest phone you own.
7. **VoiceOver (iPhone).** Turn it on. Focus the Weekly activity chart: it reads the name and the summary ("Weekly activity, line chart, 3 series, 12 rows"). Swipe up and down: the readout steps one row at a time and speaks the row and each value. A missing value must read as "Missing value", never as zero. Use the rotor: Audio Graph and Describe Chart must be offered, and Audio Graph must play. Two-finger scrub (the Escape gesture) clears a pinned row.
8. **TalkBack (Android).** Turn it on. Focus the chart: it reads the name, then the summary or the pinned row. Swipe up or down with one finger to adjust: the row changes by one step and is announced once per step. Open the actions menu: Next row, Previous row, First row, Last row and Clear must be listed and work.

## What to report back

For each numbered step: pass or fail, and a line on what you saw. Always give:

- The phone models and OS versions.
- Step 2: whether vertical scroll ever got stuck, and on which platform.
- Step 3: whether the tick felt right (too many, too few, too strong), and whether the system setting silenced it.
- Step 6: both sets of numbers (draw ms last, average, max, and the frames over 20 ms and longest frame) for each phone and platform.
- Steps 7 and 8: what was spoken, word for word if it was wrong or missing.

If step 2 fails on iPhone, the plan is the fallback in the addendum (a UIKit pan recognizer whose `gestureRecognizerShouldBegin` checks horizontal velocity). If step 6 shows frames over 20 ms while scrubbing, the plan is to cap patterns to filled forms and measure again.
