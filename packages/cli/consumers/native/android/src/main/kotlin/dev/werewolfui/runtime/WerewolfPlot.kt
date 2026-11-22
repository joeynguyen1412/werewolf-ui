// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/** Draw timing of a plot, in milliseconds: the time to issue the drawing commands of one pass, not the GPU time. */
class WerewolfPlotStats {
    var passes = 0
        private set
    var lastMs = 0.0
        private set
    var maxMs = 0.0
        private set
    private var totalMs = 0.0

    fun record(ms: Double) {
        passes += 1
        lastMs = ms
        if (ms > maxMs) maxMs = ms
        totalMs += ms
    }

    fun reset() {
        passes = 0
        lastMs = 0.0
        maxMs = 0.0
        totalMs = 0.0
    }

    fun summary(): String {
        val average = if (passes == 0) 0.0 else totalMs / passes
        return "draw ${"%.2f".format(lastMs)} ms last, ${"%.2f".format(average)} avg, ${"%.2f".format(maxMs)} max, $passes passes"
    }
}

internal class WerewolfLineLayout(
    val frame: WerewolfChartFrame,
    val axes: Boolean,
    val domain: WerewolfChartSpan,
    val ticks: List<Double>,
    val tickLabels: List<String>,
    val positions: List<Double>,
    val visible: List<Int>,
)

/** The line form's layout in dp, from the same functions as the web: derived domain, nice ticks, gutter, frame, row positions. */
internal fun werewolfLineLayout(
    width: Double,
    height: Double,
    rows: List<WerewolfChartRow>,
    series: List<WerewolfChartSeries>,
    hidden: Set<String>,
    format: (Double) -> String,
): WerewolfLineLayout {
    val geometry = WerewolfChartGeometry
    val visible = series.indices.filter { !hidden.contains(series[it].id) }
    val axes = geometry.axesVisible(width, height, false, true)
    val bare = geometry.plotFrame(width, height, axes, 0.0)
    val intervals = geometry.tickIntervals(bare.bottom - bare.top, 48.0)
    val values = rows.flatMap { row -> visible.map { row.values[series[it].id] } }
    val derived = geometry.valueDomain(values, false)
    val domain = if (axes) geometry.niceDomain(derived, intervals) else derived
    val ticks = geometry.chartTicks(domain, intervals)
    val tickLabels = ticks.map(format)
    val frame = geometry.plotFrame(width, height, axes, geometry.valueGutter(tickLabels, width))
    val count = rows.size
    val positions = rows.indices.map { index ->
        if (count <= 1) (frame.left + frame.right) / 2 else geometry.scaleLinear(index.toDouble(), WerewolfChartSpan(0.0, (count - 1).toDouble()), WerewolfChartSpan(frame.left, frame.right))
    }
    return WerewolfLineLayout(frame, axes, domain, ticks, tickLabels, positions, visible)
}

/**
 * The line plot: one canvas, one gesture surface, no animation on the geometry. `patterned` fills under each line with the
 * series' clipped stripes, which is the draw cost of a patterned area, and is for measuring.
 */
