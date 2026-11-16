// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.union
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsBottomHeight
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.dismiss
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfTokens
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

enum class WerewolfLayer {
    Sheet,
    Dialog,
}

object WerewolfLayerOrder {
    const val Sheet = 0
    const val Dialog = 1
    const val Toast = 2
}

enum class WerewolfDetent(val fraction: Float) {
    Sm(1f / 3f),
    Md(1f / 2f),
    Lg(3f / 4f),
    Full(1f),
}

enum class WerewolfLayerSurface {
    Scrim,
    Sheet,
    Dialog,
    Toast,
}

object WerewolfLayerMotion {
    const val DialogScale = 0.95f

    fun enterMillis(surface: WerewolfLayerSurface, theme: WerewolfTokens): Int = when (surface) {
        WerewolfLayerSurface.Scrim, WerewolfLayerSurface.Sheet, WerewolfLayerSurface.Dialog -> theme.durationSlowMs
        WerewolfLayerSurface.Toast -> theme.durationMediumMs
    }

    fun exitMillis(surface: WerewolfLayerSurface, theme: WerewolfTokens): Int = when (surface) {
        WerewolfLayerSurface.Scrim, WerewolfLayerSurface.Dialog -> theme.durationFastMs
        WerewolfLayerSurface.Sheet, WerewolfLayerSurface.Toast -> theme.durationMediumMs
    }

    fun hiddenScale(surface: WerewolfLayerSurface, reduced: Boolean): Float {
        if (reduced) return 1f
        return if (surface == WerewolfLayerSurface.Dialog) DialogScale else 1f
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

val LocalWerewolfBottomInsetReporter = compositionLocalOf<(Dp) -> Unit> { { } }

internal class WerewolfLayerSpec(
    val layer: WerewolfLayer,
    val title: String,
    val detent: WerewolfDetent,
    val dismissOnScrim: Boolean,
    val swipeToDismiss: Boolean,
    val dismissLabel: String,
    val onDismissRequest: () -> Unit,
    val content: @Composable () -> Unit,
)

internal class WerewolfLayerEntry(val id: Long, val spec: State<WerewolfLayerSpec>) {
    var closing by mutableStateOf(false)
}

internal class WerewolfLayerCenter {
    val entries = mutableStateListOf<WerewolfLayerEntry>()
    private var next = 0L

    val hasModal: Boolean get() = entries.any { !it.closing }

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
}

internal val LocalWerewolfLayerCenter = staticCompositionLocalOf<WerewolfLayerCenter?> { null }

@Composable
fun WerewolfLayerHost(content: @Composable () -> Unit) {
    val center = remember { WerewolfLayerCenter() }
    val toaster = remember { WerewolfToaster() }
    var reported by remember { mutableStateOf(0.dp) }
    CompositionLocalProvider(
        LocalWerewolfLayerCenter provides center,
        LocalWerewolfToaster provides toaster,
        LocalWerewolfBottomInsetReporter provides { reported = it },
    ) {
        Box(Modifier.fillMaxSize()) {
            Box(
                Modifier
                    .fillMaxSize()
                    .then(if (center.hasModal) Modifier.clearAndSetSemantics { } else Modifier),
            ) {
                WerewolfBackdropSource(content)
            }
            for (entry in center.entries) {
                key(entry.id) { WerewolfLayerView(entry, center) }
            }
            WerewolfToastHost(toaster, reported)
        }
    }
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
    dismissLabel: String = "Close",
    content: @Composable () -> Unit,
) {
    val center = LocalWerewolfLayerCenter.current
        ?: error("WerewolfPresent needs WerewolfTheme or WerewolfLayerHost above it.")
    val spec = rememberUpdatedState(
        WerewolfLayerSpec(layer, title, detent, dismissOnScrim, swipeToDismiss, dismissLabel, onDismissRequest, content),
    )
    DisposableEffect(open) {
        val entry = if (open) center.open(spec) else null
        onDispose { entry?.let { center.close(it) } }
    }
}

@Composable
private fun WerewolfLayerView(entry: WerewolfLayerEntry, center: WerewolfLayerCenter) {
    val theme = LocalWerewolf.current
    val spec = entry.spec.value
    val reduced = rememberReduceMotion()
    var appeared by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { appeared = true }
    val shown = appeared && !entry.closing
    val surface = if (spec.layer == WerewolfLayer.Sheet) WerewolfLayerSurface.Sheet else WerewolfLayerSurface.Dialog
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

    BackHandler(enabled = !entry.closing) { spec.onDismissRequest() }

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
                .graphicsLayer { alpha = scrimProgress * dragFade }
                .background(theme.colorOverlayScrim)
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClickLabel = if (spec.dismissOnScrim) spec.dismissLabel else null,
                ) { if (spec.dismissOnScrim) spec.onDismissRequest() },
        )
        if (spec.layer == WerewolfLayer.Sheet) {
            WerewolfSheetSurface(
                spec = spec,
                dragged = dragged,
                progress = progress,
                hiddenOffset = hiddenOffset,
                reduced = reduced,
                onHeight = { sheetHeight = it },
            )
        } else {
            Box(
                Modifier
                    .fillMaxSize()
                    .padding(horizontal = theme.spacingLg),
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
                    spec.content()
                }
            }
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
    val scope = rememberCoroutineScope()
    val tracker = remember { VelocityTracker() }
    var height by remember { mutableStateOf(0) }
    val distancePx = with(LocalDensity.current) { WerewolfSheetDismiss.Distance.toPx() }
    val velocityPx = with(LocalDensity.current) { WerewolfSheetDismiss.Velocity.toPx() }
    val inset = WindowInsets.navigationBars.union(WindowInsets.ime)
    val full = spec.detent == WerewolfDetent.Full

