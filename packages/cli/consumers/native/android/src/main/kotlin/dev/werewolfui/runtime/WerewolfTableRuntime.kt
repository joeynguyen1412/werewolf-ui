// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription

@Composable
fun Modifier.werewolfPending(pending: Boolean, label: String): Modifier {
    val theme = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val alpha by animateFloatAsState(
        targetValue = if (pending) theme.opacityPending else 1f,
        animationSpec = if (reduced) snap() else tween(durationMillis = theme.durationMediumMs, easing = theme.easeStandard.toCubicBezierEasing()),
        label = "werewolfPending",
    )
    return this
        .graphicsLayer { this.alpha = alpha }
        .semantics {
            stateDescription = if (pending) label else ""
            liveRegion = LiveRegionMode.Polite
        }
}
