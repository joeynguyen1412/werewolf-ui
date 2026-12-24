// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.activity.compose.BackHandler
import androidx.activity.compose.PredictiveBackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.absoluteOffset
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsBottomHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.input.pointer.PointerEventType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.layout.positionInRoot
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.dismiss
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.werewolfui.tokens.WerewolfTokens
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt
enum class WerewolfOverlaySide {
    Top,
    Right,
    Bottom,
    Left,
}

enum class WerewolfOverlayAlign {
    Start,
    Center,
    End,
}

enum class WerewolfLayer {
    Popover,
    Menu,
    Sheet,
    Dialog,
}

object WerewolfLayerOrder {
    const val Popover = 0
    const val Menu = 0
    const val Sheet = 1
    const val Dialog = 2
    const val Toast = 3
    const val Tooltip = 4

    fun of(layer: WerewolfLayer): Int = when (layer) {
        WerewolfLayer.Popover -> Popover
        WerewolfLayer.Menu -> Menu
        WerewolfLayer.Sheet -> Sheet
        WerewolfLayer.Dialog -> Dialog
    }
}

enum class WerewolfDetent(val fraction: Float) {
    Sm(1f / 3f),
    Md(1f / 2f),
    Lg(3f / 4f),
    Full(1f),
}

enum class WerewolfLayerSurface {
    Scrim,
    Popover,
    Menu,
    Sheet,
    Dialog,
    Toast,
    Tooltip,
}

object WerewolfLayerMotion {
    const val DialogScale = 0.95f

    fun enterMillis(surface: WerewolfLayerSurface, theme: WerewolfTokens): Int = when (surface) {
        WerewolfLayerSurface.Scrim, WerewolfLayerSurface.Sheet, WerewolfLayerSurface.Dialog -> theme.durationSlowMs
        WerewolfLayerSurface.Popover, WerewolfLayerSurface.Menu, WerewolfLayerSurface.Toast -> theme.durationMediumMs
        WerewolfLayerSurface.Tooltip -> theme.durationFastMs
    }

    fun exitMillis(surface: WerewolfLayerSurface, theme: WerewolfTokens): Int = when (surface) {
        WerewolfLayerSurface.Scrim, WerewolfLayerSurface.Dialog, WerewolfLayerSurface.Popover, WerewolfLayerSurface.Menu, WerewolfLayerSurface.Tooltip -> theme.durationFastMs
        WerewolfLayerSurface.Sheet, WerewolfLayerSurface.Toast -> theme.durationMediumMs
    }

    fun hiddenScale(surface: WerewolfLayerSurface, reduced: Boolean): Float {
        if (reduced) return 1f
        return if (surface == WerewolfLayerSurface.Dialog || surface == WerewolfLayerSurface.Popover || surface == WerewolfLayerSurface.Menu) DialogScale else 1f
    }

    fun hiddenOffsetFraction(surface: WerewolfLayerSurface, reduced: Boolean): Float {
        if (reduced) return 0f
        return if (surface == WerewolfLayerSurface.Sheet || surface == WerewolfLayerSurface.Toast) 1f else 0f
    }

    fun spec(surface: WerewolfLayerSurface, shown: Boolean, theme: WerewolfTokens): AnimationSpec<Float> {
        val easing = if (shown) theme.easeEnter else theme.easeExit
        val millis = if (shown) enterMillis(surface, theme) else exitMillis(surface, theme)
        return tween(durationMillis = millis, easing = easing.toCubicBezierEasing())
    }
}

object WerewolfSheetDismiss {
    const val HeightFraction = 0.25f
    val Distance = 80.dp
    val Velocity = 500.dp
}

val LocalWerewolfBottomInset = compositionLocalOf { 0.dp }

val LocalWerewolfInLayer = compositionLocalOf { false }

val LocalWerewolfBottomInsetReporter = compositionLocalOf<(Dp) -> Unit> { { } }

/** A custom surface owns its placement. Returning null preserves the default slide. */
interface WerewolfSheetStyle {
    @Composable fun surface(progress: Float, dragOffsetPx: Float): Modifier? = null
    @Composable fun viewport(scroll: ScrollState): Modifier = Modifier
}

val LocalWerewolfSheetStyle = compositionLocalOf<WerewolfSheetStyle?> { null }

internal class WerewolfLayerSpec(
    val layer: WerewolfLayer,
    val title: String,
    val detent: WerewolfDetent,
    val dismissOnScrim: Boolean,
    val swipeToDismiss: Boolean,
    val dismissLabel: String,
    val modal: Boolean,
    val side: WerewolfOverlaySide,
    val align: WerewolfOverlayAlign,
    val anchorBounds: Rect?,
    val sheetStyle: WerewolfSheetStyle?,
    val onDismissRequest: () -> Unit,
    val content: @Composable () -> Unit,
)

internal class WerewolfLayerEntry(val id: Long, val spec: State<WerewolfLayerSpec>) {
    var closing by mutableStateOf(false)
}

internal class WerewolfTooltipEntry(
    val id: Long,
    var anchor: Rect,
    var side: WerewolfOverlaySide,
    var align: WerewolfOverlayAlign,
    var content: @Composable () -> Unit,
) {
    var closing by mutableStateOf(false)
}

internal class WerewolfLayerCenter {
    val entries = mutableStateListOf<WerewolfLayerEntry>()
    var tooltip by mutableStateOf<WerewolfTooltipEntry?>(null)
    private var next = 0L

    val hasModal: Boolean get() = entries.any { !it.closing && it.spec.value.modal }

    fun open(spec: State<WerewolfLayerSpec>): WerewolfLayerEntry {
        val entry = WerewolfLayerEntry(next++, spec)
        entries.add(entry)
        return entry
    }

    fun close(entry: WerewolfLayerEntry) {
        entry.closing = true
    }

    fun remove(entry: WerewolfLayerEntry) {
        entries.remove(entry)
    }

    fun showTooltip(
        id: Long?,
        anchor: Rect,
        side: WerewolfOverlaySide,
        align: WerewolfOverlayAlign,
        content: @Composable () -> Unit,
    ): Long {
        val assigned = id ?: next++
        tooltip = WerewolfTooltipEntry(assigned, anchor, side, align, content)
        return assigned
    }

    fun hideTooltip(id: Long) {
        val current = tooltip ?: return
        if (current.id == id) current.closing = true
    }

    fun removeTooltip(id: Long) {
        if (tooltip?.id == id) tooltip = null
    }
}

internal val LocalWerewolfLayerCenter = staticCompositionLocalOf<WerewolfLayerCenter?> { null }

