// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp

@Composable
fun WerewolfSpinnerArc(size: Dp, modifier: Modifier = Modifier) {
    val reduced = rememberReduceMotion()
    val theme = LocalWerewolf.current
    val color = LocalWerewolfContentColor.current
    val stroke = size / 8
    val transition = rememberInfiniteTransition(label = "werewolfSpinner")
    val angle by transition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = theme.durationLoopMs / 2, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "werewolfSpinnerTurn",
    )
    Canvas(
        modifier = modifier
            .size(size)
            .semantics { hideFromAccessibility() },
    ) {
        rotate(degrees = if (reduced) 0f else angle) {
            drawArc(
                color = color,
                startAngle = 0f,
                sweepAngle = 270f,
                useCenter = false,
                style = Stroke(width = stroke.toPx(), cap = StrokeCap.Round),
            )
        }
    }
}
