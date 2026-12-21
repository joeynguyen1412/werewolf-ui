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
            // Only a pending table says so; attaching a polite live region only while pending avoids announcing normal row updates.
            if (pending) stateDescription = label
            if (pending) liveRegion = LiveRegionMode.Polite
        }
}

@Composable
fun WerewolfBarArrival(shown: Boolean, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val theme = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val enterSpec = tween<Float>(durationMillis = theme.durationMediumMs, easing = theme.easeEnter.toCubicBezierEasing())
    val enterSlide = tween<IntOffset>(durationMillis = theme.durationMediumMs, easing = theme.easeEnter.toCubicBezierEasing())
    val exitSpec = rememberWerewolfExitSpec<Float>(reduced, theme.durationMediumMs)
    val exitSlide = rememberWerewolfExitSpec<IntOffset>(reduced, theme.durationMediumMs)
    AnimatedVisibility(
        visible = shown,
        modifier = modifier,
        enter = if (reduced) EnterTransition.None else fadeIn(enterSpec) + slideInVertically(enterSlide) { it },
        exit = if (reduced) ExitTransition.None else fadeOut(exitSpec) + slideOutVertically(exitSlide) { it },
    ) {
        content()
    }
}