@Composable
fun WerewolfLayerHost(content: @Composable () -> Unit) {
    val center = remember { WerewolfLayerCenter() }
    val toaster = remember { WerewolfToaster() }
    var reported by remember { mutableStateOf(0.dp) }
    val explicitInset = LocalWerewolfBottomInset.current
    val resolvedBottomInset = if (explicitInset > 0.dp) explicitInset else reported
    var hostSize by remember { mutableStateOf(IntSize.Zero) }
    var hostOrigin by remember { mutableStateOf(Offset.Zero) }
    CompositionLocalProvider(
        LocalWerewolfLayerCenter provides center,
        LocalWerewolfToaster provides toaster,
        LocalWerewolfBottomInsetReporter provides { reported = it },
    ) {
        Box(
            Modifier
                .fillMaxSize()
                .onSizeChanged { hostSize = it }
                .onGloballyPositioned { hostOrigin = it.positionInWindow() },
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .imePadding()
                    .then(if (center.hasModal) Modifier.clearAndSetSemantics { } else Modifier),
            ) {
                CompositionLocalProvider(LocalWerewolfBottomInset provides resolvedBottomInset) {
                    WerewolfBackdropSource(content)
                }
            }
            for (entry in center.entries.sortedBy { WerewolfLayerOrder.of(it.spec.value.layer) }) {
                key(entry.id) {
                    Box(Modifier.fillMaxSize().zIndex(WerewolfLayerOrder.of(entry.spec.value.layer).toFloat())) {
                        WerewolfLayerView(entry, center, hostOrigin)
                    }
                }
            }
            Box(Modifier.fillMaxSize().zIndex(WerewolfLayerOrder.Toast.toFloat())) {
                WerewolfToastHost(toaster, reported)
            }
            center.tooltip?.let { tip ->
                key(tip.id) {
                    Box(Modifier.fillMaxSize().zIndex(WerewolfLayerOrder.Tooltip.toFloat()), contentAlignment = AbsoluteAlignment.TopLeft) {
                        WerewolfTooltipOverlay(tip, center, hostSize, hostOrigin)
                    }
                }
            }
        }
    }
}

@Composable
fun WerewolfPopoverAnchor(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    modal: Boolean = false,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center,
    trigger: @Composable () -> Unit,
    content: @Composable () -> Unit,
) {
    var anchorBounds by remember { mutableStateOf<Rect?>(null) }
    Box(
        modifier = modifier.onGloballyPositioned { coords ->
            anchorBounds = coords.boundsInWindow()
        },
    ) {
        trigger()
    }
    WerewolfPresent(
        open = open,
        layer = WerewolfLayer.Popover,
        title = "",
        onDismissRequest = { onOpenChange(false) },
        modal = modal,
        side = side,
        align = align,
        anchorBounds = anchorBounds,
        content = content,
    )
}

@Composable
fun WerewolfPresent(
    open: Boolean,
    layer: WerewolfLayer,
    title: String,
    onDismissRequest: () -> Unit,
    detent: WerewolfDetent = WerewolfDetent.Md,
    dismissOnScrim: Boolean = true,
    swipeToDismiss: Boolean = true,
    dismissLabel: String = LocalWerewolfStrings.current.close,
    modal: Boolean = true,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center,
    anchorBounds: Rect? = null,
    content: @Composable () -> Unit,
) {
    val center = LocalWerewolfLayerCenter.current
        ?: error("WerewolfPresent needs WerewolfTheme or WerewolfLayerHost above it.")
    val spec = rememberUpdatedState(
        WerewolfLayerSpec(layer, title, detent, dismissOnScrim, swipeToDismiss, dismissLabel, modal, side, align, anchorBounds, LocalWerewolfSheetStyle.current, onDismissRequest, content),
    )
    DisposableEffect(open) {
        val entry = if (open) center.open(spec) else null
        onDispose { entry?.let { center.close(it) } }
    }
}

@Composable
private fun WerewolfLayerView(entry: WerewolfLayerEntry, center: WerewolfLayerCenter, hostOrigin: Offset) {
    val theme = LocalWerewolf.current
    val spec = entry.spec.value
    val reduced = rememberReduceMotion()
    var appeared by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { appeared = true }
    val shown = appeared && !entry.closing
    val surface = when (spec.layer) {
        WerewolfLayer.Popover -> WerewolfLayerSurface.Popover
        WerewolfLayer.Menu -> WerewolfLayerSurface.Menu
        WerewolfLayer.Sheet -> WerewolfLayerSurface.Sheet
        WerewolfLayer.Dialog -> WerewolfLayerSurface.Dialog
    }
    val dragged = remember { Animatable(0f) }
    var sheetHeight by remember { mutableStateOf(0) }

    LaunchedEffect(entry.closing) {
        if (entry.closing) {
            val millis = maxOf(
                WerewolfLayerMotion.exitMillis(WerewolfLayerSurface.Scrim, theme),
                WerewolfLayerMotion.exitMillis(surface, theme),
            )
            delay(millis.toLong())
            center.remove(entry)
        }
    }

    val sheetSpring = remember {
        spring<Float>(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMediumLow)
    }

    if (spec.layer == WerewolfLayer.Sheet) {
        PredictiveBackHandler(enabled = !entry.closing) { progressFlow ->
            try {
                progressFlow.collect { backEvent ->
                    if (!reduced && sheetHeight > 0) {
                        dragged.snapTo(backEvent.progress * sheetHeight * WerewolfSheetDismiss.HeightFraction)
                    }
                }
                spec.onDismissRequest()
            } catch (_: CancellationException) {
                if (reduced) dragged.snapTo(0f) else dragged.animateTo(0f, sheetSpring)
            }
        }
    } else {
        BackHandler(enabled = !entry.closing) { spec.onDismissRequest() }
    }

    val scrimProgress by animateFloatAsState(
        targetValue = if (shown) 1f else 0f,
        animationSpec = WerewolfLayerMotion.spec(WerewolfLayerSurface.Scrim, shown, theme),
        label = "werewolfScrim",
    )
    val progress by animateFloatAsState(
        targetValue = if (shown) 1f else 0f,
        animationSpec = WerewolfLayerMotion.spec(surface, shown, theme),
        label = "werewolfLayer",
    )
    val dragFade = if (sheetHeight > 0) (1f - dragged.value / sheetHeight).coerceIn(0f, 1f) else 1f
    val hiddenOffset = WerewolfLayerMotion.hiddenOffsetFraction(surface, reduced)
    val hiddenScale = WerewolfLayerMotion.hiddenScale(surface, reduced)

    Box(Modifier.fillMaxSize()) {
        Box(
            Modifier
                .fillMaxSize()
                .then(
                    if (spec.modal) {
                        Modifier
                            .graphicsLayer { alpha = scrimProgress * dragFade }
                            .background(theme.colorOverlayScrim)
                    } else {
                        Modifier
                    },
                )
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClickLabel = if (spec.dismissOnScrim) spec.dismissLabel else null,
                ) { if (spec.dismissOnScrim) spec.onDismissRequest() }
                // The scrim only catches touches outside the surface. TalkBack would land on it as a screen sized,
                // unnamed control; it closes the layer with Back and the surface's own dismiss action instead.
                .semantics { hideFromAccessibility() },
        )
        when (spec.layer) {
            WerewolfLayer.Popover, WerewolfLayer.Menu -> WerewolfPopoverSurface(
                spec = spec,
                hostOrigin = hostOrigin,
                progress = progress,
                hiddenScale = hiddenScale,
            )
            WerewolfLayer.Sheet -> WerewolfSheetSurface(
                spec = spec,
                dragged = dragged,
                progress = progress,
                hiddenOffset = hiddenOffset,
                reduced = reduced,
                onHeight = { sheetHeight = it },
            )
            WerewolfLayer.Dialog -> Box(
                Modifier
                    .fillMaxSize()
                    .imePadding()
                    .padding(theme.spacingLg),
                contentAlignment = Alignment.Center,
            ) {
                Box(
                    Modifier
                        .widthIn(max = theme.sizePanelLg)
                        .graphicsLayer {
                            alpha = progress
                            val scale = hiddenScale + (1f - hiddenScale) * progress
                            scaleX = scale
                            scaleY = scale
                        }
                        .pointerInput(Unit) { detectTapGestures { } }
                        .semantics {
                            paneTitle = spec.title
                            isTraversalGroup = true
                            dismiss { spec.onDismissRequest(); true }
                        },
                ) {
                    CompositionLocalProvider(LocalWerewolfInLayer provides true) { spec.content() }
                }
            }
        }
    }
}

