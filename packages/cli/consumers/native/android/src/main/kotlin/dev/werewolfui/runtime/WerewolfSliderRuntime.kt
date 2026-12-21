// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfShadowLayer
import kotlin.math.abs
import kotlin.math.max

internal class WerewolfSliderBubbleStyle(
    val background: Color,
    val foreground: Color,
    val radius: Dp,
    val shadow: List<WerewolfShadowLayer>,
    val role: WerewolfFontRole,
    val fontSize: TextUnit,
    val horizontalPadding: Dp,
    val verticalPadding: Dp,
    val gap: Dp,
)

internal class WerewolfSliderStyle(
    val trackColor: Color,
    val rangeColor: Color,
    val trackHeight: Dp,
    val trackBorderWidth: Dp,
    val trackInsetShadow: List<WerewolfShadowLayer>,
    val thumbColor: Color,
    val thumbBorderColor: Color,
    val thumbBorderWidth: Dp,
    val thumbRadius: Dp,
    val thumbShadow: List<WerewolfShadowLayer>,
    val thumbWidth: Dp,
    val thumbHeight: Dp,
    val focusColor: Color?,
    val gripColor: Color,
    val gripWidth: Dp,
    val gripHeight: Dp,
    val tickColor: Color,
    val tickActiveColor: Color,
    val tickWidth: Dp,
    val tickHeight: Dp,
    val tickGap: Dp,
    val bubble: WerewolfSliderBubbleStyle,
)

/**
 * A single-thumb horizontal slider. A horizontal drag moves the thumb and only that movement is consumed, so a vertical drag
 * keeps scrolling the surrounding list. A tap jumps to that position. With [snaps] the value lands on [step] and a drag that
 * changes the step emits one throttled selection tick (when [haptics] is true); a continuous slider emits none. The track
 * mirrors in a right-to-left layout. TalkBack steps it through the range semantics and `setProgress`.
 */
