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
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Paint
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.math.sqrt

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
    trackShadow: List<WerewolfShadowLayer>? = null,
    glow: List<WerewolfShadowLayer>? = null,
    inset: Dp = 0.dp,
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
    val shape = modifier.semantics { hideFromAccessibility() }
    if (form == WerewolfMeterForm.Bar) {
        val t = LocalWerewolf.current
        Box(shape.fillMaxWidth().height(thickness)) {
            Box(
                Modifier.matchParentSize()
                    .background(trackColor, CircleShape)
                    .werewolfInsetShadow(trackShadow, CircleShape, t.borderWidth),
            )
            Box(Modifier.matchParentSize().padding(inset), contentAlignment = if (fraction == null) Alignment.Center else Alignment.CenterStart) {
                val share = if (fraction == null) 1f / 3f else shown
                if (share > 0f) Box(
                    Modifier.fillMaxHeight().fillMaxWidth(share)
                        .alpha(accentAlpha)
                        .werewolfShadow(glow, CircleShape)
                        .werewolfTrackBackground(indicatorColor, true, t, CircleShape),
                )
            }
        }
    } else {
        val half = form == WerewolfMeterForm.HalfRing
        val t = LocalWerewolf.current
        Canvas(modifier = shape.size(width = diameter, height = if (half) (diameter + thickness) / 2 else diameter)) {
            drawArcs(
                MeterGroove(t.colorBackgroundRaised, t.borderWidth.toPx(), MeterHatchSpacing.toPx()),
                shown,
                fraction == null,
                half,
                trackColor,
                indicatorColor,
                accentAlpha,
                thickness.toPx(),
                gap.toPx(),
            )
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

private val MeterHatchSpacing = 6.dp

private class MeterGroove(val raised: Color, val edge: Float, val spacing: Float)

private fun DrawScope.drawArcs(
    groove: MeterGroove,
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
    fun hatched(span: MeterSpan) {
        val cap = if (span.round) StrokeCap.Round else StrokeCap.Butt
        val inner = max(0f, thickness - 2f * groove.edge)
        stroke(span, track, 1f)
        drawContext.canvas.saveLayer(Rect(Offset.Zero, size), Paint())
        drawArc(
            color = groove.raised,
            startAngle = origin + 360f * share * span.start,
            sweepAngle = 360f * share * (span.end - span.start),
            useCenter = false,
            topLeft = topLeft,
            size = box,
            style = Stroke(width = inner, cap = cap),
        )
        val step = groove.spacing * sqrt(2f)
        var offset = -size.height
        while (offset <= size.width + size.height) {
            val end = if (half) Offset(offset - size.height, size.height) else Offset(offset + size.height, size.height)
            drawLine(track, Offset(offset, 0f), end, strokeWidth = groove.edge, blendMode = BlendMode.SrcAtop)
            offset += step
        }
        drawContext.canvas.restore()
    }
    for (span in grays) hatched(span)
    if (accent != null) stroke(accent, indicator, accentAlpha)
}