private data class WerewolfAnchorResult(
    val offset: IntOffset,
    val resolvedSide: WerewolfOverlaySide,
)

private object WerewolfPopoverPlacement {
    fun compute(
        anchor: IntRect,
        surface: IntSize,
        host: IntSize,
        side: WerewolfOverlaySide,
        align: WerewolfOverlayAlign,
        layoutDirection: LayoutDirection,
        sideOffsetPx: Int,
        edgePaddingPx: Int,
        safeLeftPx: Int = 0,
        safeTopPx: Int = 0,
        safeRightPx: Int = 0,
        safeBottomPx: Int = 0,
    ): WerewolfAnchorResult {
        val minX = safeLeftPx + edgePaddingPx
        val minY = safeTopPx + edgePaddingPx
        if (surface.width == 0 || surface.height == 0 || host.width == 0 || host.height == 0) {
            return WerewolfAnchorResult(IntOffset(minX, minY), side)
        }
        val limitRight = host.width - safeRightPx - edgePaddingPx
        val limitBottom = host.height - safeBottomPx - edgePaddingPx
        val resolvedSide = when (side) {
            WerewolfOverlaySide.Bottom -> {
                val bottomSpace = limitBottom - (anchor.bottom + sideOffsetPx)
                val topSpace = anchor.top - sideOffsetPx - minY
                if (bottomSpace < surface.height && topSpace > bottomSpace) WerewolfOverlaySide.Top else WerewolfOverlaySide.Bottom
            }
            WerewolfOverlaySide.Top -> {
                val topSpace = anchor.top - sideOffsetPx - minY
                val bottomSpace = limitBottom - (anchor.bottom + sideOffsetPx)
                if (topSpace < surface.height && bottomSpace > topSpace) WerewolfOverlaySide.Bottom else WerewolfOverlaySide.Top
            }
            WerewolfOverlaySide.Right -> {
                val rightSpace = limitRight - (anchor.right + sideOffsetPx)
                val leftSpace = anchor.left - sideOffsetPx - minX
                if (rightSpace < surface.width && leftSpace > rightSpace) WerewolfOverlaySide.Left else WerewolfOverlaySide.Right
            }
            WerewolfOverlaySide.Left -> {
                val leftSpace = anchor.left - sideOffsetPx - minX
                val rightSpace = limitRight - (anchor.right + sideOffsetPx)
                if (leftSpace < surface.width && rightSpace > leftSpace) WerewolfOverlaySide.Right else WerewolfOverlaySide.Left
            }
        }
        val isRtl = layoutDirection == LayoutDirection.Rtl
        val rawX = when (resolvedSide) {
            WerewolfOverlaySide.Top, WerewolfOverlaySide.Bottom -> when (align) {
                WerewolfOverlayAlign.Center -> anchor.left + (anchor.width - surface.width) / 2
                WerewolfOverlayAlign.Start -> if (isRtl) anchor.right - surface.width else anchor.left
                WerewolfOverlayAlign.End -> if (isRtl) anchor.left else anchor.right - surface.width
            }
            WerewolfOverlaySide.Right -> anchor.right + sideOffsetPx
            WerewolfOverlaySide.Left -> anchor.left - sideOffsetPx - surface.width
        }
        val rawY = when (resolvedSide) {
            WerewolfOverlaySide.Left, WerewolfOverlaySide.Right -> when (align) {
                WerewolfOverlayAlign.Center -> anchor.top + (anchor.height - surface.height) / 2
                WerewolfOverlayAlign.Start -> anchor.top
                WerewolfOverlayAlign.End -> anchor.bottom - surface.height
            }
            WerewolfOverlaySide.Bottom -> anchor.bottom + sideOffsetPx
            WerewolfOverlaySide.Top -> anchor.top - sideOffsetPx - surface.height
        }
        val maxX = maxOf(minX, limitRight - surface.width)
        val maxY = maxOf(minY, limitBottom - surface.height)
        return WerewolfAnchorResult(
            offset = IntOffset(rawX.coerceIn(minX, maxX), rawY.coerceIn(minY, maxY)),
            resolvedSide = resolvedSide,
        )
    }
}

