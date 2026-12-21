// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * The plot is decorative geometry; its meaning is text. TalkBack reads the label, then the summary or the inspected row,
 * and the adjust gestures step through the rows (`setProgress`), with the same steps as custom actions. There is no
 * audio graph on Android, so stepping reaches every value instead.
 */
fun Modifier.werewolfChartSemantics(
    label: String,
    summary: String,
    readout: String?,
    rowCount: Int,
    inspected: Int?,
    onInspect: (Int?) -> Unit,
    interactive: Boolean = true,
    nextLabel: String = WerewolfStrings().chartNextRow,
    previousLabel: String = WerewolfStrings().chartPreviousRow,
    firstLabel: String = WerewolfStrings().chartFirstRow,
    lastLabel: String = WerewolfStrings().chartLastRow,
    clearLabel: String = WerewolfStrings().clear,
): Modifier = this.semantics {
    contentDescription = label
    stateDescription = readout ?: summary
    liveRegion = LiveRegionMode.Polite
    if (interactive && rowCount > 0) {
        val last = rowCount - 1
        progressBarRangeInfo = ProgressBarRangeInfo(current = (inspected ?: 0).toFloat(), range = 0f..last.toFloat(), steps = max(0, rowCount - 2))
        setProgress { target ->
            onInspect(target.roundToInt().coerceIn(0, last))
            true
        }
        customActions = listOf(
            CustomAccessibilityAction(nextLabel) {
                onInspect(((inspected ?: -1) + 1).coerceAtMost(last))
                true
            },
            CustomAccessibilityAction(previousLabel) {
                onInspect(((inspected ?: 1) - 1).coerceAtLeast(0))
                true
            },
            CustomAccessibilityAction(firstLabel) {
                onInspect(0)
                true
            },
            CustomAccessibilityAction(lastLabel) {
                onInspect(last)
                true
            },
            CustomAccessibilityAction(clearLabel) {
                onInspect(null)
                true
            },
        )
    }
}
