// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection

/**
 * The scrub constants in one table. A haptic is allowed only where a drag snaps onto discrete values: Chart scrubbing and the
 * stepped Slider (Joey, 2026-11-19); any other component that wants one says so in its own addendum.
 */
object WerewolfScrub {
    /** Documented slop in dp. Compose starts a horizontal drag at the platform touch slop, which is the same 8dp by default. */
    const val SLOP_DP = 8

    /** At most one selection tick in this many milliseconds while a finger scrubs. */
    const val HAPTIC_THROTTLE_MS = 50L

    /** After a drag the readout stays on the last row, like a tap (Joey, 2026-11-19). True clears it on lift. */
    const val CLEAR_ON_LIFT = false

    fun shouldTick(nowMs: Long, lastMs: Long): Boolean = nowMs - lastMs >= HAPTIC_THROTTLE_MS
}

/**
 * One throttled selection tick for a drag that snaps onto a discrete value. Chart scrubbing and the stepped Slider call it;
 * it is the only place the Android runtime touches the haptic API.
 */
@Composable
fun rememberWerewolfSelectionTick(): () -> Unit {
    val haptic = LocalHapticFeedback.current
    val last = remember { longArrayOf(0L) }
    return {
        val now = System.nanoTime() / 1_000_000
        if (WerewolfScrub.shouldTick(now, last[0])) {
            last[0] = now
            haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        }
    }
}

/**
 * Tap pins the nearest row, a second tap on the pinned row dismisses it, and a horizontal drag scrubs. Only horizontal
 * movement past the touch slop is consumed, so a vertical drag starting on the chart scrolls the surrounding list.
 * `positions` are the row positions in px from the leading edge, in the order of the rows.
 */
@Composable
fun Modifier.werewolfScrub(
    positions: List<Float>,
    enabled: Boolean,
    haptics: Boolean,
    inspected: Int?,
    onInspect: (Int?) -> Unit,
): Modifier {
    val haptic = LocalHapticFeedback.current
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val currentInspected by rememberUpdatedState(inspected)
    val currentOnInspect by rememberUpdatedState(onInspect)
    if (!enabled || positions.isEmpty()) return this
    val doubles = positions.map { it.toDouble() }
    return this
        .pointerInput(doubles, rtl) {
            detectTapGestures { offset ->
                val x = if (rtl) size.width - offset.x else offset.x
                val row = WerewolfChartGeometry.nearestIndex(doubles, x.toDouble())
                currentOnInspect(if (row == currentInspected) null else row)
            }
        }
        .pointerInput(doubles, rtl, haptics) {
            var lastRow = -1
            var lastTick = 0L
            fun scrubTo(position: Float) {
                val x = if (rtl) size.width - position else position
                val row = WerewolfChartGeometry.nearestIndex(doubles, x.toDouble())
                if (row == lastRow) return
                lastRow = row
                currentOnInspect(row)
                val now = System.nanoTime() / 1_000_000
                if (haptics && WerewolfScrub.shouldTick(now, lastTick)) {
                    lastTick = now
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                }
            }
            detectHorizontalDragGestures(
                onDragStart = { offset ->
                    lastRow = -1
                    scrubTo(offset.x)
                },
                onDragEnd = {
                    lastRow = -1
                    if (WerewolfScrub.CLEAR_ON_LIFT) currentOnInspect(null)
                },
                onDragCancel = { lastRow = -1 },
                onHorizontalDrag = { change, _ -> scrubTo(change.position.x) },
            )
        }
}