@Composable
private fun WerewolfPopoverSurface(
    spec: WerewolfLayerSpec,
    hostOrigin: Offset,
    progress: Float,
    hiddenScale: Float,
) {
    val theme = LocalWerewolf.current
    val density = LocalDensity.current
    val layoutDirection = LocalLayoutDirection.current
    val sideOffsetPx = with(density) { theme.spacingXs.roundToPx() }
    val edgePaddingPx = with(density) { theme.spacingSm.roundToPx() }
    val safe = WindowInsets.safeDrawing
    val safeLeftPx = safe.getLeft(density, layoutDirection)
    val safeTopPx = safe.getTop(density)
    val safeRightPx = safe.getRight(density, layoutDirection)
    val safeBottomPx = safe.getBottom(density)
    val safeHorizontalDp = with(density) { (safeLeftPx + safeRightPx).toDp() }
    val safeVerticalDp = with(density) { (safeTopPx + safeBottomPx).toDp() }
    var hostSize by remember { mutableStateOf(IntSize.Zero) }
    var surfaceSize by remember { mutableStateOf(IntSize.Zero) }

    val anchorRect = spec.anchorBounds?.let { bounds ->
        IntRect(
            left = (bounds.left - hostOrigin.x).roundToInt(),
            top = (bounds.top - hostOrigin.y).roundToInt(),
            right = (bounds.right - hostOrigin.x).roundToInt(),
            bottom = (bounds.bottom - hostOrigin.y).roundToInt(),
        )
    } ?: IntRect.Zero

    val placement = WerewolfPopoverPlacement.compute(
        anchor = anchorRect,
        surface = surfaceSize,
        host = hostSize,
        side = spec.side,
        align = spec.align,
        layoutDirection = layoutDirection,
        sideOffsetPx = sideOffsetPx,
        edgePaddingPx = edgePaddingPx,
        safeLeftPx = safeLeftPx,
        safeTopPx = safeTopPx,
        safeRightPx = safeRightPx,
        safeBottomPx = safeBottomPx,
    )
    val origin = when (placement.resolvedSide) {
        WerewolfOverlaySide.Bottom -> TransformOrigin(0.5f, 0f)
        WerewolfOverlaySide.Top -> TransformOrigin(0.5f, 1f)
        WerewolfOverlaySide.Left -> TransformOrigin(1f, 0.5f)
        WerewolfOverlaySide.Right -> TransformOrigin(0f, 0.5f)
    }

    // Placement works in absolute coordinates, so the box and the offset ignore the layout direction. A start-aligned
    // box with offset {} mirrors twice in RTL and puts the panel on the far side of the screen.
    BoxWithConstraints(
        Modifier
            .fillMaxSize()
            .onSizeChanged { hostSize = it },
        contentAlignment = AbsoluteAlignment.TopLeft,
    ) {
        val panelWidth = minOf(theme.sizePanelPopover, (maxWidth - safeHorizontalDp - theme.spacingSm * 2).coerceAtLeast(0.dp))
        val maxPanelHeight = (maxHeight - safeVerticalDp - theme.spacingSm * 2).coerceAtLeast(0.dp)
        Box(
            Modifier
                .absoluteOffset { placement.offset }
                .then(if (spec.layer == WerewolfLayer.Menu) Modifier.widthIn(max = panelWidth) else Modifier.width(panelWidth))
                .heightIn(max = maxPanelHeight)
                .onSizeChanged { surfaceSize = it }
                .graphicsLayer {
                    alpha = progress
                    val scale = hiddenScale + (1f - hiddenScale) * progress
                    scaleX = scale
                    scaleY = scale
                    transformOrigin = origin
                }
                .pointerInput(Unit) { detectTapGestures { } }
                .semantics {
                    isTraversalGroup = true
                    dismiss { spec.onDismissRequest(); true }
                },
        ) {
            spec.content()
        }
    }
}

class WerewolfSheetController internal constructor(
    private val canExpandProvider: () -> Boolean,
    private val isExpandedProvider: () -> Boolean,
    private val onSetExpanded: (Boolean) -> Unit,
    private val onReportOverflow: (Int) -> Unit,
) {
    val canExpand: Boolean get() = canExpandProvider()
    val isExpanded: Boolean get() = isExpandedProvider()

    fun toggleDetent() = onSetExpanded(!isExpanded)
    fun setExpanded(expanded: Boolean) = onSetExpanded(expanded)
    fun reportBodyOverflow(overflowPx: Int) = onReportOverflow(overflowPx)
}

val LocalWerewolfSheetController = compositionLocalOf<WerewolfSheetController?> { null }

@Composable
fun WerewolfSheetCloseButton(onClick: () -> Unit) {
    val theme = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    Box(
        modifier = Modifier
            .werewolfHitArea()
            .clickable(role = Role.Button, onClickLabel = strings.close, onClick = onClick)
            .semantics { contentDescription = strings.close },
        contentAlignment = Alignment.Center,
    ) {
        Image(
            imageVector = icons.x,
            contentDescription = null,
            colorFilter = ColorFilter.tint(theme.colorIconSecondary),
            modifier = Modifier.size(theme.sizeIconMd),
        )
    }
}

@Composable
fun Modifier.werewolfSheetHandleSemantics(label: String, swipeToDismiss: Boolean): Modifier {
    val controller = LocalWerewolfSheetController.current
    val strings = LocalWerewolfStrings.current
    val canExpand = controller?.canExpand == true
    val expanded = controller?.isExpanded == true
    if (!canExpand) {
        return this.then(if (swipeToDismiss) Modifier.clearAndSetSemantics { } else Modifier)
    }
    return this
        .werewolfHitArea()
        .clickable(
            interactionSource = remember { MutableInteractionSource() },
            indication = null,
            onClickLabel = label,
        ) { controller.toggleDetent() }
        .semantics {
            contentDescription = label
            stateDescription = if (expanded) strings.expanded else strings.collapsed
            progressBarRangeInfo = ProgressBarRangeInfo(if (expanded) 1f else 0f, 0f..1f, 0)
            setProgress { target ->
                controller.setExpanded(target >= 0.5f)
                true
            }
            onClick(label = label) {
                controller.toggleDetent()
                true
            }
        }
}