@Composable
internal fun WerewolfSliderControl(
    label: String,
    value: Float,
    lower: Float,
    upper: Float,
    step: Float,
    snaps: Boolean,
    haptics: Boolean,
    enabled: Boolean,
    style: WerewolfSliderStyle,
    onFocusChange: (Boolean) -> Unit,
    onChange: (Float) -> Unit,
    onCommit: (Float) -> Unit,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val density = LocalDensity.current
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val reduced = rememberReduceMotion()
    val tick = rememberWerewolfSelectionTick()
    var dragging by remember { mutableStateOf(false) }
    var focused by remember { mutableStateOf(false) }
    val currentValue by rememberUpdatedState(value)
    val currentOnChange by rememberUpdatedState(onChange)
    val currentOnCommit by rememberUpdatedState(onCommit)
    val currentTick by rememberUpdatedState(tick)

    val ticks = if (snaps) WerewolfRange.tickValues(lower, upper, step) else emptyList()
    val rowHeight = max(style.thumbHeight.value, t.sizeTargetMin.value).dp
    val totalHeight = if (ticks.isEmpty()) rowHeight else rowHeight + style.tickGap + style.tickHeight
    val stepCount = if (snaps) (WerewolfRange.stopCount(lower, upper, step) - 2).coerceAtLeast(0) else 0

    val shownFraction by animateFloatAsState(
        targetValue = WerewolfRange.fraction(value, lower, upper),
        animationSpec = if (reduced || dragging) snap() else tween(durationMillis = t.durationMediumMs, easing = t.easeStandard.toCubicBezierEasing()),
        label = "werewolfSliderFraction",
    )
    val bubbleAlpha by animateFloatAsState(
        targetValue = if (dragging || focused) 1f else 0f,
        animationSpec = if (reduced) snap() else tween(durationMillis = t.durationFastMs, easing = t.easeEnter.toCubicBezierEasing()),
        label = "werewolfSliderBubble",
    )

    BoxWithConstraints(
        modifier = modifier
            .height(totalHeight)
            .semantics {
                contentDescription = label
                stateDescription = WerewolfRange.text(value)
                progressBarRangeInfo = ProgressBarRangeInfo(value.coerceIn(lower, max(lower, upper)), lower..max(lower, upper), stepCount)
                setProgress { target ->
                    // TalkBack's swipe and volume keys move by the range over (steps + 1), or 5% with no steps, which is
                    // not the slider's step and can snap straight back on an uneven grid. A move of that size is a step,
                    // like an arrow key on the web; any other target (a spoken value) is set directly.
                    val keyStep = (max(lower, upper) - lower) / (if (stepCount > 0) stepCount + 1 else 20)
                    val delta = target - currentValue
                    val isStep = keyStep > 0f && abs(abs(delta) - keyStep) <= keyStep * 0.01f
                    val next = when {
                        isStep -> WerewolfRange.adjusted(currentValue, if (delta > 0f) 1 else -1, lower, upper, step, snaps)
                        snaps -> WerewolfRange.snap(target, lower, upper, if (step > 0f) step else (upper - lower) / 100f)
                        else -> WerewolfRange.clamp(target, lower, upper)
                    }
                    if (next != currentValue) currentOnChange(next)
                    currentOnCommit(next)
                    true
                }
                if (!enabled) disabled()
            }
            .onFocusChanged {
                focused = it.isFocused
                onFocusChange(it.isFocused)
            }
            .focusable(enabled),
    ) {
        val widthDp = maxWidth
        val widthPx = constraints.maxWidth.toFloat()
        val thumbPx = with(density) { style.thumbWidth.toPx() }
        val targetPx = with(density) { max(style.thumbWidth.value, t.sizeTargetMin.value).dp.toPx() }
        val travelPx = max(widthPx - thumbPx, 0f)
        val travelDp = max(widthDp.value - style.thumbWidth.value, 0f).dp
        val centerDp = style.thumbWidth / 2 + travelDp * shownFraction

        fun centerPx(): Float = thumbPx / 2 + WerewolfRange.fraction(currentValue, lower, upper) * travelPx

        fun leading(x: Float): Float = if (rtl) widthPx - x else x

        if (enabled) {
            Box(
                Modifier
                    .size(widthDp, totalHeight)
                    .pointerInput(widthPx, lower, upper, step, snaps, rtl) {
                        detectTapGestures { offset ->
                            val fraction = if (travelPx > 0f) (leading(offset.x) - thumbPx / 2) / travelPx else 0f
                            val next = WerewolfRange.valueAt(fraction, lower, upper, step, snaps)
                            if (next != currentValue) currentOnChange(next)
                            currentOnCommit(next)
                        }
                    }
                    .pointerInput(widthPx, lower, upper, step, snaps, haptics, rtl) {
                        var grab = 0f
                        var lastEmitted: Float? = null
                        var moved = false
                        fun moveTo(x: Float) {
                            val fraction = if (travelPx > 0f) (leading(x) + grab - thumbPx / 2) / travelPx else 0f
                            val next = WerewolfRange.valueAt(fraction, lower, upper, step, snaps)
                            if (next == lastEmitted) return
                            lastEmitted = next
                            moved = true
                            currentOnChange(next)
                            if (snaps && haptics) currentTick()
                        }
                        detectHorizontalDragGestures(
                            onDragStart = { offset ->
                                dragging = true
                                moved = false
                                lastEmitted = currentValue
                                val start = leading(offset.x)
                                grab = if (abs(start - centerPx()) <= targetPx / 2) centerPx() - start else 0f
                            },
                            onDragEnd = {
                                currentOnCommit(lastEmitted ?: currentValue)
                                dragging = false
                                grab = 0f
                                lastEmitted = null
                            },
                            onDragCancel = {
                                if (moved) currentOnCommit(lastEmitted ?: currentValue)
                                dragging = false
                                grab = 0f
                                lastEmitted = null
                            },
                            onHorizontalDrag = { change, _ ->
                                change.consume()
                                moveTo(change.position.x)
                            },
                        )
                    },
            )
        }
        Box(
            Modifier
                .align(Alignment.TopStart)
                .height(rowHeight)
                .width(widthDp),
        ) {
            Box(
                Modifier
                    .align(Alignment.CenterStart)
                    .width(widthDp)
                    .height(style.trackHeight)
                    .background(style.trackColor, CircleShape)
                    .werewolfInsetShadow(style.trackInsetShadow, CircleShape, style.trackBorderWidth),
            )
            val inset = style.trackBorderWidth + t.spacing2xs
            Box(
                Modifier
                    .align(Alignment.CenterStart)
                    .offset(x = inset)
                    .width((centerDp - inset).coerceAtLeast(0.dp))
                    .height((style.trackHeight - inset * 2).coerceAtLeast(0.dp))
                    .werewolfTrackBackground(style.rangeColor, enabled, t, CircleShape),
            )
            val thumbShape = werewolfCornerShape(style.thumbRadius)
            Box(
                Modifier
                    .align(Alignment.CenterStart)
                    .offset(x = centerDp - style.thumbWidth / 2)
                    .werewolfPressScale(dragging)
                    .size(style.thumbWidth, style.thumbHeight)
                    .werewolfShadow(style.thumbShadow, thumbShape)
                    .background(style.thumbColor, thumbShape)
                    .werewolfInsetShadow(style.thumbShadow, thumbShape, style.thumbBorderWidth)
                    .border(style.thumbBorderWidth, style.thumbBorderColor, thumbShape)
                    .werewolfFocusRing(style.focusColor, thumbShape),
                contentAlignment = Alignment.Center,
            ) {
                val gripLit = enabled && (dragging || focused)
                val gripPaint by animateColorAsState(
                    targetValue = if (gripLit) t.colorAccentHot else style.gripColor,
                    animationSpec = if (reduced) snap() else tween(durationMillis = t.durationFastMs, easing = t.easeStandard.toCubicBezierEasing()),
                    label = "werewolfSliderGrip",
                )
                Box(
                    Modifier
                        .size(style.gripWidth, style.gripHeight)
                        .werewolfShadow(if (gripLit) t.shadowGlowAccent else null, CircleShape)
                        .background(gripPaint, CircleShape),
                )
                val gapPx = with(density) { style.bubble.gap.roundToPx() }
                val bubbleShape = werewolfCornerShape(style.bubble.radius)
                Box(
                    Modifier
                        .align(Alignment.TopCenter)
                        .layout { measurable, constraints ->
                            val placeable = measurable.measure(constraints.copy(minWidth = 0, minHeight = 0, maxWidth = Constraints.Infinity, maxHeight = Constraints.Infinity))
                            layout(0, 0) { placeable.place(-placeable.width / 2, -placeable.height - gapPx) }
                        }
                        .alpha(bubbleAlpha)
                        .clearAndSetSemantics {}
                        .werewolfShadow(style.bubble.shadow, bubbleShape)
                        .background(style.bubble.background, bubbleShape)
                        .werewolfInsetShadow(style.bubble.shadow, bubbleShape)
                        .padding(horizontal = style.bubble.horizontalPadding, vertical = style.bubble.verticalPadding),
                ) {
                    BasicText(
                        text = WerewolfRange.text(value),
                        style = TextStyle(
                            color = style.bubble.foreground,
                            fontFamily = fonts.resolve(style.bubble.role),
                            fontSize = style.bubble.fontSize,
                            fontFeatureSettings = "tnum",
                        ),
                        maxLines = 1,
                        softWrap = false,
                    )
                }
            }
            if (ticks.isNotEmpty()) {
                val active = ticks.minByOrNull { abs(it - value) }
                ticks.forEach { tickValue ->
                    val x = style.thumbWidth / 2 + travelDp * WerewolfRange.fraction(tickValue, lower, upper)
                    Box(
                        Modifier
                            .align(Alignment.TopStart)
                            .offset(x = x - style.tickWidth / 2, y = rowHeight + style.tickGap)
                            .size(style.tickWidth, style.tickHeight)
                            .background(if (tickValue == active) style.tickActiveColor else style.tickColor)
                            .clearAndSetSemantics {},
                    )
                }
            }
        }
    }
}
