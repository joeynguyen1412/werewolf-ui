// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

enum class WerewolfToastKind {
    Neutral,
    Success,
    Danger,
    Warning,
    Info,
}

class WerewolfToastItem(
    val id: String,
    val title: String,
    val description: String?,
    val variant: WerewolfToastKind,
    val actionLabel: String?,
    val onAction: (() -> Unit)?,
    val dismissible: Boolean,
    val durationMs: Int,
    val revision: Int,
)

class WerewolfToaster(
    val maxVisible: Int = 3,
    val defaultDurationMs: Int = 4000,
) {
    internal val items = mutableStateListOf<WerewolfToastItem>()
    internal val closing = mutableStateListOf<String>()
    private val waiting = mutableListOf<WerewolfToastItem>()
    private var revisions = 0

    var surface: (@Composable (WerewolfToastItem, () -> Unit) -> Unit)? = null

    fun show(
        title: String,
        id: String = "toast-${revisions + 1}",
        description: String? = null,
        variant: WerewolfToastKind = WerewolfToastKind.Neutral,
        actionLabel: String? = null,
        onAction: (() -> Unit)? = null,
        dismissible: Boolean = true,
        durationMs: Int? = null,
    ): String {
        revisions += 1
        val base = durationMs ?: if (actionLabel == null) defaultDurationMs else defaultDurationMs * ActionDurationFactor
        val item = WerewolfToastItem(id, title, description, variant, actionLabel, onAction, dismissible, base, revisions)
        val shownIndex = items.indexOfFirst { it.id == id }
        val waitingIndex = waiting.indexOfFirst { it.id == id }
        if (shownIndex >= 0) {
            items[shownIndex] = item
        } else if (waitingIndex >= 0) {
            waiting[waitingIndex] = item
        } else {
            waiting.add(item)
            fill()
        }
        return id
    }

    fun dismiss(id: String) {
        waiting.removeAll { it.id == id }
        if (items.any { it.id == id } && id !in closing) closing.add(id)
    }

    internal fun remove(id: String) {
        items.removeAll { it.id == id }
        closing.remove(id)
        fill()
    }

    private fun fill() {
        while (items.count { it.id !in closing } < maxVisible && waiting.isNotEmpty()) {
            items.add(waiting.removeAt(0))
        }
    }

    companion object {
        const val StackScale = 0.05f
        const val ActionDurationFactor = 2
    }
}

val LocalWerewolfToaster = staticCompositionLocalOf { WerewolfToaster() }

@Composable
internal fun WerewolfToastHost(toaster: WerewolfToaster, reportedInset: Dp) {
    val theme = LocalWerewolf.current
    val explicit = LocalWerewolfBottomInset.current
    val reduced = rememberReduceMotion()
    var touching by remember { mutableStateOf(false) }
    val bottomInset by animateDpAsState(
        targetValue = if (explicit > 0.dp) explicit else reportedInset,
        animationSpec = if (reduced) snap() else tween(durationMillis = theme.durationMediumMs, easing = theme.easeStandard.toCubicBezierEasing()),
        label = "werewolfToastInset",
    )
    Box(
        Modifier
            .fillMaxSize()
            .windowInsetsPadding(WindowInsets.navigationBars)
            .padding(bottom = theme.spacingLg + bottomInset),
        contentAlignment = Alignment.BottomCenter,
    ) {
        val count = toaster.items.size
        toaster.items.forEachIndexed { index, item ->
            key(item.id) {
                WerewolfToastCard(toaster, item, depth = count - 1 - index, onTouching = { touching = it }, paused = touching)
            }
        }
    }
}

