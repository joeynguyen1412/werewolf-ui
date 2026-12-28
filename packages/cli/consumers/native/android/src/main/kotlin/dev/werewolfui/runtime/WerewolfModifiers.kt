// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.content.ContentResolver
import android.graphics.BlurMaskFilter
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.animation.core.Easing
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
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.addOutline
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.nativePaint
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.layout
import androidx.compose.ui.layout.onPlaced
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.error
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.offset
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer
import dev.werewolfui.tokens.WerewolfTokens
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.math.tan
import kotlinx.coroutines.launch

fun WerewolfEasing.toCubicBezierEasing(): CubicBezierEasing = CubicBezierEasing(x1, y1, x2, y2)

// Apply before background and padding so the shadow follows the outer edge of the shape. The first layer paints on top, as on the web.
// Drawn here with a blur mask, not a clipped graphics layer: the soft edge has no rectangular cut, and the part under the
// shape is left out, as a CSS box-shadow leaves it, so a translucent fill does not show it through.
fun Modifier.werewolfShadow(layers: List<WerewolfShadowLayer>?, shape: Shape): Modifier {
    val outer = layers?.filter { !it.inset }.orEmpty()
    if (outer.isEmpty()) return this
    return drawBehind {
        val own = shape.createOutline(size, layoutDirection, this)
        val hole = Path().apply { addOutline(own) }
        clipPath(hole, ClipOp.Difference) {
            for (layer in outer.asReversed()) {
                val spread = layer.spread.toPx()
                val box = Size(size.width + spread * 2f, size.height + spread * 2f)
                if (box.width <= 0f || box.height <= 0f) continue
                val outline = shape.createOutline(box, layoutDirection, this)
                val path = Path().apply {
                    addOutline(outline)
                    translate(Offset(layer.x.toPx() - spread, layer.y.toPx() - spread))
                }
                val blur = layer.blur.toPx()
                if (blur <= 0f) {
                    drawPath(path, layer.color)
                } else {
                    drawIntoCanvas { canvas ->
                        val paint = Paint().apply {
                            color = layer.color
                            nativePaint.maskFilter = BlurMaskFilter(softRadius(blur), BlurMaskFilter.Blur.NORMAL)
                        }
                        canvas.drawPath(path, paint)
                    }
                }
            }
        }
    }
}

// Apply right after the background so the inset layers sit over it and under the content. A layer with a blur is a soft inner shadow, as on the web.
fun Modifier.werewolfInsetShadow(layers: List<WerewolfShadowLayer>?, shape: Shape, edge: Dp = 0.dp): Modifier {
    val insets = layers?.filter { it.inset }.orEmpty()
    if (insets.isEmpty()) return this
    return drawBehind { drawInsetLayers(insets, shape, edge.toPx()) }
}

private fun DrawScope.drawInsetLayers(insets: List<WerewolfShadowLayer>, shape: Shape, edgePx: Float) {
    val box = Size(size.width - edgePx * 2, size.height - edgePx * 2)
    if (box.width <= 0f || box.height <= 0f) return
    val outline = shape.createOutline(box, layoutDirection, this)
    val clip = Path().apply {
        addOutline(outline)
        translate(Offset(edgePx, edgePx))
    }
    clipPath(clip) {
        for (layer in insets.asReversed()) {
            val blur = layer.blur.toPx()
            val reach = blur * 3f
            val hole = Path().apply {
                fillType = PathFillType.EvenOdd
                addRect(Rect(-reach, -reach, size.width + reach, size.height + reach))
                val shifted = Path().apply {
                    addOutline(outline)
                    translate(Offset(edgePx + layer.x.toPx(), edgePx + layer.y.toPx()))
                }
                addPath(shifted)
            }
            if (blur <= 0f) {
                drawPath(hole, layer.color)
            } else {
                drawIntoCanvas { canvas ->
                    val paint = Paint().apply {
                        color = layer.color
                        nativePaint.maskFilter = BlurMaskFilter(softRadius(blur), BlurMaskFilter.Blur.NORMAL)
                    }
                    canvas.drawPath(hole, paint)
                }
            }
        }
    }
}

// An attached ButtonGroup is one block: its lit top rim and its border follow the joined outline, over the Buttons,
// instead of each Button drawing a rectangle edge that the group's rounded corners then cut off.
@Composable
fun Modifier.werewolfButtonGroupFinish(layers: List<WerewolfShadowLayer>?, shape: Shape, variant: WerewolfGroupButtonVariant): Modifier {
    val theme = LocalWerewolf.current
    val insets = layers?.filter { it.inset }.orEmpty()
    val ring = if (variant == WerewolfGroupButtonVariant.DestructiveSoft) theme.colorBorderDanger else null
    if (insets.isEmpty() && ring == null) return this
    val width = theme.borderWidth
    return drawWithContent {
        drawContent()
        if (insets.isNotEmpty()) drawInsetLayers(insets, shape, 0f)
        if (ring != null) {
            val edge = width.toPx()
            val outline = shape.createOutline(size, layoutDirection, this)
            val clip = Path().apply { addOutline(outline) }
            clipPath(clip) { drawOutline(outline, ring, style = Stroke(width = edge * 2f)) }
        }
    }
}

