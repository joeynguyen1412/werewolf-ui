// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.IntOffset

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
            // Only a pending row says so; an empty description would wipe the row's own state, such as selected.
            if (pending) stateDescription = label
            liveRegion = LiveRegionMode.Polite
        }
}

@Composable
fun WerewolfBarArrival(shown: Boolean, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val theme = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val spec = tween<Float>(durationMillis = theme.durationMediumMs, easing = theme.easeEnter.toCubicBezierEasing())
    val slide = tween<IntOffset>(durationMillis = theme.durationMediumMs, easing = theme.easeEnter.toCubicBezierEasing())
    AnimatedVisibility(
        visible = shown,
        modifier = modifier,
        enter = if (reduced) EnterTransition.None else fadeIn(spec) + slideInVertically(slide) { it },
        exit = if (reduced) ExitTransition.None else fadeOut(spec) + slideOutVertically(slide) { it },
    ) {
        content()
    }
}
