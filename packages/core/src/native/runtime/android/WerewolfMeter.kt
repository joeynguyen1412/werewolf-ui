// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfEasing
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.roundToInt

enum class WerewolfMeterForm {
    Bar,
    Ring,
    HalfRing,
}

object WerewolfMeterText {
    fun percent(fraction: Float): String = if (fraction.isFinite()) "${(fraction * 100f).roundToInt()}%" else "0%"
}

private class MeterSpan(val start: Float, val end: Float, val round: Boolean)

private fun meterClip(start: Float, end: Float, round: Boolean): MeterSpan? =
    if (end - start <= 0.0005f) null else MeterSpan(start, end, round)

@Composable
fun WerewolfMeter(
    form: WerewolfMeterForm,
    fraction: Float?,
    trackColor: Color,
    indicatorColor: Color,
    thickness: Dp,
    gap: Dp,
    diameter: Dp,
    durationMs: Int,
    easing: WerewolfEasing,
    pulseMs: Int,
    modifier: Modifier = Modifier,
) {
    val reduced = rememberReduceMotion()
    val shown by animateFloatAsState(
        targetValue = fraction ?: 0f,
        animationSpec = if (reduced) snap() else tween(durationMillis = durationMs, easing = easing.toCubicBezierEasing()),
        label = "werewolfMeterFraction",
    )
    // The pulse only marks an unknown value, so a known value or reduced motion never starts the endless animation
    // (it would redraw every frame and keep tests from going idle).
    val accentAlpha = if (fraction == null && !reduced) meterPulseAlpha(pulseMs) else 1f
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val half = form == WerewolfMeterForm.HalfRing
    val shape = if (form == WerewolfMeterForm.Bar) {
        modifier.fillMaxWidth().height(thickness)
    } else {
        modifier.size(width = diameter, height = if (half) (diameter + thickness) / 2 else diameter)
    }
    Canvas(modifier = shape.semantics { hideFromAccessibility() }) {
        val unknown = fraction == null
        if (form == WerewolfMeterForm.Bar) {
            drawBar(shown, unknown, trackColor, indicatorColor, accentAlpha, thickness.toPx(), gap.toPx(), rtl)
        } else {
            drawArcs(shown, unknown, half, trackColor, indicatorColor, accentAlpha, thickness.toPx(), gap.toPx())
        }
    }
}

@Composable
private fun meterPulseAlpha(pulseMs: Int): Float {
    val pulse = rememberInfiniteTransition(label = "werewolfMeterPulse")
    val alpha by pulse.animateFloat(
        initialValue = 1f,
        targetValue = 0.5f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = pulseMs / 2, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "werewolfMeterPulseAlpha",
    )
    return alpha
}

private fun DrawScope.drawBar(
    shown: Float,
    unknown: Boolean,
    track: Color,
    indicator: Color,
    accentAlpha: Float,
    thickness: Float,
    gap: Float,
    rtl: Boolean,
) {
    val width = size.width
    val radius = CornerRadius(thickness / 2f, thickness / 2f)
    fun pill(start: Float, length: Float, color: Color, alpha: Float = 1f) {
        if (length <= 0f) return
        val x = if (rtl) width - start - length else start
        drawRoundRect(color = color, topLeft = Offset(x, 0f), size = Size(length, thickness), cornerRadius = radius, alpha = alpha)
    }
    if (unknown) {
        val third = width / 3f
        val side = max(0f, third - gap)
        pill(0f, side, track)
        pill(third, third, indicator, accentAlpha)
        pill(third * 2f + gap, side, track)
        return
    }
    if (shown <= 0f) return pill(0f, width, track)
    if (shown >= 1f) return pill(0f, width, indicator)
    val done = width * shown
    pill(0f, done, indicator)
    pill(done + gap, max(0f, width - done - gap), track)
}

private fun DrawScope.drawArcs(
    shown: Float,
    unknown: Boolean,
    half: Boolean,
    track: Color,
    indicator: Color,
    accentAlpha: Float,
    thickness: Float,
    gap: Float,
) {
    val reach = (size.width - thickness) / 2f
    val length = (if (half) PI else 2.0 * PI).toFloat() * reach
    val inset = (thickness / 2f + gap / 2f) / length
    val butt = (thickness / 2f + gap) / length
    var accent: MeterSpan?
    var grays: List<MeterSpan>
    if (unknown) {
        val lead = 1f / 3f
        accent = meterClip(lead + inset, lead * 2f - inset, true)
        grays = listOfNotNull(meterClip(0f, lead - inset, true), meterClip(lead * 2f + inset, 1f, true))
    } else if (shown <= 0f) {
        accent = null
        grays = listOf(MeterSpan(0f, 1f, half))
    } else if (shown >= 1f) {
        accent = MeterSpan(0f, 1f, half)
        grays = emptyList()
    } else {
        val seam = if (half) 0f else inset
        accent = meterClip(seam, shown - inset, true)
        var gray = meterClip(shown + inset, 1f - seam, true)
        if (accent == null) {
            accent = meterClip(0f, shown, false)
            gray = meterClip(shown + butt, 1f - (if (half) 0f else butt), true)
        } else if (gray == null) {
            accent = meterClip(if (half) 0f else butt, shown - butt, true)
            gray = meterClip(shown, 1f, false)
        }
        grays = listOfNotNull(gray)
    }
    val share = if (half) 0.5f else 1f
    val origin = if (half) 180f else -90f
    val topLeft = Offset(thickness / 2f, thickness / 2f)
    val box = Size(reach * 2f, reach * 2f)
    fun stroke(span: MeterSpan, color: Color, alpha: Float) {
        drawArc(
            color = color,
            startAngle = origin + 360f * share * span.start,
            sweepAngle = 360f * share * (span.end - span.start),
            useCenter = false,
            topLeft = topLeft,
            size = box,
            alpha = alpha,
            style = Stroke(width = thickness, cap = if (span.round) StrokeCap.Round else StrokeCap.Butt),
        )
    }
    for (span in grays) stroke(span, track, 1f)
    if (accent != null) stroke(accent, indicator, accentAlpha)
}