@Composable
private fun WerewolfToastCard(
    toaster: WerewolfToaster,
    item: WerewolfToastItem,
    depth: Int,
    onTouching: (Boolean) -> Unit,
    paused: Boolean,
) {
    val theme = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val icons = LocalWerewolfIcons.current
    val focused = LocalWindowInfo.current.isWindowFocused
    var appeared by remember { mutableStateOf(false) }
    // Android's accessibility timeout setting can ask for more time to read a message or reach its action.
    val accessibility = LocalAccessibilityManager.current
    val hasAction = item.actionLabel != null && item.onAction != null
    val timeoutMs = remember(item.revision, accessibility) {
        val base = item.durationMs.toLong()
        accessibility?.calculateRecommendedTimeoutMillis(
            base,
            containsIcons = item.dismissible,
            containsText = true,
            containsControls = hasAction || item.dismissible,
        ) ?: base
    }
    var remaining by remember(item.revision, timeoutMs) { mutableStateOf(timeoutMs) }
    var drag by remember { mutableStateOf(0f) }
    var height by remember { mutableStateOf(0) }
    val closing = item.id in toaster.closing
    val shown = appeared && !closing
    LaunchedEffect(Unit) { appeared = true }
    val running = focused && !paused && !closing
    LaunchedEffect(item.revision, running) {
        if (!running || item.durationMs == 0) return@LaunchedEffect
        val startedAt = System.currentTimeMillis()
        try {
            delay(remaining)
            toaster.dismiss(item.id)
        } finally {
            remaining = maxOf(0L, remaining - (System.currentTimeMillis() - startedAt))
        }
    }
    LaunchedEffect(closing) {
        if (closing) {
            delay(WerewolfLayerMotion.exitMillis(WerewolfLayerSurface.Toast, theme).toLong())
            toaster.remove(item.id)
        }
    }
    val progress by animateFloatAsState(
        targetValue = if (shown) 1f else 0f,
        animationSpec = WerewolfLayerMotion.spec(WerewolfLayerSurface.Toast, shown, theme),
        label = "werewolfToast",
    )
    val hiddenOffset = WerewolfLayerMotion.hiddenOffsetFraction(WerewolfLayerSurface.Toast, reduced)
    val shape = WerewolfCornerShape(theme.radiusContainer, theme.cornerSmoothing)
    val titleStyle = LocalWerewolfFonts.current.textStyle(WerewolfFontRole.Sans, theme.fontSizeSm, 500f, theme.lineHeightSm)
    val bodyStyle = LocalWerewolfFonts.current.textStyle(WerewolfFontRole.Sans, theme.fontSizeSm, 400f, theme.lineHeightSm)
    Box(
        Modifier
            .padding(horizontal = theme.spacingLg)
            .widthIn(max = theme.sizePanelMd)
            .fillMaxWidth()
            .onSizeChanged { height = it.height }
            .graphicsLayer {
                val scale = 1f - depth * WerewolfToaster.StackScale
                scaleX = scale
                scaleY = scale
                alpha = progress
                translationY = drag + (1f - progress) * hiddenOffset * height - depth * theme.spacingSm.toPx()
            }
            .pointerInput(Unit) {
                detectVerticalDragGestures(
                    onDragStart = { onTouching(true) },
                    onDragEnd = {
                        onTouching(false)
                        if (drag > theme.sizeTargetMin.toPx()) toaster.dismiss(item.id) else drag = 0f
                    },
                    onDragCancel = {
                        onTouching(false)
                        drag = 0f
                    },
                    onVerticalDrag = { _, amount -> drag = (drag + amount).coerceAtLeast(0f) },
                )
            }
            .semantics { liveRegion = LiveRegionMode.Polite },
    ) {
        val surface = toaster.surface
        if (surface != null) {
            surface(item) { toaster.dismiss(item.id) }
        } else {
            val statusIcon = when (item.variant) {
                WerewolfToastKind.Neutral -> null
                WerewolfToastKind.Success -> icons.circleCheck to theme.colorTextSuccess
                WerewolfToastKind.Danger -> icons.alertCircle to theme.colorTextDanger
                WerewolfToastKind.Warning -> icons.alertTriangle to theme.colorTextWarning
                WerewolfToastKind.Info -> icons.infoCircle to theme.colorTextInfo
            }
            Row(
                Modifier
                    .fillMaxWidth()
                    .werewolfShadow(theme.shadowMed, shape)
                    .background(theme.colorBackgroundRaised, shape)
                    .werewolfInsetShadow(theme.shadowMed, shape, theme.borderWidth)
                    .border(theme.borderWidth, theme.colorBorder, shape)
                    .padding(horizontal = theme.spacingLg, vertical = theme.spacingMd),
                horizontalArrangement = Arrangement.spacedBy(theme.spacingMd),
                verticalAlignment = if (item.description == null) Alignment.CenterVertically else Alignment.Top,
            ) {
                if (statusIcon != null) {
                    Image(
                        imageVector = statusIcon.first,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(statusIcon.second),
                        modifier = Modifier.size(theme.sizeIconMd),
                    )
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(theme.spacingXs)) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides theme.colorTextPrimary, LocalWerewolfTextStyle provides titleStyle) {
                        WerewolfText(item.title)
                    }
                    if (item.description != null) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides theme.colorTextSecondary, LocalWerewolfTextStyle provides bodyStyle) {
                            WerewolfText(item.description)
                        }
                    }
                    if (item.actionLabel != null && item.onAction != null) {
                        val actionShape = WerewolfCornerShape(theme.radiusElement, theme.cornerSmoothing)
                        val actionStyle = LocalWerewolfFonts.current.textStyle(WerewolfFontRole.Sans, theme.fontSizeSm, 500f, theme.lineHeightSm)
                        Box(
                            modifier = Modifier
                                .werewolfHitArea()
                                .clickable(role = Role.Button) {
                                    item.onAction.invoke()
                                    toaster.dismiss(item.id)
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Box(
                                modifier = Modifier
                                    .heightIn(min = theme.sizeElementSm)
                                    .werewolfShadow(theme.shadowSeat, actionShape)
                                    .werewolfSeatBackground(theme.colorBackgroundSeatTop, seated = true, tokens = theme, shape = actionShape)
                                    .werewolfInsetShadow(theme.shadowSeat, actionShape, theme.borderWidth)
                                    .padding(horizontal = theme.spacingMd, vertical = theme.spacing2xs),
                                contentAlignment = Alignment.Center,
                            ) {
                                CompositionLocalProvider(LocalWerewolfContentColor provides theme.colorTextPrimary, LocalWerewolfTextStyle provides actionStyle) {
                                    WerewolfText(item.actionLabel)
                                }
                            }
                        }
                    }
                }
                if (item.dismissible) {
                    Image(
                        imageVector = icons.x,
                        contentDescription = LocalWerewolfStrings.current.dismiss,
                        // The icon keeps its own size; the hit area gives the touch target.
                        modifier = Modifier
                            .werewolfHitArea()
                            .clickable(role = Role.Button) { toaster.dismiss(item.id) }
                            .size(theme.sizeIconMd),
                        colorFilter = ColorFilter.tint(theme.colorIconSecondary),
                    )
                }
            }
        }
    }
}