@Composable
fun WerewolfPlot(
    label: String,
    rows: List<WerewolfChartRow>,
    series: List<WerewolfChartSeries>,
    modifier: Modifier = Modifier,
    inspected: Int? = null,
    onInspect: (Int?) -> Unit = {},
    hidden: Set<String> = emptySet(),
    height: Dp = 256.dp,
    interactive: Boolean = true,
    haptics: Boolean = true,
    patterned: Boolean = false,
    stats: WerewolfPlotStats? = null,
) {
    val tokens = Werewolf.tokens
    val fonts = LocalWerewolfFonts.current
    val measurer = rememberTextMeasurer()
    val scale = LocalDensity.current.density
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val summary = WerewolfChartModel.summary(label, WerewolfChartType.Line, series.size - hidden.size, rows.size)
    val readout = inspected?.let { rows.getOrNull(it) }?.let { row ->
        WerewolfChartModel.readout(row, series, hidden, WerewolfChartLabels()) { value, _ -> WerewolfChartFormat.value(value) }.spoken()
    }
    BoxWithConstraints(modifier.fillMaxWidth().height(height)) {
        val widthDp = maxWidth.value.toDouble()
        val heightDp = height.value.toDouble()
        val layout = remember(widthDp, heightDp, rows, series, hidden) {
            werewolfLineLayout(widthDp, heightDp, rows, series, hidden) { WerewolfChartFormat.compact(it) }
        }
        val positionsPx = layout.positions.map { (it * scale).toFloat() }
        val tickStyle = TextStyle(
            color = tokens.colorTextSecondary,
            fontSize = tokens.fontSizeXs,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontFeatureSettings = "tnum",
        )
        Canvas(
            Modifier
                .fillMaxWidth()
                .height(height)
                .werewolfScrub(positionsPx, interactive, haptics, inspected, onInspect)
                .werewolfChartSemantics(label, summary, readout, rows.size, inspected, onInspect),
        ) {
            val started = System.nanoTime()
            fun px(value: Double): Float = (value * scale).toFloat()
            fun mirrored(x: Double): Float = px(if (rtl) widthDp - x else x)
            val frame = layout.frame
            val domainRange = WerewolfChartSpan(frame.bottom, frame.top)
            fun yOf(value: Double): Float = px(WerewolfChartGeometry.scaleLinear(value, layout.domain, domainRange))

            layout.ticks.forEach { tick ->
                val y = yOf(tick)
                drawLine(
                    color = tokens.colorBorder,
                    start = Offset(mirrored(frame.left), y),
                    end = Offset(mirrored(frame.right), y),
                    strokeWidth = px(1.0),
                    pathEffect = if (tick == 0.0) null else PathEffect.dashPathEffect(floatArrayOf(px(2.0), px(4.0)), 0f),
                )
            }
            if (layout.axes) {
                layout.ticks.forEachIndexed { index, tick ->
                    val result = measurer.measure(AnnotatedString(layout.tickLabels[index]), tickStyle)
                    val x = if (rtl) mirrored(frame.left - 6) else mirrored(frame.left - 6) - result.size.width
                    drawText(result, topLeft = Offset(x, yOf(tick) - result.size.height / 2f))
                }
                val capacity = WerewolfChartGeometry.labelCapacity(frame.right - frame.left, false)
                WerewolfChartGeometry.shownLabels(rows.size, capacity).forEach { index ->
                    val result = measurer.measure(AnnotatedString(rows[index].label), tickStyle)
                    val center = mirrored(layout.positions[index])
                    val x = if (index == 0) {
                        if (rtl) center - result.size.width else center
                    } else if (index == rows.size - 1) {
                        if (rtl) center else center - result.size.width
                    } else {
                        center - result.size.width / 2f
                    }
                    drawText(result, topLeft = Offset(x, px(frame.bottom + 8)))
                }
            }

            val clipLeft = minOf(mirrored(frame.left), mirrored(frame.right)) - px(4.0)
            val clipRight = maxOf(mirrored(frame.left), mirrored(frame.right)) + px(4.0)
            clipRect(left = clipLeft, top = px(frame.top - 4), right = clipRight, bottom = px(frame.bottom + 4)) {
                layout.visible.forEach { seriesIndex ->
                    val item = series[seriesIndex]
                    val color = WerewolfChartPalette.fill(tokens, seriesIndex)
                    val points = rows.mapIndexed { row, data ->
                        data.values[item.id]?.takeIf { it.isFinite() }?.let { WerewolfChartPoint(layout.positions[row], WerewolfChartGeometry.scaleLinear(it, layout.domain, domainRange)) }
                    }
                    val segments = WerewolfChartGeometry.lineSegments(points)
                    val dash = WerewolfChartGeometry.seriesDash(seriesIndex, item.comparison, series.size > 4)
                    val effect = dash?.let { PathEffect.dashPathEffect(it.map { length -> px(length) }.toFloatArray(), 0f) }
                    segments.forEach { segment ->
                        if (patterned && segment.size > 1) drawPattern(segment, frame, seriesIndex, color, scale, rtl, widthDp)
                        val path = pathOf(WerewolfChartGeometry.smoothPath(segment), scale, rtl, widthDp)
                        drawPath(path, color, style = Stroke(width = px(2.0), cap = StrokeCap.Round, join = StrokeJoin.Round, pathEffect = effect))
                        if (segment.size == 1) drawMarker(mirrored(segment[0].x), px(segment[0].y), color, tokens.colorBorderChartMarker, scale)
                    }
                }
            }

            if (inspected != null && inspected in rows.indices) {
                val x = mirrored(layout.positions[inspected])
                drawLine(color = tokens.colorBorderStrong, start = Offset(x, px(frame.top)), end = Offset(x, px(frame.bottom)), strokeWidth = px(1.0))
                layout.visible.forEach { seriesIndex ->
                    val value = rows[inspected].values[series[seriesIndex].id]
                    if (value != null && value.isFinite()) {
                        drawMarker(x, yOf(value), WerewolfChartPalette.fill(tokens, seriesIndex), tokens.colorBorderChartMarker, scale)
                    }
                }
            }
            stats?.record((System.nanoTime() - started) / 1_000_000.0)
        }
    }
}

private fun pathOf(commands: List<WerewolfChartPathCommand>, scale: Float, rtl: Boolean, width: Double): Path {
    val path = Path()
    fun x(value: Double): Float = ((if (rtl) width - value else value) * scale).toFloat()
    fun y(value: Double): Float = (value * scale).toFloat()
    commands.forEach { command ->
        val v = command.values
        when (command.kind) {
            'M' -> path.moveTo(x(v[0]), y(v[1]))
            'L' -> path.lineTo(x(v[0]), y(v[1]))
            'C' -> path.cubicTo(x(v[0]), y(v[1]), x(v[2]), y(v[3]), x(v[4]), y(v[5]))
        }
    }
    return path
}

private fun DrawScope.drawMarker(x: Float, y: Float, fill: Color, ring: Color, scale: Float) {
    val radius = ((WerewolfChartGeometry.MARKER_RADIUS + 1) * scale).toFloat()
    drawCircle(color = fill, radius = radius, center = Offset(x, y))
    drawCircle(color = ring, radius = radius, center = Offset(x, y), style = Stroke(width = 2 * scale))
}

private fun DrawScope.drawPattern(
    segment: List<WerewolfChartPoint>,
    frame: WerewolfChartFrame,
    seriesIndex: Int,
    color: Color,
    scale: Float,
    rtl: Boolean,
    width: Double,
) {
    val outline = pathOf(WerewolfChartGeometry.smoothPath(segment), scale, rtl, width)
    fun x(value: Double): Float = ((if (rtl) width - value else value) * scale).toFloat()
    outline.lineTo(x(segment.last().x), (frame.bottom * scale).toFloat())
    outline.lineTo(x(segment.first().x), (frame.bottom * scale).toFloat())
    outline.close()
    clipPath(outline) {
        WerewolfChartGeometry.patternLines(0.0, frame.top, width, frame.bottom, seriesIndex).forEach { line ->
            drawLine(
                color = color,
                start = Offset(x(line.x1), (line.y1 * scale).toFloat()),
                end = Offset(x(line.x2), (line.y2 * scale).toFloat()),
                strokeWidth = (line.width * scale).toFloat(),
            )
        }
    }
}