@Composable
private fun WerewolfSheetSurface(
    spec: WerewolfLayerSpec,
    dragged: Animatable<Float, AnimationVector1D>,
    progress: Float,
    hiddenOffset: Float,
    reduced: Boolean,
    onHeight: (Int) -> Unit,
) {
    val theme = LocalWerewolf.current
    val density = LocalDensity.current
    val scope = rememberCoroutineScope()
    val tracker = remember { VelocityTracker() }
    val expandOffset = remember { Animatable(0f) }
    var targetExpanded by remember { mutableStateOf(false) }
    var height by remember { mutableStateOf(0) }
    var bodyOverflowPx by remember { mutableStateOf(0) }
    val sheetSpring = remember {
        spring<Float>(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMediumLow)
    }
    val distancePx = with(density) { WerewolfSheetDismiss.Distance.toPx() }
    val velocityPx = with(density) { WerewolfSheetDismiss.Velocity.toPx() }
    val topGapPx = with(density) { theme.spacingLg.toPx() }
    val inset = WindowInsets.navigationBars.union(WindowInsets.ime)
    val statusBarTopPx = WindowInsets.statusBars.getTop(density)
    val bottomInsetPx = inset.getBottom(density)
    val full = spec.detent == WerewolfDetent.Full

    BoxWithConstraints(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        val availableHeightPx = (with(density) { maxHeight.toPx() } - bottomInsetPx).coerceAtLeast(0f)
        val expandedCapPx = (availableHeightPx - statusBarTopPx - topGapPx).coerceAtLeast(0f)
        val restingCapPx = if (full) expandedCapPx else availableHeightPx * spec.detent.fraction
        val naturalHeightPx = (height + bodyOverflowPx).toFloat()
        val canExpand = !full && naturalHeightPx > restingCapPx + 1f
        val expandedHeightPx = if (canExpand) minOf(naturalHeightPx, expandedCapPx) else restingCapPx
        val expandSpanPx = (expandedHeightPx - restingCapPx).coerceAtLeast(0f)

        val currentSpec by rememberUpdatedState(spec)
        val currentHeight by rememberUpdatedState(height)
        val currentCanExpand by rememberUpdatedState(canExpand)
        val currentExpandSpan by rememberUpdatedState(expandSpanPx)
        val currentExpanded by rememberUpdatedState(targetExpanded)

        LaunchedEffect(canExpand, expandSpanPx) {
            if (!canExpand) {
                targetExpanded = false
                expandOffset.snapTo(0f)
            } else if (targetExpanded) {
                if (reduced) expandOffset.snapTo(expandSpanPx) else expandOffset.animateTo(expandSpanPx, sheetSpring)
            } else if (expandOffset.value > expandSpanPx) {
                expandOffset.snapTo(expandSpanPx)
            }
        }

        fun animateDetent(expanded: Boolean) {
            targetExpanded = expanded
            val destination = if (expanded) currentExpandSpan else 0f
            scope.launch {
                if (reduced) expandOffset.snapTo(destination)
                else expandOffset.animateTo(destination, sheetSpring)
            }
        }

        fun settleAfterGesture(velocityY: Float) {
            val dismissValue = dragged.value
            val expandValue = expandOffset.value
            val span = currentExpandSpan
            scope.launch {
                if (dismissValue > 0f && currentSpec.swipeToDismiss) {
                    val closes = dismissValue >= WerewolfSheetDismiss.HeightFraction * currentHeight ||
                        dismissValue >= distancePx ||
                        velocityY >= velocityPx
                    if (closes) {
                        currentSpec.onDismissRequest()
                    } else if (reduced) {
                        dragged.snapTo(0f)
                    } else {
                        dragged.animateTo(0f, sheetSpring)
                    }
                    return@launch
                }
                if (currentCanExpand && span > 0f && expandValue > 0f && expandValue < span) {
                    val nextExpanded = if (currentExpanded) {
                        val shrunk = span - expandValue
                        val collapse = shrunk >= WerewolfSheetDismiss.HeightFraction * span ||
                            shrunk >= distancePx ||
                            velocityY >= velocityPx
                        !collapse
                    } else {
                        expandValue >= WerewolfSheetDismiss.HeightFraction * span ||
                            expandValue >= distancePx ||
                            velocityY <= -velocityPx
                    }
                    animateDetent(nextExpanded)
                }
            }
        }

        // Cooperates with the scrollable body: dragging up at resting expands before the body scrolls; pulling down at
        // scroll top collapses to resting and then dismisses.
        val sheetNestedScroll = remember(distancePx, velocityPx, reduced) {
            object : NestedScrollConnection {
                override fun onPreScroll(available: Offset, source: NestedScrollSource): Offset {
                    if (source != NestedScrollSource.UserInput) return Offset.Zero
                    var remainingY = available.y
                    var consumedY = 0f
                    if (remainingY < 0f && dragged.value > 0f && currentSpec.swipeToDismiss) {
                        val used = maxOf(remainingY, -dragged.value)
                        scope.launch { dragged.snapTo((dragged.value + used).coerceAtLeast(0f)) }
                        remainingY -= used
                        consumedY += used
                    }
                    if (remainingY < 0f && currentCanExpand && expandOffset.value < currentExpandSpan) {
                        val room = currentExpandSpan - expandOffset.value
                        val used = maxOf(remainingY, -room)
                        scope.launch { expandOffset.snapTo((expandOffset.value - used).coerceIn(0f, currentExpandSpan)) }
                        consumedY += used
                    }
                    return Offset(0f, consumedY)
                }

                override fun onPostScroll(consumed: Offset, available: Offset, source: NestedScrollSource): Offset {
                    if (source != NestedScrollSource.UserInput) return Offset.Zero
                    var remainingY = available.y
                    var consumedY = 0f
                    if (remainingY > 0f && currentCanExpand && expandOffset.value > 0f) {
                        val used = minOf(remainingY, expandOffset.value)
                        scope.launch { expandOffset.snapTo((expandOffset.value - used).coerceIn(0f, currentExpandSpan)) }
                        remainingY -= used
                        consumedY += used
                    }
                    if (remainingY > 0f && currentSpec.swipeToDismiss) {
                        scope.launch { dragged.snapTo((dragged.value + remainingY).coerceAtLeast(0f)) }
                        consumedY += remainingY
                    }
                    return Offset(0f, consumedY)
                }

                override suspend fun onPreFling(available: Velocity): Velocity {
                    val midExpand = currentCanExpand && expandOffset.value > 0f && expandOffset.value < currentExpandSpan
                    if (dragged.value <= 0f && !midExpand) return Velocity.Zero
                    settleAfterGesture(available.y)
                    return available
                }
            }
        }

        val controller = remember {
            WerewolfSheetController(
                canExpandProvider = { currentCanExpand },
                isExpandedProvider = { currentExpanded },
                onSetExpanded = { next ->
                    if (currentCanExpand) animateDetent(next)
                },
                onReportOverflow = { overflow ->
                    if (overflow != Int.MAX_VALUE && overflow >= 0) bodyOverflowPx = overflow
                },
            )
        }

        // The bottom spacer (navigation bar, keyboard) sits inside this column, so the cap grows by it; otherwise a tall keyboard eats the whole sheet.
        val currentMaxDp = with(density) { ((if (full) expandedCapPx else restingCapPx + expandOffset.value).coerceAtLeast(0f) + bottomInsetPx).toDp() }
        val gestureEnabled = spec.swipeToDismiss || canExpand

        val placement = if (reduced) null else spec.sheetStyle?.surface(progress, dragged.value)
        CompositionLocalProvider(LocalWerewolfSheetController provides controller, LocalWerewolfSheetStyle provides spec.sheetStyle) {
            Column(
                Modifier
                    .widthIn(max = theme.sizePanelXl)
                    .fillMaxWidth()
                    .then(if (full) Modifier.height(currentMaxDp) else Modifier.heightIn(max = currentMaxDp))
                    .onSizeChanged {
                        height = it.height
                        onHeight(it.height)
                    }
                    .then(placement ?: Modifier.graphicsLayer {
                        alpha = if (reduced) progress else 1f
                        translationY = dragged.value + (1f - progress) * hiddenOffset * height
                    })
                    .nestedScroll(sheetNestedScroll)
                    .pointerInput(gestureEnabled) {
                        detectTapGestures { }
                    }
                    .pointerInput(gestureEnabled) {
                        if (!gestureEnabled) return@pointerInput
                        detectVerticalDragGestures(
                            onDragStart = { tracker.resetTracking() },
                            onDragEnd = { settleAfterGesture(tracker.calculateVelocity().y) },
                            onDragCancel = {
                                scope.launch {
                                    dragged.snapTo(0f)
                                    expandOffset.snapTo(if (currentExpanded) currentExpandSpan else 0f)
                                }
                            },
                            onVerticalDrag = { change, amount ->
                                tracker.addPosition(change.uptimeMillis, change.position)
                                if (amount < 0f) {
                                    var remaining = amount
                                    if (dragged.value > 0f && currentSpec.swipeToDismiss) {
                                        val used = maxOf(remaining, -dragged.value)
                                        scope.launch { dragged.snapTo((dragged.value + used).coerceAtLeast(0f)) }
                                        remaining -= used
                                    }
                                    if (remaining < 0f && currentCanExpand && expandOffset.value < currentExpandSpan) {
                                        scope.launch { expandOffset.snapTo((expandOffset.value - remaining).coerceIn(0f, currentExpandSpan)) }
                                    }
                                } else if (amount > 0f) {
                                    var remaining = amount
                                    if (currentCanExpand && expandOffset.value > 0f) {
                                        val used = minOf(remaining, expandOffset.value)
                                        scope.launch { expandOffset.snapTo((expandOffset.value - used).coerceIn(0f, currentExpandSpan)) }
                                        remaining -= used
                                    }
                                    if (remaining > 0f && currentSpec.swipeToDismiss) {
                                        scope.launch { dragged.snapTo((dragged.value + remaining).coerceAtLeast(0f)) }
                                    }
                                }
                            },
                        )
                    }
                    .semantics {
                        paneTitle = spec.title
                        isTraversalGroup = true
                        dismiss { spec.onDismissRequest(); true }
                    },
            ) {
                Box(
                    Modifier
                        .weight(1f, fill = full)
                        .then(if (full) Modifier.fillMaxHeight().background(theme.colorBackgroundRaised) else Modifier),
                ) { CompositionLocalProvider(LocalWerewolfInLayer provides true) { spec.content() } }
                Spacer(
                    Modifier
                        .fillMaxWidth()
                        .windowInsetsBottomHeight(inset)
                        .background(theme.colorBackgroundRaised),
                )
            }
        }
    }
}