    BoxWithConstraints(Modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        val cap = if (full) maxHeight else maxHeight * spec.detent.fraction
        Column(
            Modifier
                .fillMaxWidth()
                .then(if (full) Modifier.fillMaxHeight() else Modifier.heightIn(max = cap))
                .onSizeChanged {
                    height = it.height
                    onHeight(it.height)
                }
                .graphicsLayer {
                    alpha = progress
                    translationY = dragged.value + (1f - progress) * hiddenOffset * height
                }
                .pointerInput(spec.swipeToDismiss) {
                    detectTapGestures { }
                }
                .pointerInput(spec.swipeToDismiss) {
                    if (!spec.swipeToDismiss) return@pointerInput
                    detectVerticalDragGestures(
                        onDragStart = { tracker.resetTracking() },
                        onDragEnd = {
                            val velocity = tracker.calculateVelocity().y
                            val offset = dragged.value
                            val closes = offset >= WerewolfSheetDismiss.HeightFraction * height ||
                                offset >= distancePx ||
                                velocity >= velocityPx
                            scope.launch {
                                if (closes) {
                                    spec.onDismissRequest()
                                } else if (reduced) {
                                    dragged.snapTo(0f)
                                } else {
                                    dragged.animateTo(
                                        0f,
                                        tween(durationMillis = theme.durationMediumMs, easing = theme.easeStandard.toCubicBezierEasing()),
                                    )
                                }
                            }
                        },
                        onDragCancel = { scope.launch { dragged.snapTo(0f) } },
                        onVerticalDrag = { change, amount ->
                            tracker.addPosition(change.uptimeMillis, change.position)
                            scope.launch { dragged.snapTo((dragged.value + amount).coerceAtLeast(0f)) }
                        },
                    )
                }
                .semantics {
                    paneTitle = spec.title
                    isTraversalGroup = true
                    dismiss { spec.onDismissRequest(); true }
                },
        ) {
            Box(Modifier.weight(1f, fill = full)) { spec.content() }
            Spacer(
                Modifier
                    .fillMaxWidth()
                    .windowInsetsBottomHeight(inset)
                    .background(theme.colorBackgroundRaised),
            )
        }
    }
}