private fun softRadius(cssBlurPx: Float): Float = ((cssBlurPx / 2f - 0.5f) / 0.57735f).coerceAtLeast(0.5f)

fun Modifier.werewolfTopBorder(width: Dp, color: Color, shape: Shape, topRadius: Dp): Modifier = drawBehind {
    val edge = width.toPx()
    val radiusPx = topRadius.toPx()
    if (radiusPx <= 0f) {
        drawRect(color = color, topLeft = Offset(0f, 0f), size = Size(size.width, edge))
    } else {
        val outline = shape.createOutline(size, layoutDirection, this)
        val clip = Path().apply { addOutline(outline) }
        clipPath(clip) {
            clipRect(left = 0f, top = 0f, right = size.width, bottom = minOf(size.height, radiusPx)) {
                drawOutline(outline, color = color, style = Stroke(width = edge * 2f))
            }
        }
    }
}

fun Modifier.werewolfSeatBackground(color: Color, seated: Boolean, tokens: WerewolfTokens, shape: Shape, picked: Boolean = false): Modifier =
    if (seated) background(Brush.verticalGradient(listOf(color, if (picked) tokens.colorBackgroundPickedBottom else tokens.colorBackgroundSeatBottom)), shape) else background(color, shape)

@Composable
fun rememberReduceMotion(): Boolean {
    val context = LocalContext.current
    val resolver = context.contentResolver
    val reduced = remember(context) { mutableStateOf(readReduceMotion(resolver)) }
    // Turning animations off in Settings while the screen is open takes effect at once, not on the next launch.
    DisposableEffect(resolver) {
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                reduced.value = readReduceMotion(resolver)
            }
        }
        val registered = runCatching {
            resolver.registerContentObserver(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, observer)
        }.isSuccess
        onDispose { if (registered) resolver.unregisterContentObserver(observer) }
    }
    return reduced.value
}

private fun readReduceMotion(resolver: ContentResolver): Boolean =
    Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

@Composable
private fun <T> werewolfSpec(reduced: Boolean): FiniteAnimationSpec<T> {
    val theme = LocalWerewolf.current
    return remember(reduced, theme.durationFastMs, theme.easeStandard) {
        if (reduced) snap() else tween(durationMillis = theme.durationFastMs, easing = theme.easeStandard.toCubicBezierEasing())
    }
}