private object WerewolfTooltipTiming {
    const val HoverDelayMs = 200L
}

internal object WerewolfAnchorPlacement {
    fun origin(
        anchor: Rect,
        surface: IntSize,
        container: IntSize,
        safeLeft: Float,
        safeTop: Float,
        safeRight: Float,
        safeBottom: Float,
        side: WerewolfOverlaySide,
        align: WerewolfOverlayAlign,
        sideOffset: Float,
        edgePadding: Float,
        isRtl: Boolean,
    ): IntOffset {
        val minX = safeLeft + edgePadding
        val maxX = maxOf(minX, container.width - safeRight - edgePadding - surface.width)
        val minY = safeTop + edgePadding
        val maxY = maxOf(minY, container.height - safeBottom - edgePadding - surface.height)

        val resolvedSide = flippedSide(
            side = side,
            anchor = anchor,
            surface = surface,
            minX = minX,
            maxX = maxX + surface.width,
            minY = minY,
            maxY = maxY + surface.height,
            sideOffset = sideOffset,
        )

        var x: Float
        var y: Float
        when (resolvedSide) {
            WerewolfOverlaySide.Top -> {
                y = anchor.top - sideOffset - surface.height
                x = alignedX(anchor, surface, align, isRtl)
            }
            WerewolfOverlaySide.Bottom -> {
                y = anchor.bottom + sideOffset
                x = alignedX(anchor, surface, align, isRtl)
            }
            WerewolfOverlaySide.Left -> {
                x = anchor.left - sideOffset - surface.width
                y = alignedY(anchor, surface, align)
            }
            WerewolfOverlaySide.Right -> {
                x = anchor.right + sideOffset
                y = alignedY(anchor, surface, align)
            }
        }
        x = x.coerceIn(minX, maxX)
        y = y.coerceIn(minY, maxY)
        return IntOffset(x.roundToInt(), y.roundToInt())
    }

    private fun flippedSide(
        side: WerewolfOverlaySide,
        anchor: Rect,
        surface: IntSize,
        minX: Float,
        maxX: Float,
        minY: Float,
        maxY: Float,
        sideOffset: Float,
    ): WerewolfOverlaySide = when (side) {
        WerewolfOverlaySide.Top -> {
            val topSpace = anchor.top - sideOffset - minY
            val bottomSpace = maxY - (anchor.bottom + sideOffset)
            if (topSpace < surface.height && bottomSpace > topSpace) WerewolfOverlaySide.Bottom else WerewolfOverlaySide.Top
        }
        WerewolfOverlaySide.Bottom -> {
            val bottomSpace = maxY - (anchor.bottom + sideOffset)
            val topSpace = anchor.top - sideOffset - minY
            if (bottomSpace < surface.height && topSpace > bottomSpace) WerewolfOverlaySide.Top else WerewolfOverlaySide.Bottom
        }
        WerewolfOverlaySide.Left -> {
            val leftSpace = anchor.left - sideOffset - minX
            val rightSpace = maxX - (anchor.right + sideOffset)
            if (leftSpace < surface.width && rightSpace > leftSpace) WerewolfOverlaySide.Right else WerewolfOverlaySide.Left
        }
        WerewolfOverlaySide.Right -> {
            val rightSpace = maxX - (anchor.right + sideOffset)
            val leftSpace = anchor.left - sideOffset - minX
            if (rightSpace < surface.width && leftSpace > rightSpace) WerewolfOverlaySide.Left else WerewolfOverlaySide.Right
        }
    }

