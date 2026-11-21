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
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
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
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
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

// Android draws the solid surface until backdrop blur passes its device spike; the token fill is kept in the signature for that switch.
@Suppress("UNUSED_PARAMETER")
@Composable
fun Modifier.werewolfGlass(shape: Shape, fill: Color): Modifier {
    val theme = LocalWerewolf.current
    return this.background(theme.colorBackgroundSurface, shape)
}

fun werewolfRequireBarItems(count: Int) {
    require(count in 3..5) { "A bottom bar holds 3 to 5 destinations." }
}

@Composable
fun Modifier.werewolfBarInsets(): Modifier {
    val theme = LocalWerewolf.current
    return this
        .windowInsetsPadding(WindowInsets.navigationBars)
        .padding(horizontal = theme.spacingMd)
}

@Composable
fun Modifier.werewolfBarWidth(): Modifier {
    val theme = LocalWerewolf.current
    return this.widthIn(max = theme.sizePanelSm).fillMaxWidth()
}

@Composable
fun Modifier.werewolfIconFrame(): Modifier {
    val theme = LocalWerewolf.current
    return this.size(theme.sizeIconLg)
}

@Composable
fun Modifier.werewolfIconMdFrame(): Modifier {
    val theme = LocalWerewolf.current
    return this.size(theme.sizeIconMd)
}

@Composable
fun Modifier.werewolfHalfTurn(open: Boolean, durationMillis: Int, easing: WerewolfEasing): Modifier {
    val reduced = rememberReduceMotion()
    val angle by animateFloatAsState(
        targetValue = if (open) 180f else 0f,
        animationSpec = if (reduced) snap() else tween(durationMillis = durationMillis, easing = easing.toCubicBezierEasing()),
        label = "werewolfHalfTurn",
    )
    return this.graphicsLayer { rotationZ = angle }
}

@Composable
fun Modifier.werewolfReportBottomInset(margin: Dp): Modifier {
    val report = LocalWerewolfBottomInsetReporter.current
    val density = LocalDensity.current
    DisposableEffect(Unit) {
        onDispose { report(0.dp) }
    }
    return this.onSizeChanged { size -> report(with(density) { size.height.toDp() } + margin) }
}

@Composable
fun WerewolfEqualRow(
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    Layout(content = content, modifier = modifier) { measurables, constraints ->
        val count = measurables.size
        if (count == 0) return@Layout layout(constraints.minWidth, constraints.minHeight) {}
        val hasMax = constraints.hasBoundedWidth
        val columnWidth = if (hasMax) constraints.maxWidth / count else 0
        val remainder = if (hasMax) constraints.maxWidth - columnWidth * count else 0
        val placeables = measurables.mapIndexed { index, measurable ->
            val width = columnWidth + if (index < remainder) 1 else 0
            val childConstraints = if (hasMax) {
                constraints.copy(minWidth = width, maxWidth = width, minHeight = 0)
            } else {
                constraints.copy(minWidth = 0, minHeight = 0)
            }
            measurable.measure(childConstraints)
        }
        val totalWidth = if (hasMax) constraints.maxWidth else placeables.sumOf { it.width }
        val height = placeables.maxOfOrNull { it.height } ?: 0
        layout(totalWidth, height) {
            var x = 0
            for (placeable in placeables) {
                placeable.placeRelative(x, 0)
                x += placeable.width
            }
        }
    }
}

fun werewolfClusterMoreText(rest: Int, showText: Boolean, showPlus: Boolean): String {
    if (!showText || rest <= 0) return ""
    if (showPlus) return if (rest > 9) "9+" else "+$rest"
    return if (rest > 9) "+" else "$rest"
}

@Composable
fun WerewolfCluster(
    count: Int,
    rootSize: Dp,
    ringWidth: Dp,
    ringColor: Color,
    modifier: Modifier = Modifier,
    tile: @Composable (Int) -> Unit,
    more: @Composable (Int) -> Unit,
) {
    val many = count > 4
    val shownCount = minOf(maxOf(0, count), if (many) 3 else 4)
    val tileCount = shownCount + if (many) 1 else 0
    val rest = maxOf(0, count - 3)
    Box(modifier = modifier.size(rootSize)) {
        if (tileCount == 1) {
            Box(
                modifier = Modifier
                    .size(rootSize)
                    .clip(CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                tile(0)
            }
        } else if (tileCount > 1) {
            val tileSize = rootSize * (if (tileCount == 2) 0.64f else 0.56f)
            val far = rootSize - tileSize
            val ringBoxSize = tileSize + ringWidth * 2
            fun place(index: Int): Pair<Dp, Dp> = when (tileCount to index) {
                2 to 0 -> 0.dp to 0.dp
                2 to 1 -> far to far
                3 to 0 -> (rootSize * 0.22f) to 0.dp
                3 to 1 -> 0.dp to far
                3 to 2 -> far to far
                4 to 0 -> 0.dp to 0.dp
                4 to 1 -> far to 0.dp
                4 to 2 -> 0.dp to far
                else -> far to far
            }
            for (index in 0 until shownCount) {
                val (x, y) = place(index)
                Box(
                    modifier = Modifier
                        .offset(x = x - ringWidth, y = y - ringWidth)
                        .size(ringBoxSize)
                        .background(ringColor, CircleShape)
                        .padding(ringWidth),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .clip(CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        tile(index)
                    }
                }
            }
            if (many) {
                val (x, y) = place(3)
                Box(
                    modifier = Modifier
                        .offset(x = x - ringWidth, y = y - ringWidth)
                        .size(ringBoxSize)
                        .background(ringColor, CircleShape)
                        .padding(ringWidth),
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .clip(CircleShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        more(rest)
                    }
                }
            }
        }
    }
}