@Composable
fun <T> rememberWerewolfExitSpec(reduced: Boolean, durationMillis: Int): FiniteAnimationSpec<T> {
    val theme = LocalWerewolf.current
    return remember(reduced, durationMillis, theme.easeExit) {
        if (reduced) snap() else tween(durationMillis = durationMillis, easing = theme.easeExit.toCubicBezierEasing())
    }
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
fun Modifier.werewolfFocusRing(visible: Boolean, shape: Shape, inside: Boolean = false, inset: Dp = 0.dp): Modifier {
    val theme = LocalWerewolf.current
    return werewolfFocusRing(color = if (visible) theme.colorFocusRing else null, shape = shape, inside = inside, inset = inset)
}

@Composable
fun Modifier.werewolfFocusRing(color: Color?, shape: Shape, inside: Boolean = false, inset: Dp = 0.dp): Modifier {
    val theme = LocalWerewolf.current
    return this.drawWithContent {
        drawContent()
        val stroke = color ?: return@drawWithContent
        val width = theme.outlineWidthFocusRing.toPx()
        val grow = if (inside) -width / 2 - inset.toPx() else theme.outlineOffsetFocusRing.toPx() + width / 2
        val outline = shape.createOutline(Size(size.width + 2 * grow, size.height + 2 * grow), layoutDirection, this)
        translate(left = -grow, top = -grow) {
            drawOutline(outline, stroke, style = Stroke(width = width))
        }
    }
}

/**
 * The border of a field, drawn inside the shape. A disabled field dashes it, as the web's disabled:border-dashed, so the
 * box reads as unavailable even where its color barely changes.
 */
fun Modifier.werewolfBorder(width: Dp, color: Color, shape: Shape, dashed: Boolean): Modifier {
    if (!dashed) return this.border(width, color, shape)
    return this.drawWithContent {
        drawContent()
        val stroke = width.toPx()
        if (stroke <= 0f) return@drawWithContent
        val outline = shape.createOutline(Size(size.width - stroke, size.height - stroke), layoutDirection, this)
        translate(left = stroke / 2, top = stroke / 2) {
            drawOutline(outline, color, style = Stroke(width = stroke, pathEffect = PathEffect.dashPathEffect(floatArrayOf(stroke * 4, stroke * 4))))
        }
    }
}

/**
 * A ring drawn flush outside the shape, as the web's ring-N box-shadow: the soft halo of a focused field, or the
 * one-dp edge of a raised surface. Unlike the focus ring it leaves no gap, so it reads as part of the box.
 * A double-width stroke on the shape's own outline, with the inside clipped away, keeps the corners concentric like the
 * web's spread; growing the outline would keep the inner radius and open a sliver at each corner.
 */
fun Modifier.werewolfRing(color: Color?, width: Dp?, shape: Shape): Modifier = this.drawWithContent {
    drawContent()
    val stroke = color ?: return@drawWithContent
    val ring = width?.toPx() ?: return@drawWithContent
    if (ring <= 0f) return@drawWithContent
    val outline = shape.createOutline(size, layoutDirection, this)
    val inside = Path().apply { addOutline(outline) }
    clipPath(inside, clipOp = ClipOp.Difference) {
        drawOutline(outline, stroke, style = Stroke(width = ring * 2))
    }
}

// An invalid control says so to TalkBack, as aria-invalid does on the web. Put it on the node TalkBack focuses: the
// clickable or toggleable root, or the text field itself.
@Composable
fun Modifier.werewolfInvalid(invalid: Boolean): Modifier {
    if (!invalid) return this
    val label = LocalWerewolfStrings.current.invalid
    return this.semantics { error(label) }
}

/**
 * A control keeps its own size in the layout, as the web's `::before` hit area does. Compose already widens the touch
 * target of every clickable, toggleable and gesture node to its minimum touch target (48dp), without moving neighbours,
 * so nothing is added here: a 28dp `sm` control stays 28dp and its neighbours keep their spacing.
 */
fun Modifier.werewolfHitArea(): Modifier = this

fun Modifier.werewolfHitArea(horizontal: Boolean, vertical: Boolean): Modifier = this

@Composable
fun Modifier.werewolfVerticalControlPadding(): Modifier {
    val theme = LocalWerewolf.current
    return this.padding(vertical = theme.spacing2xs)
}

fun Modifier.werewolfStartPull(amount: Dp): Modifier = this.layout { measurable, constraints ->
    val shift = amount.roundToPx()
    val placeable = measurable.measure(constraints)
    val width = (placeable.width - shift).coerceAtLeast(0)
    layout(width, placeable.height) {
        placeable.placeRelative(x = -shift, y = 0)
    }
}

@Composable
fun Modifier.werewolfIconMdSize(): Modifier {
    val theme = LocalWerewolf.current
    return this.size(theme.sizeIconMd)
}

@Composable
fun WerewolfTokenAvatarSlot(content: @Composable () -> Unit) {
    val theme = LocalWerewolf.current
    Box(
        modifier = Modifier
            .werewolfStartPull(theme.spacingXs)
            .size(theme.sizeInlineXs)
            .clearAndSetSemantics {},
        contentAlignment = Alignment.Center,
    ) {
        CompositionLocalProvider(
            LocalWerewolfAvatarOverride provides WerewolfAvatarOverride(
                size = theme.sizeInlineXs,
                fontSize = theme.fontSizeXs,
            ),
        ) {
            content()
        }
    }
}

@Composable
fun WerewolfTightColumn(
    compact: Boolean = false,
    content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit,
) {
    val theme = LocalWerewolf.current
    androidx.compose.foundation.layout.Column(
        verticalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(if (compact) theme.spacing2xs else theme.spacingXs),
        content = content,
    )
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

// Android draws the solid surface until backdrop blur passes its device spike, layered with the chrome rim and hairline.
// The drop is the web's (GLASS_DROP in the tokens' tailwind.mjs): 1dp down, 3dp blur, faint under all light glass; in
// dark only a control (control = true) keeps it.
@Composable
fun Modifier.werewolfGlass(shape: Shape, fill: Color, control: Boolean = false): Modifier {
    val theme = LocalWerewolf.current
    val isDark = theme.colorBackgroundPage.luminance() < 0.5f
    val base = if (fill == Color.Transparent) theme.colorBackgroundSurface else fill
    val rim = Brush.verticalGradient(
        0f to theme.colorOverlayHighlightOnMaterial,
        0.35f to Color.Transparent,
        0.65f to Color.Transparent,
        1f to theme.colorOverlayHighlightOnMaterial.copy(alpha = theme.colorOverlayHighlightOnMaterial.alpha * 0.7f),
    )
    val dropAlpha = if (isDark) (if (control) 0.28f else 0f) else 0.06f
    val drop = if (dropAlpha > 0f) {
        listOf(WerewolfShadowLayer(Color.Black.copy(alpha = dropAlpha), 0.dp, 1.dp, 3.dp, 0.dp, false))
    } else {
        null
    }
    return this
        .werewolfShadow(drop, shape)
        .background(base, shape)
        .drawWithContent {
            drawContent()
            val outline = shape.createOutline(size, layoutDirection, this)
            val clip = Path().apply { addOutline(outline) }
            clipPath(clip) {
                drawOutline(outline, rim, style = Stroke(width = 2.5f * density))
            }
            drawOutline(outline, theme.colorBorderMaterialEdge, style = Stroke(width = 0.5.dp.toPx()))
        }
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
    return this.widthIn(max = theme.sizePanelLg).fillMaxWidth()
}

/** Hangs a mark from a point of its anchor and gives it no room there, so a wider one grows away from the point. */
fun Modifier.werewolfHungAt(start: Dp, top: Dp): Modifier = layout { measurable, _ ->
    val mark = measurable.measure(Constraints())
    layout(0, 0) {
        // Mirrored by hand: placeRelative leaves a mark as it is in a layout with no width.
        val x = if (layoutDirection == LayoutDirection.Ltr) start.roundToPx() else -start.roundToPx() - mark.width
        mark.place(x, top.roundToPx())
    }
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
    val spec = remember(reduced, durationMillis, easing) {
        if (reduced) snap() else tween<Float>(durationMillis = durationMillis, easing = easing.toCubicBezierEasing())
    }
    val angle by animateFloatAsState(
        targetValue = if (open) 180f else 0f,
        animationSpec = spec,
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

// Every child takes an equal share of the row's width, with spacing between neighbours. A child shorter than the
// tallest one sits where verticalAlignment puts it.
@Composable
fun WerewolfEqualRow(
    modifier: Modifier = Modifier,
    spacing: Dp = 0.dp,
    verticalAlignment: Alignment.Vertical = Alignment.Top,
    content: @Composable () -> Unit,
) {
    Layout(content = content, modifier = modifier) { measurables, constraints ->
        val count = measurables.size
        if (count == 0) return@Layout layout(constraints.minWidth, constraints.minHeight) {}
        val gap = spacing.roundToPx().coerceAtLeast(0)
        val gaps = gap * (count - 1)
        val hasMax = constraints.hasBoundedWidth
        val available = if (hasMax) (constraints.maxWidth - gaps).coerceAtLeast(0) else 0
        val columnWidth = if (hasMax) available / count else 0
        val remainder = if (hasMax) available - columnWidth * count else 0
        val placeables = measurables.mapIndexed { index, measurable ->
            val width = columnWidth + if (index < remainder) 1 else 0
            val childConstraints = if (hasMax) {
                constraints.copy(minWidth = width, maxWidth = width, minHeight = 0)
            } else {
                constraints.copy(minWidth = 0, minHeight = 0)
            }
            measurable.measure(childConstraints)
        }
        val totalWidth = if (hasMax) constraints.maxWidth else placeables.sumOf { it.width } + gaps
        val height = placeables.maxOfOrNull { it.height } ?: 0
        layout(totalWidth, height) {
            var x = 0
            for (placeable in placeables) {
                placeable.placeRelative(x, verticalAlignment.align(placeable.height, height))
                x += placeable.width + gap
            }
        }
    }
}

@Immutable
data class WerewolfAvatarOverride(
    val size: Dp,
    val fontSize: TextUnit? = null,
    val hideText: Boolean = false,
)

val LocalWerewolfAvatarOverride = compositionLocalOf<WerewolfAvatarOverride?> { null }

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
    showText: Boolean = true,
    tile: @Composable (Int) -> Unit,
    more: @Composable (Int) -> Unit,
) {
    val theme = LocalWerewolf.current
    val many = count > 4
    val shownCount = minOf(maxOf(0, count), if (many) 3 else 4)
    val tileCount = shownCount + if (many) 1 else 0
    val rest = maxOf(0, count - 3)
    Box(modifier = modifier.size(rootSize)) {
        if (tileCount == 1) {
            CompositionLocalProvider(LocalWerewolfAvatarOverride provides WerewolfAvatarOverride(size = rootSize)) {
                Box(
                    modifier = Modifier
                        .size(rootSize)
                        .clip(CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    tile(0)
                }
            }
        } else if (tileCount > 1) {
            val tileSize = rootSize * (if (tileCount == 2) 0.64f else 0.56f)
            val far = rootSize - tileSize
            val ringBoxSize = tileSize + ringWidth * 2
            val tileOverride = WerewolfAvatarOverride(size = tileSize, fontSize = theme.fontSizeXs, hideText = !showText)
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
            CompositionLocalProvider(LocalWerewolfAvatarOverride provides tileOverride) {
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

/**
 * A rounded rectangle whose corners ease into the straight edges, the way the iOS continuous corner does.
 * Each corner spends (1 + smoothing) * radius of the edge on its curve: a short cubic into a circular arc and a
 * short cubic out. Smoothing 0 draws the plain circular arc. Compose has no continuous corner of its own.
 */
@Immutable
class WerewolfCornerShape(
    private val topStart: Dp,
    private val topEnd: Dp,
    private val bottomEnd: Dp,
    private val bottomStart: Dp,
    private val smoothing: Float,
) : Shape {
    constructor(radius: Dp, smoothing: Float) : this(radius, radius, radius, radius, smoothing)

    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val rtl = layoutDirection == LayoutDirection.Rtl
        val topLeft = with(density) { (if (rtl) topEnd else topStart).toPx() }
        val topRight = with(density) { (if (rtl) topStart else topEnd).toPx() }
        val bottomRight = with(density) { (if (rtl) bottomStart else bottomEnd).toPx() }
        val bottomLeft = with(density) { (if (rtl) bottomEnd else bottomStart).toPx() }
        val w = size.width
        val h = size.height
        val budget = minOf(w, h) / 2f
        val path = Path()
        // Each corner is drawn in its own frame: the vertex is the origin, x runs back along the edge the path
        // arrives on, y runs forward along the edge it leaves on. The four maps turn that frame into the rectangle.
        val tl = WerewolfCorner(topLeft, smoothing, budget)
        val tr = WerewolfCorner(topRight, smoothing, budget)
        val br = WerewolfCorner(bottomRight, smoothing, budget)
        val bl = WerewolfCorner(bottomLeft, smoothing, budget)
        path.moveTo(tl.extent, 0f)
        path.lineTo(w - tr.extent, 0f)
        tr.draw(path) { x, y -> Offset(w - x, y) }
        path.lineTo(w, h - br.extent)
        br.draw(path) { x, y -> Offset(w - y, h - x) }
        path.lineTo(bl.extent, h)
        bl.draw(path) { x, y -> Offset(x, h - y) }
        path.lineTo(0f, tl.extent)
        tl.draw(path) { x, y -> Offset(y, x) }
        path.close()
        return Outline.Generic(path)
    }
}

/** The shape generated components use: the theme's corner smoothing, read where the shape is made. */
@Composable
fun werewolfCornerShape(radius: Dp): Shape = werewolfCornerShape(radius, radius, radius, radius)

@Composable
fun werewolfCornerShape(topStart: Dp, topEnd: Dp, bottomEnd: Dp, bottomStart: Dp): Shape {
    val smoothing = LocalWerewolf.current.cornerSmoothing
    return remember(topStart, topEnd, bottomEnd, bottomStart, smoothing) {
        WerewolfCornerShape(topStart, topEnd, bottomEnd, bottomStart, smoothing)
    }
}

private class WerewolfCorner(radius: Float, smoothing: Float, budget: Float) {
    private val r = radius.coerceIn(0f, budget)
    // A corner that has no room for its smoothing gives it up first, so a radius of half the side stays a circle.
    private val s = if (r <= 0f) 0f else smoothing.coerceIn(0f, 1f).coerceAtMost(budget / r - 1f).coerceAtLeast(0f)
    val extent = (1f + s) * r

    fun draw(path: Path, map: (Float, Float) -> Offset) {
        if (r <= 0f) {
            val vertex = map(0f, 0f)
            path.lineTo(vertex.x, vertex.y)
            return
        }
        // theta: how far each cubic turns the edge; beta: what is left of the 90 degrees for the circular arc.
        val theta = (PI / 4.0 * s).toFloat()
        val beta = (PI / 2.0).toFloat() - 2f * theta
        val arcSpan = sqrt(2f) * r * sin(beta / 2f)
        val c = r * tan(theta / 2f) * cos(theta)
        val d = c * tan(theta)
        val b = (extent - arcSpan - c - d) / 3f
        val a = 2f * b
        val p3 = Offset(r * (1f - sin(theta)), r * (1f - cos(theta)))
        val p4 = Offset(p3.y, p3.x)
        val handle = (4.0 / 3.0 * tan(beta / 4.0) * r).toFloat()
        fun cubic(c1: Offset, c2: Offset, end: Offset) {
            val m1 = map(c1.x, c1.y)
            val m2 = map(c2.x, c2.y)
            val me = map(end.x, end.y)
            path.cubicTo(m1.x, m1.y, m2.x, m2.y, me.x, me.y)
        }
        cubic(Offset(extent - a, 0f), Offset(extent - a - b, 0f), p3)
        cubic(
            Offset(p3.x - handle * cos(theta), p3.y + handle * sin(theta)),
            Offset(p4.x + handle * sin(theta), p4.y - handle * cos(theta)),
            p4,
        )
        cubic(Offset(0f, extent - a - b), Offset(0f, extent - a), Offset(0f, extent))
    }
}

// One selection mark that moves between the items of a group (structure `slides`). Each item reports where it sits;
// the selected item draws the mark and, when it takes over from another item, starts it at that item's place and
// width and moves it home. The first placement and a resize place it at once.
@Stable
class WerewolfMarkSlide internal constructor() {
    internal val bounds = HashMap<String, Rect>()
    internal var shown: String? = null
}

@Composable
fun rememberWerewolfMarkSlide(): WerewolfMarkSlide = remember { WerewolfMarkSlide() }

fun Modifier.werewolfMarkBounds(slide: WerewolfMarkSlide?, key: String): Modifier =
    if (slide == null) this else onPlaced { slide.bounds[key] = it.boundsInRoot() }

// durationMillis is null under reduced motion, so the mark jumps.
@Composable
fun Modifier.werewolfSlidingMark(slide: WerewolfMarkSlide?, key: String, durationMillis: Int?, easing: Easing): Modifier {
    if (slide == null) return this
    val start = remember(key) {
        val from = slide.shown?.let { slide.bounds[it] }
        val to = slide.bounds[key]
        if (from == null || to == null || durationMillis == null || from == to) null
        else floatArrayOf(from.left - to.left, from.top - to.top, from.width - to.width, from.height - to.height)
    }
    SideEffect { slide.shown = key }
    val shiftX = remember(key) { Animatable(start?.get(0) ?: 0f) }
    val shiftY = remember(key) { Animatable(start?.get(1) ?: 0f) }
    val growX = remember(key) { Animatable(start?.get(2) ?: 0f) }
    val growY = remember(key) { Animatable(start?.get(3) ?: 0f) }
    LaunchedEffect(key) {
        if (start != null && durationMillis != null) {
            launch { shiftX.animateTo(0f, tween(durationMillis = durationMillis, easing = easing)) }
            launch { shiftY.animateTo(0f, tween(durationMillis = durationMillis, easing = easing)) }
            launch { growX.animateTo(0f, tween(durationMillis = durationMillis, easing = easing)) }
            growY.animateTo(0f, tween(durationMillis = durationMillis, easing = easing))
        }
    }
    return layout { measurable, constraints ->
        val width = (constraints.maxWidth + growX.value).roundToInt().coerceAtLeast(0)
        val height = if (constraints.hasBoundedHeight) (constraints.maxHeight + growY.value).roundToInt().coerceAtLeast(0) else null
        val placeable = measurable.measure(
            if (height != null) constraints.copy(minWidth = width, maxWidth = width, minHeight = height, maxHeight = height)
            else constraints.copy(minWidth = width, maxWidth = width),
        )
        layout(constraints.maxWidth, if (constraints.hasBoundedHeight) constraints.maxHeight else placeable.height) {
            placeable.place(shiftX.value.roundToInt(), shiftY.value.roundToInt())
        }
    }
}

fun Modifier.werewolfTrackBackground(color: Color, heat: Boolean, tokens: WerewolfTokens, shape: Shape): Modifier =
    if (heat) background(Brush.horizontalGradient(listOf(color, tokens.colorAccent)), shape) else background(color, shape)

/** True inside a Dialog footer: a vertical ButtonGroup there fills the width, as stacked actions do on the web. */
val LocalWerewolfFooter = staticCompositionLocalOf { false }

enum class WerewolfGroupButtonSize {
    Sm,
    Md,
    Lg,
    Xl,
}

enum class WerewolfGroupButtonVariant {
    Secondary,
    Solid,
    Soft,
    Ghost,
    Destructive,
    DestructiveSoft,
}

data class WerewolfButtonGroupContext(
    val attached: Boolean = false,
    val isVertical: Boolean = false,
    val fillsWidth: Boolean = false,
    val size: WerewolfGroupButtonSize = WerewolfGroupButtonSize.Lg,
    val variant: WerewolfGroupButtonVariant = WerewolfGroupButtonVariant.Secondary,
    val focus: WerewolfButtonGroupFocus? = null,
)

/**
 * Tells an attached group which of its buttons has keyboard focus. The group clips its buttons to its own rounded
 * outline, which would cut that button's ring and let the next button cover it, so the group draws the ring itself.
 */
@Stable
class WerewolfButtonGroupFocus {
    internal var group: LayoutCoordinates? = null
    internal var item by mutableStateOf<WerewolfButtonGroupItemRef?>(null)
}

internal class WerewolfButtonGroupItemRef {
    var coordinates: LayoutCoordinates? = null
}

@Composable
fun Modifier.werewolfButtonGroupFocusBounds(active: Boolean): Modifier {
    val focus = LocalWerewolfButtonGroup.current?.focus ?: return this
    val ref = remember { WerewolfButtonGroupItemRef() }
    DisposableEffect(focus, active) {
        if (active) focus.item = ref
        onDispose { if (focus.item === ref) focus.item = null }
    }
    return this.onPlaced { ref.coordinates = it }
}

// Drawn above the clip and every button, as the web lifts the focused button. Corners on the group's edge follow the
// group's radius; inner corners stay square like the attached button.
@Composable
fun Modifier.werewolfButtonGroupFocusRing(focus: WerewolfButtonGroupFocus, cornerRadius: Dp): Modifier {
    val theme = LocalWerewolf.current
    return this.onPlaced { focus.group = it }.drawWithContent {
        drawContent()
        val item = focus.item?.coordinates ?: return@drawWithContent
        val group = focus.group ?: return@drawWithContent
        if (!item.isAttached || !group.isAttached) return@drawWithContent
        val box = group.localBoundingBoxOf(item, clipBounds = false)
        val width = theme.outlineWidthFocusRing.toPx()
        val grow = theme.outlineOffsetFocusRing.toPx() + width / 2
        val edge = 0.5f
        val left = box.left <= edge
        val right = box.right >= size.width - edge
        val top = box.top <= edge
        val bottom = box.bottom >= size.height - edge
        val round = CornerRadius(cornerRadius.toPx() + grow)
        val ring = RoundRect(
            rect = box.inflate(grow),
            topLeft = if (top && left) round else CornerRadius.Zero,
            topRight = if (top && right) round else CornerRadius.Zero,
            bottomRight = if (bottom && right) round else CornerRadius.Zero,
            bottomLeft = if (bottom && left) round else CornerRadius.Zero,
        )
        drawPath(Path().apply { addRoundRect(ring) }, theme.colorFocusRing, style = Stroke(width = width))
    }
}

val LocalWerewolfButtonGroup = staticCompositionLocalOf<WerewolfButtonGroupContext?> { null }

@Composable
fun WerewolfButtonGroupContainer(
    attached: Boolean,
    isVertical: Boolean,
    fullWidth: Boolean,
    spacing: Dp,
    showSeam: Boolean,
    modifier: Modifier = Modifier,
    variant: WerewolfGroupButtonVariant? = null,
    content: @Composable () -> Unit,
) {
    val theme = LocalWerewolf.current
    val seams = remember { ArrayList<Pair<Float, Float>>() }
    Layout(
        content = content,
        modifier = modifier.drawWithContent {
            drawContent()
            if (attached && showSeam) {
                val strokePx = theme.borderWidth.toPx()
                val seamPaint = if (variant == WerewolfGroupButtonVariant.DestructiveSoft) theme.colorBorderDanger else theme.colorBorder
                for ((pos, length) in seams) {
                    if (isVertical) {
                        drawRect(seamPaint, topLeft = Offset(0f, pos - strokePx / 2f), size = Size(length, strokePx))
                    } else {
                        // Seams are measured left to right; placeRelative mirrors the buttons in RTL, so mirror the seam too.
                        val x = if (layoutDirection == LayoutDirection.Rtl) size.width - pos else pos
                        drawRect(seamPaint, topLeft = Offset(x - strokePx / 2f, 0f), size = Size(strokePx, length))
                    }
                }
            }
        },
    ) { measurables, constraints ->
        if (measurables.isEmpty()) {
            seams.clear()
            return@Layout layout(constraints.minWidth, constraints.minHeight) {}
        }
        val gap = if (attached) 0 else spacing.roundToPx().coerceAtLeast(0)
        val seamPx = theme.borderWidth.roundToPx().coerceAtLeast(1)
        if (!isVertical) {
            val rowHeightHint = measurables.maxOfOrNull { it.minIntrinsicHeight(constraints.maxWidth) } ?: 0
            val placeables = if (fullWidth && constraints.hasBoundedWidth) {
                val gaps = gap * (measurables.size - 1)
                val isSep = measurables.map { it.maxIntrinsicWidth(rowHeightHint) <= seamPx * 2 }
                val sepWidth = measurables.indices.filter { isSep[it] }.sumOf { measurables[it].maxIntrinsicWidth(rowHeightHint).coerceAtLeast(seamPx) }
                val btnCount = isSep.count { !it }.coerceAtLeast(1)
                val available = (constraints.maxWidth - gaps - sepWidth).coerceAtLeast(0)
                val colWidth = available / btnCount
                var rem = available - colWidth * btnCount
                measurables.mapIndexed { idx, m ->
                    if (isSep[idx]) {
                        val w = m.maxIntrinsicWidth(rowHeightHint).coerceAtLeast(seamPx)
                        m.measure(constraints.copy(minWidth = w, maxWidth = w, minHeight = rowHeightHint, maxHeight = rowHeightHint.coerceAtLeast(constraints.minHeight)))
                    } else {
                        val extra = if (rem > 0) { rem--; 1 } else 0
                        val w = colWidth + extra
                        m.measure(constraints.copy(minWidth = w, maxWidth = w, minHeight = 0))
                    }
                }
            } else {
                measurables.map { m ->
                    val isSep = m.maxIntrinsicWidth(rowHeightHint) <= seamPx * 2
                    if (isSep) {
                        m.measure(constraints.copy(minWidth = 0, minHeight = rowHeightHint, maxHeight = rowHeightHint.coerceAtLeast(constraints.minHeight)))
                    } else {
                        m.measure(constraints.copy(minWidth = 0, minHeight = 0))
                    }
                }
            }
            val totalWidth = if (fullWidth && constraints.hasBoundedWidth) constraints.maxWidth else placeables.sumOf { it.width } + gap * (placeables.size - 1)
            val totalHeight = placeables.maxOfOrNull { it.height } ?: 0
            seams.clear()
            var x = 0
            for (i in placeables.indices) {
                val p = placeables[i]
                if (i < placeables.size - 1 && attached && p.width > seamPx * 2 && placeables[i + 1].width > seamPx * 2) {
                    seams.add((x + p.width).toFloat() to totalHeight.toFloat())
                }
                x += p.width + gap
            }
            layout(totalWidth.coerceIn(constraints.minWidth, constraints.maxWidth), totalHeight.coerceIn(constraints.minHeight, constraints.maxHeight)) {
                var px = 0
                for (p in placeables) {
                    p.placeRelative(px, (totalHeight - p.height) / 2)
                    px += p.width + gap
                }
            }
        } else {
            val columnWidth = if (fullWidth && constraints.hasBoundedWidth) {
                constraints.maxWidth
            } else {
                val intrinsic = measurables.maxOfOrNull { it.maxIntrinsicWidth(constraints.maxHeight) } ?: 0
                intrinsic.coerceIn(constraints.minWidth, constraints.maxWidth)
            }
            val placeables = measurables.map { it.measure(constraints.copy(minWidth = columnWidth, maxWidth = columnWidth, minHeight = 0)) }
            val totalHeight = placeables.sumOf { it.height } + gap * (placeables.size - 1)
            seams.clear()
            var y = 0
            for (i in placeables.indices) {
                val p = placeables[i]
                if (i < placeables.size - 1 && attached && p.height > seamPx * 2 && placeables[i + 1].height > seamPx * 2) {
                    seams.add((y + p.height).toFloat() to columnWidth.toFloat())
                }
                y += p.height + gap
            }
            layout(columnWidth, totalHeight.coerceIn(constraints.minHeight, constraints.maxHeight)) {
                var py = 0
                for (p in placeables) {
                    p.placeRelative(0, py)
                    py += p.height + gap
                }
            }
        }
    }
}

/** The web's h-lh slot: a control sits centered on the first line of its label, even when it is taller than the line. */
fun Modifier.werewolfFirstLineSlot(lineHeight: Dp): Modifier = this.layout { measurable, constraints ->
    val placeable = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0))
    val slot = lineHeight.roundToPx()
    layout(placeable.width, slot) { placeable.placeRelative(0, (slot - placeable.height) / 2) }
}

fun werewolfLineHeightSp(fontSize: TextUnit, tokens: WerewolfTokens): TextUnit = when (fontSize) {
    tokens.fontSizeXs -> tokens.lineHeightXs
    tokens.fontSizeSm -> tokens.lineHeightSm
    tokens.fontSizeMd -> tokens.lineHeightMd
    tokens.fontSizeLg -> tokens.lineHeightLg
    tokens.fontSizeXl -> tokens.lineHeightXl
    else -> tokens.lineHeightSm
}

@Composable
fun werewolfLineHeightFor(fontSize: TextUnit, tokens: WerewolfTokens): Dp =
    with(LocalDensity.current) { werewolfLineHeightSp(fontSize, tokens).toDp() }

/** Grows the box by amount on every side without moving its neighbours, so a scroll area keeps a ring or shadow just outside its content from being clipped. */
fun Modifier.werewolfBleed(amount: Dp): Modifier = this.layout { measurable, constraints ->
    val bleed = amount.roundToPx()
    val placeable = measurable.measure(constraints.offset(horizontal = bleed * 2, vertical = bleed * 2))
    layout(placeable.width - bleed * 2, placeable.height - bleed * 2) { placeable.place(-bleed, -bleed) }
}