    private fun alignedX(anchor: Rect, surface: IntSize, align: WerewolfOverlayAlign, isRtl: Boolean): Float = when (align) {
        WerewolfOverlayAlign.Start -> if (isRtl) anchor.right - surface.width else anchor.left
        WerewolfOverlayAlign.Center -> (anchor.left + anchor.right) / 2f - surface.width / 2f
        WerewolfOverlayAlign.End -> if (isRtl) anchor.left else anchor.right - surface.width
    }

    private fun alignedY(anchor: Rect, surface: IntSize, align: WerewolfOverlayAlign): Float = when (align) {
        WerewolfOverlayAlign.Start -> anchor.top
        WerewolfOverlayAlign.Center -> (anchor.top + anchor.bottom) / 2f - surface.height / 2f
        WerewolfOverlayAlign.End -> anchor.bottom - surface.height
    }
}

@Composable
private fun WerewolfTooltipOverlay(
    tip: WerewolfTooltipEntry,
    center: WerewolfLayerCenter,
    hostSize: IntSize,
    hostOrigin: Offset,
) {
    val theme = LocalWerewolf.current
    val density = LocalDensity.current
    val layoutDirection = LocalLayoutDirection.current
    var appeared by remember { mutableStateOf(false) }
    var surfaceSize by remember { mutableStateOf(IntSize.Zero) }
    LaunchedEffect(Unit) { appeared = true }
    val shown = appeared && !tip.closing

    LaunchedEffect(tip.closing) {
        if (tip.closing) {
            delay(WerewolfLayerMotion.exitMillis(WerewolfLayerSurface.Tooltip, theme).toLong())
            center.removeTooltip(tip.id)
        }
    }

    val alpha by animateFloatAsState(
        targetValue = if (shown) 1f else 0f,
        animationSpec = WerewolfLayerMotion.spec(WerewolfLayerSurface.Tooltip, shown, theme),
        label = "werewolfTooltip",
    )

    val safe = WindowInsets.safeDrawing
    val safeLeft = safe.getLeft(density, layoutDirection).toFloat()
    val safeTop = safe.getTop(density).toFloat()
    val safeRight = safe.getRight(density, layoutDirection).toFloat()
    val safeBottom = safe.getBottom(density).toFloat()
    val sideOffset = with(density) { theme.spacingXs.toPx() }
    val edgePadding = with(density) { theme.spacingSm.toPx() }
    val anchorRect = Rect(
        left = tip.anchor.left - hostOrigin.x,
        top = tip.anchor.top - hostOrigin.y,
        right = tip.anchor.right - hostOrigin.x,
        bottom = tip.anchor.bottom - hostOrigin.y,
    )
    val origin = WerewolfAnchorPlacement.origin(
        anchor = anchorRect,
        surface = surfaceSize,
        container = hostSize,
        safeLeft = safeLeft,
        safeTop = safeTop,
        safeRight = safeRight,
        safeBottom = safeBottom,
        side = tip.side,
        align = tip.align,
        sideOffset = sideOffset,
        edgePadding = edgePadding,
        isRtl = layoutDirection == LayoutDirection.Rtl,
    )

    Box(
        Modifier
            .absoluteOffset { origin }
            .widthIn(max = theme.sizePanelSm)
            .onSizeChanged { surfaceSize = it }
            .graphicsLayer { this.alpha = alpha }
            .clearAndSetSemantics { },
    ) {
        tip.content()
    }
}

@Composable
fun WerewolfTip(
    content: String,
    modifier: Modifier = Modifier,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Top,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center,
    disabled: Boolean = false,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    bubble: @Composable () -> Unit,
    trigger: @Composable () -> Unit,
) {
    val center = LocalWerewolfLayerCenter.current
    val scope = rememberCoroutineScope()
    var anchor by remember { mutableStateOf(Rect.Zero) }
    var hovered by remember { mutableStateOf(false) }
    var entryId by remember { mutableStateOf<Long?>(null) }
    var hoverJob by remember { mutableStateOf<Job?>(null) }
    val currentOnOpenChange by rememberUpdatedState(onOpenChange)
    val effectiveOpen = !disabled && (open ?: hovered)

    fun setOpen(next: Boolean) {
        if (open == null) hovered = next
        currentOnOpenChange?.invoke(next)
    }

    LaunchedEffect(effectiveOpen, anchor, side, align, content) {
        if (center == null) return@LaunchedEffect
        if (effectiveOpen) {
            entryId = center.showTooltip(entryId, anchor, side, align, bubble)
        } else {
            entryId?.let { center.hideTooltip(it) }
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            hoverJob?.cancel()
            entryId?.let { center?.hideTooltip(it) }
        }
    }

    Box(
        modifier
            .onGloballyPositioned { coords ->
                anchor = coords.boundsInWindow()
            }
            .semantics {
                if (!disabled && content.isNotEmpty()) stateDescription = content
            }
            .pointerInput(disabled, open != null) {
                if (disabled) return@pointerInput
                awaitPointerEventScope {
                    while (true) {
                        val event = awaitPointerEvent()
                        when (event.type) {
                            PointerEventType.Enter -> {
                                hoverJob?.cancel()
                                hoverJob = scope.launch {
                                    delay(WerewolfTooltipTiming.HoverDelayMs)
                                    setOpen(true)
                                }
                            }
                            PointerEventType.Exit -> {
                                hoverJob?.cancel()
                                hoverJob = null
                                setOpen(false)
                            }
                        }
                    }
                }
            },
    ) {
        trigger()
    }
}

@Composable
fun WerewolfTooltipLabel(
    text: String,
    color: androidx.compose.ui.graphics.Color,
    fontFamily: String,
    fontSize: TextUnit,
) {
    val theme = LocalWerewolf.current
    val role = if (fontFamily == theme.fontFamilyMono) WerewolfFontRole.Mono else WerewolfFontRole.Sans
    BasicText(
        text = text,
        style = LocalWerewolfFonts.current.textStyle(
            role = role,
            size = fontSize,
            weight = theme.fontWeightRegular,
            lineHeight = theme.lineHeightSm,
        ).copy(color = color),
    )
}

class WerewolfMenuItem(
    val id: String,
    val label: String,
    val destructive: Boolean = false,
    val disabled: Boolean = false,
    val leadingIcon: (@Composable () -> Unit)? = null,
    val onSelect: () -> Unit,
)

