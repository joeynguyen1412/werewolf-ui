// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.provider.Settings
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

fun WerewolfEasing.toCubicBezierEasing(): CubicBezierEasing = CubicBezierEasing(x1, y1, x2, y2)

fun Modifier.werewolfShadow(layers: List<WerewolfShadowLayer>?): Modifier {
    if (layers.isNullOrEmpty()) return this
    return drawBehind {
        for (layer in layers) {
            if (layer.inset) continue
            drawRect(color = layer.color, topLeft = Offset(layer.x.toPx(), layer.y.toPx()), size = size)
        }
    }
}

@Composable
fun rememberReduceMotion(): Boolean {
    val context = LocalContext.current
    return remember(context) {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
}

@Composable
private fun <T> werewolfSpec(reduced: Boolean): FiniteAnimationSpec<T> {
    val theme = LocalWerewolf.current
    return if (reduced) snap() else tween(durationMillis = theme.durationFastMs, easing = theme.easeStandard.toCubicBezierEasing())
}

@Composable
fun Modifier.werewolfOverlay(color: Color, shape: Shape, active: Boolean = true): Modifier {
    val reduced = rememberReduceMotion()
    val layer by animateColorAsState(
        targetValue = if (active) color else Color.Transparent,
        animationSpec = werewolfSpec(reduced),
        label = "werewolfOverlay",
    )
    return this.drawWithContent {
        drawContent()
        if (layer != Color.Transparent) {
            val outline = shape.createOutline(size, layoutDirection, this)
            drawOutline(outline, layer)
        }
    }
}

@Composable
fun Modifier.werewolfFocusRing(visible: Boolean, shape: Shape, inside: Boolean = false): Modifier {
    val theme = LocalWerewolf.current
    return werewolfFocusRing(color = if (visible) theme.colorFocusRing else null, shape = shape, inside = inside)
}

@Composable
fun Modifier.werewolfFocusRing(color: Color?, shape: Shape, inside: Boolean = false): Modifier {
    val theme = LocalWerewolf.current
    return this.drawWithContent {
        drawContent()
        val stroke = color ?: return@drawWithContent
        val width = theme.outlineWidthFocusRing.toPx()
        val grow = if (inside) -width / 2 else theme.outlineOffsetFocusRing.toPx() + width / 2
        val outline = shape.createOutline(Size(size.width + 2 * grow, size.height + 2 * grow), layoutDirection, this)
        translate(left = -grow, top = -grow) {
            drawOutline(outline, stroke, style = Stroke(width = width))
        }
    }
}

@Composable
fun Modifier.werewolfHitArea(): Modifier {
    val theme = LocalWerewolf.current
    return this
        .widthIn(min = theme.sizeTargetMin)
        .heightIn(min = theme.sizeTargetMin)
}

@Composable
fun Modifier.werewolfPressScale(pressed: Boolean): Modifier {
    val theme = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val scale by animateFloatAsState(
        targetValue = if (pressed && !reduced) theme.scalePressed else 1f,
        animationSpec = werewolfSpec(reduced),
        label = "werewolfPressScale",
    )
    return this.graphicsLayer {
        scaleX = scale
        scaleY = scale
    }
}

@Composable
fun Modifier.werewolfPulse(durationMs: Int): Modifier {
    if (rememberReduceMotion()) return this
    val transition = rememberInfiniteTransition(label = "werewolfPulse")
    val alpha by transition.animateFloat(
        initialValue = 1f,
        targetValue = 0.5f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = durationMs / 2, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "werewolfPulseAlpha",
    )
    return this.graphicsLayer { this.alpha = alpha }
}