class WerewolfMenuSection(
    val title: String? = null,
    val items: List<WerewolfMenuItem>,
)

object WerewolfMenuMetrics {
    val MinWidth = 192.dp
}

@Composable
fun WerewolfMenuTrigger(
    sections: List<WerewolfMenuSection>,
    modifier: Modifier = Modifier,
    open: Boolean? = null,
    onOpenChange: ((Boolean) -> Unit)? = null,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Start,
    trigger: @Composable () -> Unit,
) {
    val touchSlop = LocalViewConfiguration.current.touchSlop
    val menuLabel = LocalWerewolfStrings.current.menu
    var internalOpen by remember { mutableStateOf(false) }
    var anchorBounds by remember { mutableStateOf<Rect?>(null) }
    val isOpen = open ?: internalOpen
    val setOpen: (Boolean) -> Unit = { next ->
        if (open == null) internalOpen = next
        onOpenChange?.invoke(next)
    }

    Box(
        modifier
            .onGloballyPositioned { coords ->
                anchorBounds = coords.boundsInWindow()
            }
            .pointerInput(isOpen, touchSlop) {
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    val start = down.position
                    var moved = false
                    while (true) {
                        val event = awaitPointerEvent(pass = PointerEventPass.Initial)
                        val change = event.changes.firstOrNull { it.id == down.id } ?: break
                        if ((change.position - start).getDistance() > touchSlop) {
                            moved = true
                        }
                        if (!change.pressed) {
                            if (!moved) setOpen(!isOpen)
                            break
                        }
                    }
                }
            }
            // The tap above sees only touches. TalkBack and a keyboard activate the trigger through its click action
            // and the Enter key, so the trigger owns both and opens the menu from them too.
            .semantics(mergeDescendants = true) {
                role = Role.DropdownList
                onClick(label = menuLabel) {
                    setOpen(!isOpen)
                    true
                }
            }
            .onPreviewKeyEvent { event ->
                val activates = event.key == Key.Enter || event.key == Key.NumPadEnter ||
                    event.key == Key.Spacebar || event.key == Key.DirectionCenter
                if (!activates) return@onPreviewKeyEvent false
                if (event.type == KeyEventType.KeyUp) setOpen(!isOpen)
                true
            },
    ) {
        trigger()
    }

    WerewolfPresent(
        open = isOpen,
        layer = WerewolfLayer.Menu,
        title = LocalWerewolfStrings.current.menu,
        onDismissRequest = { setOpen(false) },
        dismissOnScrim = true,
        modal = false,
        side = side,
        align = align,
        anchorBounds = anchorBounds,
    ) {
        WerewolfMenuContent(
            sections = sections,
            onDismiss = { setOpen(false) },
        )
    }
}

@Composable
fun WerewolfMenuContent(
    sections: List<WerewolfMenuSection>,
    onDismiss: () -> Unit,
    header: (@Composable () -> Unit)? = null,
) {
    val theme = LocalWerewolf.current
    val shape = werewolfCornerShape(theme.radiusContainer)
    val itemShape = werewolfCornerShape(theme.radiusItem)
    val labelStyle = LocalWerewolfFonts.current.textStyle(
        WerewolfFontRole.Sans,
        theme.fontSizeXs,
        theme.fontWeightMedium,
        theme.lineHeightXs,
    )
    val itemStyle = LocalWerewolfFonts.current.textStyle(
        WerewolfFontRole.Sans,
        theme.fontSizeSm,
        theme.fontWeightRegular,
        theme.lineHeightSm,
    )

    Column(
        Modifier
            .widthIn(min = WerewolfMenuMetrics.MinWidth, max = theme.sizePanelPopover)
            .width(IntrinsicSize.Max)
            .werewolfShadow(theme.shadowMed, shape)
            .clip(shape)
            .background(theme.colorBackgroundRaised, shape)
            .werewolfInsetShadow(theme.shadowMed, shape, theme.borderWidth)
            .border(BorderStroke(theme.borderWidth, theme.colorBorder), shape)
            .verticalScroll(rememberScrollState())
            .padding(vertical = theme.spacingXs),
    ) {
        if (header != null) {
            Box(Modifier.padding(horizontal = theme.spacingXs)) {
                header()
            }
            if (sections.isNotEmpty()) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(vertical = theme.spacingXs)
                        .height(theme.borderWidth)
                        .background(theme.colorBorder),
                )
            }
        }
        sections.forEachIndexed { sectionIndex, section ->
            if (sectionIndex > 0) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(vertical = theme.spacingXs)
                        .height(theme.borderWidth)
                        .background(theme.colorBorder),
                )
            }
            val title = section.title
            if (!title.isNullOrEmpty()) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .padding(horizontal = theme.spacingXs)
                        .heightIn(min = theme.sizeElementSm)
                        .padding(horizontal = theme.spacingSm)
                        .semantics { heading() },
                    contentAlignment = Alignment.CenterStart,
                ) {
                    BasicText(
                        text = title,
                        style = labelStyle.copy(color = theme.colorTextSecondary),
                    )
                }
            }
            for (item in section.items) {
                val interaction = remember(item.id) { MutableInteractionSource() }
                val pressed by interaction.collectIsPressedAsState()
                val textColor = when {
                    item.disabled -> theme.colorTextDisabled
                    item.destructive -> theme.colorTextDanger
                    else -> theme.colorTextPrimary
                }
                val iconColor = when {
                    item.disabled -> theme.colorIconDisabled
                    item.destructive -> theme.colorTextDanger
                    else -> theme.colorIconPrimary
                }
                Row(
                    Modifier
                        .fillMaxWidth()
                        .padding(horizontal = theme.spacingXs)
                        .heightIn(min = theme.sizeElementMd)
                        .werewolfHitArea()
                        .clip(itemShape)
                        .werewolfOverlay(theme.colorOverlayHover, itemShape, active = pressed && !item.disabled)
                        .clickable(
                            interactionSource = interaction,
                            indication = null,
                            enabled = !item.disabled,
                            role = Role.Button,
                        ) {
                            item.onSelect()
                            onDismiss()
                        }
                        .padding(horizontal = theme.spacingSm),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(theme.spacingSm),
                ) {
                    if (item.leadingIcon != null) {
                        Box(
                            Modifier.size(theme.sizeIconMd),
                            contentAlignment = Alignment.Center,
                        ) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                item.leadingIcon.invoke()
                            }
                        }
                    }
                    BasicText(
                        text = item.label,
                        modifier = Modifier.weight(1f),
                        style = itemStyle.copy(color = textColor),
                    )
                }
            }
        }
    }
}
