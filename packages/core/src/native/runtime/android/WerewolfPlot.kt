// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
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
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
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
    val strings = LocalWerewolfStrings.current
    val measurer = rememberTextMeasurer()
    val scale = LocalDensity.current.density
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val summary = WerewolfChartModel.summary(label, WerewolfChartType.Line, series.size - hidden.size, rows.size, strings)
    val readout = inspected?.let { rows.getOrNull(it) }?.let { row ->
        WerewolfChartModel.readout(row, series, hidden, WerewolfChartLabels.from(strings)) { value, _ -> WerewolfChartFormat.value(value) }.spoken()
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
                .werewolfChartSemantics(
                    label = label,
                    summary = summary,
                    readout = readout,
                    rowCount = rows.size,
                    inspected = inspected,
                    onInspect = onInspect,
                    nextLabel = strings.chartNextRow,
                    previousLabel = strings.chartPreviousRow,
                    firstLabel = strings.chartFirstRow,
                    lastLabel = strings.chartLastRow,
                    clearLabel = strings.clear,
                ),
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

/** App-level Differentiate Without Color setting for charts on Android. */
val LocalWerewolfDifferentiateWithoutColor = androidx.compose.runtime.compositionLocalOf { false }

/** Token-derived visual style passed from the generated `WerewolfChart` into the runtime plot. */
data class WerewolfChartStyle(
    val rootFontSize: androidx.compose.ui.unit.TextUnit,
    val rootColor: Color,
    val rootGap: Dp,
    val readoutLabelFontSize: androidx.compose.ui.unit.TextUnit,
    val readoutLabelColor: Color,
    val readoutValueFontSize: androidx.compose.ui.unit.TextUnit,
    val readoutValueColor: Color,
    val plotAxisColor: Color,
    val plotAxisFontSize: androidx.compose.ui.unit.TextUnit,
    val plotGridColor: Color,
    val plotPendingOpacity: Float,
    val legendGap: Dp,
    val legendItemMinHeight: Dp,
    val legendItemGap: Dp,
    val legendItemRadius: Dp,
    val legendLabelFontSize: androidx.compose.ui.unit.TextUnit,
    val legendLabelColor: Color,
    val legendValueFontSize: androidx.compose.ui.unit.TextUnit,
    val legendValueColor: Color,
    val readoutDurationMs: Int,
    val readoutEasing: dev.werewolfui.tokens.WerewolfEasing,
    val pendingDurationMs: Int,
    val pendingEasing: dev.werewolfui.tokens.WerewolfEasing,
    val invalidColor: Color,
) {
    companion object {
        fun resolve(
            tokens: dev.werewolfui.tokens.WerewolfTokens,
            rootFontSize: androidx.compose.ui.unit.TextUnit,
            rootColor: Color,
            rootGap: Dp,
            plotPendingOpacity: Float,
        ): WerewolfChartStyle = WerewolfChartStyle(
            rootFontSize = rootFontSize,
            rootColor = rootColor,
            rootGap = rootGap,
            readoutLabelFontSize = tokens.fontSizeXs,
            readoutLabelColor = tokens.colorTextSecondary,
            readoutValueFontSize = tokens.fontSizeMd,
            readoutValueColor = tokens.colorTextPrimary,
            plotAxisColor = tokens.colorTextSecondary,
            plotAxisFontSize = tokens.fontSizeXs,
            plotGridColor = tokens.colorBorder,
            plotPendingOpacity = plotPendingOpacity,
            legendGap = tokens.spacingSm,
            legendItemMinHeight = tokens.sizeTargetMin,
            legendItemGap = tokens.spacingXs,
            legendItemRadius = tokens.radiusElement,
            legendLabelFontSize = tokens.fontSizeSm,
            legendLabelColor = tokens.colorTextPrimary,
            legendValueFontSize = tokens.fontSizeSm,
            legendValueColor = tokens.colorTextSecondary,
            readoutDurationMs = tokens.durationFastMs,
            readoutEasing = tokens.easeEnter,
            pendingDurationMs = tokens.durationMediumMs,
            pendingEasing = tokens.easeStandard,
            invalidColor = tokens.colorTextDanger,
        )
    }
}

/** The key glyph for one series or part: stroke for lines, swatch for area/bar, dot for composition/donut; hollow when hidden. */
@Composable
fun WerewolfChartKey(
    type: WerewolfChartType,
    paletteIndex: Int,
    comparison: Boolean = false,
    distinguish: Boolean = false,
    hidden: Boolean = false,
    isOther: Boolean = false,
) {
    val tokens = Werewolf.tokens
    val color = if (isOther) tokens.colorBackgroundGray else WerewolfChartPalette.fill(tokens, paletteIndex)
    val muted = tokens.colorTextTertiary
    val scale = LocalDensity.current.density
    if (type == WerewolfChartType.Line || type == WerewolfChartType.Area || type == WerewolfChartType.Sparkline) {
        Canvas(
            modifier = Modifier.size(16.dp, 10.dp).semantics { hideFromAccessibility() },
        ) {
            val y = size.height / 2f
            val dash = WerewolfChartGeometry.seriesDash(paletteIndex, comparison, distinguish)
            val effect = if (hidden) {
                PathEffect.dashPathEffect(floatArrayOf(2f * scale, 2f * scale), 0f)
            } else {
                dash?.let { PathEffect.dashPathEffect(it.map { d -> (d * scale).toFloat() }.toFloatArray(), 0f) }
            }
            drawLine(
                color = if (hidden) muted else color,
                start = Offset(0f, y),
                end = Offset(size.width, y),
                strokeWidth = 2f * scale,
                cap = if (effect != null) StrokeCap.Butt else StrokeCap.Round,
                pathEffect = effect,
            )
        }
    } else if (type == WerewolfChartType.Composition || type == WerewolfChartType.Donut) {
        Canvas(
            modifier = Modifier.size(8.dp).semantics { hideFromAccessibility() },
        ) {
            if (hidden) {
                drawCircle(color = muted, style = Stroke(width = 1.5f * scale))
            } else {
                drawCircle(color = color)
                if (isOther) {
                    drawCircle(color = tokens.colorBorder, style = Stroke(width = 1f * scale))
                }
            }
        }
    } else {
        Canvas(
            modifier = Modifier.size(10.dp).semantics { hideFromAccessibility() },
        ) {
            val radius = minOf(tokens.radiusInner.value, 3f) * scale
            val corner = androidx.compose.ui.geometry.CornerRadius(radius, radius)
            if (hidden) {
                drawRoundRect(color = muted, cornerRadius = corner, style = Stroke(width = 1.5f * scale))
            } else {
                drawRoundRect(color = color, cornerRadius = corner)
                if (distinguish) {
                    val box = Path().apply {
                        addRoundRect(
                            androidx.compose.ui.geometry.RoundRect(
                                left = 0f,
                                top = 0f,
                                right = size.width,
                                bottom = size.height,
                                cornerRadius = corner,
                            ),
                        )
                    }
                    clipPath(box) {
                        WerewolfChartGeometry.patternLines(0.0, 0.0, (size.width / scale).toDouble(), (size.height / scale).toDouble(), paletteIndex).forEach { line ->
                            drawLine(
                                color = tokens.colorBackgroundSurface,
                                start = Offset((line.x1 * scale).toFloat(), (line.y1 * scale).toFloat()),
                                end = Offset((line.x2 * scale).toFloat(), (line.y2 * scale).toFloat()),
                                strokeWidth = (line.width * scale).toFloat(),
                            )
                        }
                    }
                }
            }
        }
    }
}

object WerewolfChartFormatting {
    fun formatNumber(value: Double, id: String, formatValue: ((Double, String) -> String)?, locale: java.util.Locale): String {
        if (formatValue != null) return formatValue(value, id)
        return WerewolfChartFormat.value(value, locale)
    }

    fun formatPercent(share: Double, locale: java.util.Locale): String {
        val fmt = java.text.NumberFormat.getPercentInstance(locale)
        fmt.maximumFractionDigits = 1
        return fmt.format(share)
    }

    fun formatPercentAt(shares: List<Double?>, index: Int, locale: java.util.Locale): String =
        formatPercent((shares.getOrNull(index) ?: 0.0) / 100.0, locale)

    fun formatRowX(row: WerewolfChartRow, xScale: WerewolfChartXScale, formatX: ((Double) -> String)?, locale: java.util.Locale): String {
        val x = row.x
        if (xScale == WerewolfChartXScale.Category || x == null) return row.label
        if (formatX != null) return formatX(x)
        if (xScale == WerewolfChartXScale.Time) {
            val fmt = java.text.SimpleDateFormat("MMM d", locale)
            fmt.timeZone = java.util.TimeZone.getTimeZone("UTC")
            return fmt.format(java.util.Date(x.toLong()))
        }
        return WerewolfChartFormat.compact(x, locale)
    }

    fun partReadout(
        items: List<WerewolfChartItem>,
        inspected: Int?,
        labels: WerewolfChartLabels,
        locale: java.util.Locale,
        formatValue: ((Double, String) -> String)?,
    ): WerewolfChartReadout {
        val total = items.sumOf { it.value }
        val shares = WerewolfChartGeometry.normalizedShares(items.map { it.value })
        if (inspected != null && inspected in items.indices) {
            val item = items[inspected]
            val share = shares[inspected] ?: 0.0
            return WerewolfChartReadout(
                title = item.label,
                entries = listOf(
                    WerewolfChartReadoutEntry(item.id, labels.value, formatNumber(item.value, item.id, formatValue, locale)),
                    WerewolfChartReadoutEntry("${item.id}-share", labels.share, formatPercent(share / 100.0, locale)),
                ),
            )
        }
        return WerewolfChartReadout(
            title = labels.total,
            entries = listOf(WerewolfChartReadoutEntry("total", labels.total, formatNumber(total, "total", formatValue, locale))),
        )
    }
}

private class WerewolfCartesianPlan(
    val frame: WerewolfChartFrame,
    val axes: Boolean,
    val grid: Boolean,
    val horizontal: Boolean,
    val domain: WerewolfChartSpan,
    val ticks: List<Double>,
    val tickLabels: List<String>,
    val positions: List<Double>,
    val visibleIndices: List<Int>,
    val stacks: List<List<WerewolfChartStackValue?>>,
)

/** Full v1 plot renderer supporting `line`, `area`, `bar`, `sparkline`, `composition`, and `donut`. */
@Composable
fun WerewolfChartPlotView(
    type: WerewolfChartType,
    label: String,
    data: WerewolfChartData,
    hidden: Set<String>,
    height: Dp,
    interactive: Boolean,
    haptics: Boolean,
    pending: Boolean,
    locale: java.util.Locale,
    labels: WerewolfChartLabels,
    formatValue: ((Double, String) -> String)?,
    xScale: WerewolfChartXScale,
    formatX: ((Double) -> String)?,
    domain: WerewolfChartSpan?,
    axes: Boolean,
    grid: Boolean,
    stack: WerewolfChartStack,
    orientation: WerewolfChartOrientation,
    layout: WerewolfChartLayout,
    style: WerewolfChartStyle,
    inspected: Int?,
    onInspect: (Int?) -> Unit,
    modifier: Modifier = Modifier,
) {
    val plotHeight = if (type == WerewolfChartType.Composition) (14 + WerewolfChartGeometry.ACTIVE_GROWTH * 2).dp else height
    when (data) {
        is WerewolfChartData.Rows -> CartesianPlotCanvas(
            type = type,
            label = label,
            rows = data.rows,
            series = data.series,
            hidden = hidden,
            height = plotHeight,
            interactive = interactive,
            haptics = haptics,
            pending = pending,
            locale = locale,
            labels = labels,
            formatValue = formatValue,
            xScale = xScale,
            formatX = formatX,
            domain = domain,
            axes = axes,
            grid = grid,
            stack = stack,
            orientation = orientation,
            layout = layout,
            style = style,
            inspected = inspected,
            onInspect = onInspect,
            modifier = modifier,
        )
        is WerewolfChartData.Parts -> PartsPlotCanvas(
            type = type,
            label = label,
            items = data.items,
            height = plotHeight,
            interactive = interactive,
            pending = pending,
            locale = locale,
            labels = labels,
            formatValue = formatValue,
            style = style,
            inspected = inspected,
            onInspect = onInspect,
            modifier = modifier,
        )
    }
}

@Composable
private fun CartesianPlotCanvas(
    type: WerewolfChartType,
    label: String,
    rows: List<WerewolfChartRow>,
    series: List<WerewolfChartSeries>,
    hidden: Set<String>,
    height: Dp,
    interactive: Boolean,
    haptics: Boolean,
    pending: Boolean,
    locale: java.util.Locale,
    labels: WerewolfChartLabels,
    formatValue: ((Double, String) -> String)?,
    xScale: WerewolfChartXScale,
    formatX: ((Double) -> String)?,
    domain: WerewolfChartSpan?,
    axes: Boolean,
    grid: Boolean,
    stack: WerewolfChartStack,
    orientation: WerewolfChartOrientation,
    layout: WerewolfChartLayout,
    style: WerewolfChartStyle,
    inspected: Int?,
    onInspect: (Int?) -> Unit,
    modifier: Modifier,
) {
    val tokens = Werewolf.tokens
    val fonts = LocalWerewolfFonts.current
    val measurer = rememberTextMeasurer()
    val scale = LocalDensity.current.density
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val largeText = rememberLargeText()
    val differentiate = LocalWerewolfDifferentiateWithoutColor.current
    val isSparkline = type == WerewolfChartType.Sparkline
    val showAxes = !isSparkline && axes
    val showGrid = !isSparkline && grid
    val effectiveInteractive = !isSparkline && interactive
    val horizontal = type == WerewolfChartType.Bar && orientation == WerewolfChartOrientation.Horizontal

    BoxWithConstraints(modifier.fillMaxWidth().height(height)) {
        val widthDp = maxWidth.value.toDouble()
        val heightDp = height.value.toDouble()
        val plan = remember(widthDp, heightDp, type, rows, series, hidden, showAxes, showGrid, horizontal, xScale, domain, stack, layout, locale, formatValue) {
            val g = WerewolfChartGeometry
            val visible = series.indices.filter { !hidden.contains(series[it].id) }
            val axesOn = g.axesVisible(widthDp, heightDp, isSparkline, showAxes)
            val bare = g.plotFrame(widthDp, heightDp, axesOn, 0.0)
            val percentage = type == WerewolfChartType.Bar && layout == WerewolfChartLayout.Percentage
            val stacked = (type == WerewolfChartType.Area && stack == WerewolfChartStack.Normal) || (type == WerewolfChartType.Bar && layout != WerewolfChartLayout.Grouped)
            val stacks = rows.map { row ->
                val raw = visible.map { row.values[series[it].id] }
                if (type == WerewolfChartType.Area && stack == WerewolfChartStack.Normal && raw.contains(null)) {
                    raw.map { null }
                } else {
                    val normalized = if (percentage) g.normalizedShares(raw) else raw
                    if (stacked) g.stackValues(normalized) else normalized.map { v -> v?.let { WerewolfChartStackValue(0.0, it) } }
                }
            }
            val flatValues = stacks.flatMap { rowStacks -> rowStacks.mapNotNull { it?.end } }
            val categoryBand = g.categoryGutter(widthDp)
            val intervals = if (horizontal) {
                g.tickIntervals(widthDp - (if (axesOn) 20.0 else 5.0) - (if (axesOn) categoryBand else 5.0), 80.0)
            } else {
                g.tickIntervals(bare.bottom - bare.top, 48.0)
            }
            val derived = g.valueDomain(flatValues, type == WerewolfChartType.Bar || type == WerewolfChartType.Area)
            val resolvedDomain = domain ?: if (percentage) WerewolfChartSpan(0.0, 100.0) else if (axesOn) g.niceDomain(derived, intervals) else derived
            val ticks = g.chartTicks(resolvedDomain, intervals)
            val tickLabels = ticks.map { tick ->
                if (percentage) WerewolfChartFormatting.formatPercent(tick / 100.0, locale) else (formatValue?.invoke(tick, series.firstOrNull()?.id ?: "") ?: WerewolfChartFormat.compact(tick, locale))
            }
            val gutter = if (horizontal) categoryBand else g.valueGutter(tickLabels, widthDp)
            val frame = g.plotFrame(widthDp, heightDp, axesOn, gutter)
            val start = if (horizontal) frame.top else frame.left
            val end = if (horizontal) frame.bottom else frame.right
            val count = rows.size
            val positions = if (xScale != WerewolfChartXScale.Category && count > 0) {
                val first = rows[0].x ?: 0.0
                val last = rows[count - 1].x ?: first
                val inset = if (type == WerewolfChartType.Bar) (end - start) / maxOf(1, count) / 2.0 else 0.0
                rows.map { g.scaleLinear(it.x ?: first, WerewolfChartSpan(first, last), WerewolfChartSpan(start + inset, end - inset)) }
            } else if (type == WerewolfChartType.Bar) {
                rows.indices.map { index -> start + ((index + 0.5) * (end - start)) / maxOf(1, count) }
            } else {
                rows.indices.map { index ->
                    if (count <= 1) (start + end) / 2 else g.scaleLinear(index.toDouble(), WerewolfChartSpan(0.0, (count - 1).toDouble()), WerewolfChartSpan(start, end))
                }
            }
            WerewolfCartesianPlan(frame, axesOn, !isSparkline && showGrid, horizontal, resolvedDomain, ticks, tickLabels, positions, visible, stacks)
        }

        val strings = LocalWerewolfStrings.current
        val positionsPx = plan.positions.map { (it * scale).toFloat() }
        val summary = WerewolfChartModel.summary(label, type, plan.visibleIndices.size, rows.size, strings)
        val readout = inspected?.let { rows.getOrNull(it) }?.let { row ->
            WerewolfChartModel.readout(row, series, hidden, labels) { value, id ->
                WerewolfChartFormatting.formatNumber(value, id, formatValue, locale)
            }.spoken()
        }
        val tickStyle = TextStyle(
            color = style.plotAxisColor,
            fontSize = style.plotAxisFontSize,
            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
            fontFeatureSettings = "tnum",
        )
        val latestInspected by androidx.compose.runtime.rememberUpdatedState(inspected)
        val latestOnInspect by androidx.compose.runtime.rememberUpdatedState(onInspect)
        val tapModifier = if (effectiveInteractive && horizontal) {
            Modifier.pointerInput(plan.positions, scale) {
                detectTapGestures { offset ->
                    val yDp = (offset.y / scale).toDouble()
                    val row = WerewolfChartGeometry.nearestIndex(plan.positions, yDp)
                    latestOnInspect(if (row == latestInspected) null else row)
                }
            }
        } else {
            Modifier
        }

        Canvas(
            Modifier
                .fillMaxWidth()
                .height(height)
                .werewolfScrub(if (horizontal) emptyList() else positionsPx, effectiveInteractive && !horizontal, haptics, inspected, onInspect)
                .then(tapModifier)
                .werewolfChartSemantics(
                    label = label,
                    summary = summary,
                    readout = if (pending) labels.loading else readout,
                    rowCount = rows.size,
                    inspected = inspected,
                    onInspect = onInspect,
                    interactive = effectiveInteractive,
                    nextLabel = strings.chartNextRow,
                    previousLabel = strings.chartPreviousRow,
                    firstLabel = strings.chartFirstRow,
                    lastLabel = strings.chartLastRow,
                    clearLabel = strings.clear,
                ),
        ) {
            fun px(value: Double): Float = (value * scale).toFloat()
            fun mirrored(x: Double): Float = px(if (rtl) widthDp - x else x)
            val frame = plan.frame
            val valueRange = if (plan.horizontal) WerewolfChartSpan(frame.left, frame.right) else WerewolfChartSpan(frame.bottom, frame.top)
            fun vPos(value: Double): Double = WerewolfChartGeometry.scaleLinear(value, plan.domain, valueRange)
            val distinguish = series.size > 4 || differentiate

            plan.ticks.forEachIndexed { index, tick ->
                val pos = vPos(tick)
                if (plan.grid) {
                    drawLine(
                        color = style.plotGridColor,
                        start = if (plan.horizontal) Offset(mirrored(pos), px(frame.top)) else Offset(mirrored(frame.left), px(pos)),
                        end = if (plan.horizontal) Offset(mirrored(pos), px(frame.bottom)) else Offset(mirrored(frame.right), px(pos)),
                        strokeWidth = px(1.0),
                        pathEffect = if (tick == 0.0) null else PathEffect.dashPathEffect(floatArrayOf(px(2.0), px(4.0)), 0f),
                    )
                }
                if (plan.axes) {
                    val result = measurer.measure(AnnotatedString(plan.tickLabels[index]), tickStyle)
                    if (plan.horizontal) {
                        val cx = mirrored(pos)
                        val x = when {
                            index == 0 -> if (rtl) cx - result.size.width else cx
                            index == plan.ticks.lastIndex -> if (rtl) cx else cx - result.size.width
                            else -> cx - result.size.width / 2f
                        }
                        drawText(result, topLeft = Offset(x, px(frame.bottom + 8)))
                    } else {
                        val x = if (rtl) mirrored(frame.left - 6) else mirrored(frame.left - 6) - result.size.width
                        drawText(result, topLeft = Offset(x, px(pos) - result.size.height / 2f))
                    }
                }
            }
            if (plan.axes) {
                val axisLength = if (plan.horizontal) frame.bottom - frame.top else frame.right - frame.left
                val capacity = if (largeText) 2 else WerewolfChartGeometry.labelCapacity(axisLength, plan.horizontal)
                WerewolfChartGeometry.shownLabels(rows.size, capacity).forEach { index ->
                    val rawLabel = WerewolfChartFormatting.formatRowX(rows[index], xScale, formatX, locale)
                    val labelText = if (rawLabel.length > 12) "${rawLabel.take(11)}\u2026" else rawLabel
                    val result = measurer.measure(AnnotatedString(labelText), tickStyle)
                    if (plan.horizontal) {
                        val x = if (rtl) mirrored(frame.left - 6) else mirrored(frame.left - 6) - result.size.width
                        drawText(result, topLeft = Offset(x, px(plan.positions[index]) - result.size.height / 2f))
                    } else {
                        val center = mirrored(plan.positions[index])
                        val x = when {
                            type == WerewolfChartType.Bar -> center - result.size.width / 2f
                            index == 0 -> if (rtl) center - result.size.width else center
                            index == rows.lastIndex -> if (rtl) center else center - result.size.width
                            else -> center - result.size.width / 2f
                        }
                        drawText(result, topLeft = Offset(x, px(frame.bottom + 8)))
                    }
                }
                val baseVal = if (plan.domain.from <= 0.0 && plan.domain.to >= 0.0) 0.0 else plan.domain.from
                val base = vPos(baseVal)
                drawLine(
                    color = tokens.colorBorderStrong,
                    start = if (plan.horizontal) Offset(mirrored(base), px(frame.top)) else Offset(mirrored(frame.left), px(base)),
                    end = if (plan.horizontal) Offset(mirrored(base), px(frame.bottom)) else Offset(mirrored(frame.right), px(base)),
                    strokeWidth = px(1.0),
                )
            }

            val clipLeft = minOf(mirrored(frame.left), mirrored(frame.right)) - px(4.0)
            val clipRight = maxOf(mirrored(frame.left), mirrored(frame.right)) + px(4.0)
            clipRect(left = clipLeft, top = px(frame.top - 4), right = clipRight, bottom = px(frame.bottom + 4)) {
                if (type == WerewolfChartType.Bar) {
                    val grouped = layout == WerewolfChartLayout.Grouped
                    val uniformStep = (if (plan.horizontal) frame.bottom - frame.top else frame.right - frame.left) / maxOf(1, rows.size)
                    val step = if (xScale != WerewolfChartXScale.Category && plan.positions.size > 1) {
                        plan.positions.zipWithNext { a, b -> kotlin.math.abs(b - a) }.filter { it > 0.0 }.minOrNull() ?: uniformStep
                    } else {
                        uniformStep
                    }
                    val band = WerewolfChartGeometry.barBand(step, plan.visibleIndices.size, grouped)
                    val breadthInfo = WerewolfChartGeometry.barBreadth(band, plan.visibleIndices.size, grouped)
                    plan.visibleIndices.forEachIndexed { slot, seriesIndex ->
                        val color = WerewolfChartPalette.fill(tokens, seriesIndex)
                        rows.indices.forEach { rowIndex ->
                            val seg = plan.stacks[rowIndex][slot]
                            if (seg != null && seg.start != seg.end) {
                                val startPos = vPos(seg.start)
                                val endPos = vPos(seg.end)
                                val cross = plan.positions[rowIndex] - band / 2.0 + (if (grouped) slot * breadthInfo.breadth + breadthInfo.gutter / 2.0 else 0.0)
                                val barThickness = maxOf(0.0, breadthInfo.breadth - breadthInfo.gutter)
                                val minV = minOf(startPos, endPos)
                                val lenV = kotlin.math.abs(endPos - startPos)
                                val leftPx = if (plan.horizontal) px(if (rtl) widthDp - (minV + lenV) else minV) else minOf(mirrored(cross), mirrored(cross + barThickness))
                                val topPx = if (plan.horizontal) px(cross) else px(minV)
                                val widthPx = if (plan.horizontal) px(lenV) else px(barThickness)
                                val heightPx = if (plan.horizontal) px(barThickness) else px(lenV)
                                val radiusPx = minOf(tokens.radiusInner.value * scale, minOf(widthPx, heightPx) / 2f)
                                val corner = androidx.compose.ui.geometry.CornerRadius(radiusPx, radiusPx)
                                drawRoundRect(color = color, topLeft = Offset(leftPx, topPx), size = androidx.compose.ui.geometry.Size(widthPx, heightPx), cornerRadius = corner)
                                if (distinguish) {
                                    val barPath = Path().apply {
                                        addRoundRect(androidx.compose.ui.geometry.RoundRect(leftPx, topPx, leftPx + widthPx, topPx + heightPx, corner))
                                    }
                                    clipPath(barPath) {
                                        WerewolfChartGeometry.patternLines((leftPx / scale).toDouble(), (topPx / scale).toDouble(), ((leftPx + widthPx) / scale).toDouble(), ((topPx + heightPx) / scale).toDouble(), seriesIndex).forEach { stripe ->
                                            drawLine(
                                                color = tokens.colorBackgroundSurface,
                                                start = Offset(px(stripe.x1), px(stripe.y1)),
                                                end = Offset(px(stripe.x2), px(stripe.y2)),
                                                strokeWidth = px(stripe.width),
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                } else {
                    plan.visibleIndices.forEachIndexed { slot, seriesIndex ->
                        val item = series[seriesIndex]
                        val color = WerewolfChartPalette.fill(tokens, seriesIndex)
                        val soft = WerewolfChartPalette.soft(tokens, seriesIndex)
                        val strong = WerewolfChartPalette.strong(tokens, seriesIndex)
                        val topPoints = rows.indices.map { row ->
                            plan.stacks[row][slot]?.let { WerewolfChartPoint(plan.positions[row], vPos(it.end)) }
                        }
                        val bottomPoints = rows.indices.map { row ->
                            plan.stacks[row][slot]?.let { WerewolfChartPoint(plan.positions[row], vPos(it.start)) }
                        }
                        if ((type == WerewolfChartType.Area || type == WerewolfChartType.Sparkline) && !item.comparison) {
                            val run = mutableListOf<Int>()
                            fun flushArea() {
                                if (run.isEmpty()) return
                                val upper = run.mapNotNull { topPoints[it] }
                                val lower = run.reversed().mapNotNull { bottomPoints[it] }
                                if (upper.size > 1) {
                                    val areaPath = pathOf(WerewolfChartGeometry.smoothPath(upper), scale, rtl, widthDp)
                                    WerewolfChartGeometry.smoothPath(lower).forEach { cmd ->
                                        val v = cmd.values
                                        when (cmd.kind) {
                                            'M', 'L' -> areaPath.lineTo(mirrored(v[0]), px(v[1]))
                                            'C' -> areaPath.cubicTo(mirrored(v[0]), px(v[1]), mirrored(v[2]), px(v[3]), mirrored(v[4]), px(v[5]))
                                        }
                                    }
                                    areaPath.close()
                                    if (distinguish && type == WerewolfChartType.Area) {
                                        drawPath(areaPath, soft)
                                        clipPath(areaPath) {
                                            WerewolfChartGeometry.patternLines(0.0, frame.top, widthDp, frame.bottom, seriesIndex).forEach { stripe ->
                                                drawLine(
                                                    color = color,
                                                    start = Offset(mirrored(stripe.x1), px(stripe.y1)),
                                                    end = Offset(mirrored(stripe.x2), px(stripe.y2)),
                                                    strokeWidth = px(stripe.width),
                                                )
                                            }
                                        }
                                    } else {
                                        // Solid stops only (no color alpha), fading from the strong series tint into the surface.
                                        drawPath(
                                            areaPath,
                                            brush = androidx.compose.ui.graphics.Brush.verticalGradient(
                                                colors = listOf(strong, tokens.colorBackgroundSurface),
                                                startY = px(frame.top),
                                                endY = px(frame.bottom),
                                            ),
                                        )
                                    }
                                }
                                run.clear()
                            }
                            rows.indices.forEach { row ->
                                if (topPoints[row] != null) run.add(row) else flushArea()
                            }
                            flushArea()
                        }
                        val dash = WerewolfChartGeometry.seriesDash(seriesIndex, item.comparison, distinguish)
                        val effect = dash?.let { PathEffect.dashPathEffect(it.map { d -> px(d) }.toFloatArray(), 0f) }
                        val segments = WerewolfChartGeometry.lineSegments(topPoints)
                        segments.forEach { segment ->
                            val outline = pathOf(WerewolfChartGeometry.smoothPath(segment), scale, rtl, widthDp)
                            drawPath(outline, color, style = Stroke(width = px(2.0), cap = StrokeCap.Round, join = StrokeJoin.Round, pathEffect = effect))
                            if (segment.size == 1) drawMarker(mirrored(segment[0].x), px(segment[0].y), color, tokens.colorBorderChartMarker, scale)
                        }
                        if (type == WerewolfChartType.Sparkline) {
                            segments.lastOrNull()?.lastOrNull()?.let { lastPoint ->
                                drawMarker(mirrored(lastPoint.x), px(lastPoint.y), color, tokens.colorBorderChartMarker, scale)
                            }
                        }
                    }
                }
            }

            if (inspected != null && inspected in rows.indices && !isSparkline) {
                if (plan.horizontal) {
                    val y = px(plan.positions[inspected])
                    drawLine(color = tokens.colorBorderStrong, start = Offset(mirrored(frame.left), y), end = Offset(mirrored(frame.right), y), strokeWidth = px(1.0))
                } else {
                    val x = mirrored(plan.positions[inspected])
                    drawLine(color = tokens.colorBorderStrong, start = Offset(x, px(frame.top)), end = Offset(x, px(frame.bottom)), strokeWidth = px(1.0))
                    if (type != WerewolfChartType.Bar) {
                        plan.visibleIndices.forEachIndexed { slot, seriesIndex ->
                            plan.stacks[inspected][slot]?.let { seg ->
                                drawMarker(x, px(vPos(seg.end)), WerewolfChartPalette.fill(tokens, seriesIndex), tokens.colorBorderChartMarker, scale)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PartsPlotCanvas(
    type: WerewolfChartType,
    label: String,
    items: List<WerewolfChartItem>,
    height: Dp,
    interactive: Boolean,
    pending: Boolean,
    locale: java.util.Locale,
    labels: WerewolfChartLabels,
    formatValue: ((Double, String) -> String)?,
    style: WerewolfChartStyle,
    inspected: Int?,
    onInspect: (Int?) -> Unit,
    modifier: Modifier,
) {
    val tokens = Werewolf.tokens
    val fonts = LocalWerewolfFonts.current
    val strings = LocalWerewolfStrings.current
    val measurer = rememberTextMeasurer()
    val scale = LocalDensity.current.density
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val differentiate = LocalWerewolfDifferentiateWithoutColor.current
    val shares = remember(items) { WerewolfChartGeometry.normalizedShares(items.map { it.value }).map { it ?: 0.0 } }
    val coloredCount = remember(items) { items.count { it.role != WerewolfChartItemRole.Other } }
    val paletteIndices = remember(items) {
        var slot = 0
        items.map { item -> if (item.role == WerewolfChartItemRole.Other) -1 else slot++ }
    }
    val summary = WerewolfChartModel.summary(label, type, items.size, items.size, strings)
    val partReadout = inspected?.let {
        WerewolfChartFormatting.partReadout(items, it, labels, locale, formatValue).spoken()
    }

    BoxWithConstraints(modifier.fillMaxWidth().height(height)) {
        val widthDp = maxWidth.value.toDouble()
        val heightDp = height.value.toDouble()
        val tapModifier = if (interactive) {
            Modifier.pointerInput(type, shares, widthDp, heightDp, rtl, inspected) {
                detectTapGestures { offset ->
                    val xDp = (offset.x / scale).toDouble()
                    val yDp = (offset.y / scale).toDouble()
                    if (type == WerewolfChartType.Composition) {
                        val lx = if (rtl) widthDp - xDp else xDp
                        val segments = WerewolfChartGeometry.compositionSegments(shares, widthDp, 0.0)
                        val hit = segments.firstOrNull { lx >= it.x && lx <= it.x + it.width }
                        onInspect(if (hit == null || hit.row == inspected) null else hit.row)
                    } else {
                        val dl = WerewolfChartGeometry.donutLayout(widthDp, heightDp)
                        val dx = xDp - widthDp / 2.0
                        val dy = yDp - heightDp / 2.0
                        val dist = kotlin.math.hypot(dx, dy)
                        if (dist >= dl.inner && dist <= dl.radius + WerewolfChartGeometry.ACTIVE_GROWTH) {
                            var angle = kotlin.math.atan2(dy, dx) + kotlin.math.PI / 2.0
                            if (angle < 0.0) angle += kotlin.math.PI * 2.0
                            val angles = WerewolfChartGeometry.donutAngles(shares, dl.radius)
                            val hit = angles.firstOrNull { angle >= it.start && angle <= it.end }
                            onInspect(if (hit == null || hit.row == inspected) null else hit.row)
                        } else {
                            onInspect(null)
                        }
                    }
                }
            }
        } else {
            Modifier
        }

        Canvas(
            Modifier
                .fillMaxWidth()
                .height(height)
                .then(tapModifier)
                .werewolfChartSemantics(
                    label = label,
                    summary = summary,
                    readout = if (pending) labels.loading else partReadout,
                    rowCount = items.size,
                    inspected = inspected,
                    onInspect = onInspect,
                    interactive = interactive,
                    nextLabel = strings.chartNextRow,
                    previousLabel = strings.chartPreviousRow,
                    firstLabel = strings.chartFirstRow,
                    lastLabel = strings.chartLastRow,
                    clearLabel = strings.clear,
                ),
        ) {
            fun px(value: Double): Float = (value * scale).toFloat()
            val distinguish = coloredCount > 4 || differentiate
            if (type == WerewolfChartType.Composition) {
                val segments = WerewolfChartGeometry.compositionSegments(shares, widthDp, 0.0)
                segments.forEach { seg ->
                    val active = inspected == seg.row
                    val top = if (active) 0.0 else WerewolfChartGeometry.ACTIVE_GROWTH
                    val barH = if (active) 14.0 + WerewolfChartGeometry.ACTIVE_GROWTH * 2 else 14.0
                    val rx = if (rtl) widthDp - (seg.x + seg.width) else seg.x
                    val pIdx = paletteIndices[seg.row]
                    val fillColor = if (pIdx == -1) tokens.colorBackgroundGray else WerewolfChartPalette.fill(tokens, pIdx)
                    val radiusPx = minOf(px(seg.width), px(barH)) / 2f
                    val corner = androidx.compose.ui.geometry.CornerRadius(radiusPx, radiusPx)
                    drawRoundRect(color = fillColor, topLeft = Offset(px(rx), px(top)), size = androidx.compose.ui.geometry.Size(px(seg.width), px(barH)), cornerRadius = corner)
                    if (pIdx == -1) {
                        val box = Path().apply {
                            addRoundRect(androidx.compose.ui.geometry.RoundRect(px(rx), px(top), px(rx + seg.width), px(top + barH), corner))
                        }
                        clipPath(box) {
                            WerewolfChartGeometry.patternLines(rx, top, rx + seg.width, top + barH, 0).forEach { stripe ->
                                drawLine(color = tokens.colorBorder, start = Offset(px(stripe.x1), px(stripe.y1)), end = Offset(px(stripe.x2), px(stripe.y2)), strokeWidth = px(stripe.width))
                            }
                        }
                        drawRoundRect(color = tokens.colorBorder, topLeft = Offset(px(rx), px(top)), size = androidx.compose.ui.geometry.Size(px(seg.width), px(barH)), cornerRadius = corner, style = Stroke(width = px(1.0)))
                    } else if (distinguish) {
                        val box = Path().apply {
                            addRoundRect(androidx.compose.ui.geometry.RoundRect(px(rx), px(top), px(rx + seg.width), px(top + barH), corner))
                        }
                        clipPath(box) {
                            WerewolfChartGeometry.patternLines(rx, top, rx + seg.width, top + barH, pIdx).forEach { stripe ->
                                drawLine(color = tokens.colorBackgroundSurface, start = Offset(px(stripe.x1), px(stripe.y1)), end = Offset(px(stripe.x2), px(stripe.y2)), strokeWidth = px(stripe.width))
                            }
                        }
                    }
                }
            } else {
                val dl = WerewolfChartGeometry.donutLayout(widthDp, heightDp)
                val cx = widthDp / 2.0
                val cy = heightDp / 2.0
                val angles = WerewolfChartGeometry.donutAngles(shares, dl.radius)
                val ordered = angles.filter { inspected != it.row } + angles.filter { inspected == it.row }
                ordered.forEach { sector ->
                    val active = inspected == sector.row
                    val outer = if (active) dl.radius + WerewolfChartGeometry.ACTIVE_GROWTH else dl.radius
                    val cmds = WerewolfChartGeometry.donutSector(WerewolfChartDonutSector(cx, cy, dl.inner, outer, sector.drawStart, sector.drawEnd))
                    val p = Path()
                    var curX = cx
                    var curY = cy
                    cmds.forEach { cmd ->
                        val v = cmd.values
                        when (cmd.kind) {
                            'M' -> {
                                curX = v[0]
                                curY = v[1]
                                p.moveTo(px(curX), px(curY))
                            }
                            'L' -> {
                                curX = v[0]
                                curY = v[1]
                                p.lineTo(px(curX), px(curY))
                            }
                            'A' -> {
                                val rx = v[0]
                                val sweep = v[4] > 0.5
                                val ex = v[5]
                                val ey = v[6]
                                val a0 = Math.toDegrees(kotlin.math.atan2(curY - cy, curX - cx)).toFloat()
                                var a1 = Math.toDegrees(kotlin.math.atan2(ey - cy, ex - cx)).toFloat()
                                var sweepDeg = a1 - a0
                                if (sweep && sweepDeg < 0f) sweepDeg += 360f
                                if (!sweep && sweepDeg > 0f) sweepDeg -= 360f
                                p.arcTo(
                                    rect = androidx.compose.ui.geometry.Rect(px(cx - rx), px(cy - rx), px(cx + rx), px(cy + rx)),
                                    startAngleDegrees = a0,
                                    sweepAngleDegrees = sweepDeg,
                                    forceMoveTo = false,
                                )
                                curX = ex
                                curY = ey
                            }
                            'Z' -> p.close()
                        }
                    }
                    val pIdx = paletteIndices[sector.row]
                    val fillColor = if (pIdx == -1) tokens.colorBackgroundGray else WerewolfChartPalette.fill(tokens, pIdx)
                    drawPath(p, fillColor)
                    if (pIdx == -1) {
                        clipPath(p) {
                            WerewolfChartGeometry.patternLines(cx - outer, cy - outer, cx + outer, cy + outer, 0).forEach { stripe ->
                                drawLine(color = tokens.colorBorder, start = Offset(px(stripe.x1), px(stripe.y1)), end = Offset(px(stripe.x2), px(stripe.y2)), strokeWidth = px(stripe.width))
                            }
                        }
                        drawPath(p, tokens.colorBorder, style = Stroke(width = px(1.0)))
                    } else if (distinguish) {
                        clipPath(p) {
                            WerewolfChartGeometry.patternLines(cx - outer, cy - outer, cx + outer, cy + outer, pIdx).forEach { stripe ->
                                drawLine(color = tokens.colorBackgroundSurface, start = Offset(px(stripe.x1), px(stripe.y1)), end = Offset(px(stripe.x2), px(stripe.y2)), strokeWidth = px(stripe.width))
                            }
                        }
                    }
                }
                val total = items.sumOf { it.value }
                val formattedTotal = WerewolfChartFormatting.formatNumber(total, "total", formatValue, locale)
                val compactTotal = WerewolfChartFormat.compact(total, locale)
                val shownTotal = if (formattedTotal.length * 12.0 <= dl.inner * 1.6) formattedTotal else if (compactTotal.length * 12.0 <= dl.inner * 1.6) compactTotal else ""
                if (shownTotal.isNotEmpty()) {
                    val totalStyle = TextStyle(
                        color = style.rootColor,
                        fontSize = tokens.fontSizeLg,
                        fontWeight = androidx.compose.ui.text.font.FontWeight.Medium,
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontFeatureSettings = "tnum",
                    )
                    val subStyle = TextStyle(
                        color = style.plotAxisColor,
                        fontSize = style.plotAxisFontSize,
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                    )
                    val totalResult = measurer.measure(AnnotatedString(shownTotal), totalStyle)
                    val subResult = measurer.measure(AnnotatedString(labels.total), subStyle)
                    val gapPx = tokens.spacing2xs.value * scale
                    val blockTop = px(cy) - (totalResult.size.height + subResult.size.height + gapPx) / 2f
                    drawText(totalResult, topLeft = Offset(px(cx) - totalResult.size.width / 2f, blockTop))
                    drawText(subResult, topLeft = Offset(px(cx) - subResult.size.width / 2f, blockTop + totalResult.size.height + gapPx))
                }
            }
        }
    }
}

@Composable
fun WerewolfChartLegendItem(
    type: WerewolfChartType,
    label: String,
    paletteIndex: Int,
    style: WerewolfChartStyle,
    modifier: Modifier = Modifier,
    valueText: String? = null,
    shareText: String? = null,
    comparison: Boolean = false,
    distinguish: Boolean = false,
    hidden: Boolean = false,
    isOther: Boolean = false,
    onToggle: (() -> Unit)? = null,
) {
    val t = Werewolf.tokens
    val fonts = LocalWerewolfFonts.current
    val largeText = rememberLargeText()
    val labelColor = if (hidden) t.colorTextTertiary else if (onToggle != null) t.colorTextSecondary else style.legendLabelColor
    val interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val shape = werewolfCornerShape(style.legendItemRadius)
    val rowModifier = if (onToggle != null) {
        modifier
            .then(if (largeText) Modifier.fillMaxWidth() else Modifier)
            .semantics(mergeDescendants = true) {
                contentDescription = label
            }
            .toggleable(
                value = !hidden,
                interactionSource = interactionSource,
                indication = null,
                role = androidx.compose.ui.semantics.Role.Button,
                onValueChange = { onToggle() },
            )
            .werewolfHitArea()
            .heightIn(min = style.legendItemMinHeight)
            .werewolfOverlay(t.colorOverlayPressed, shape, pressed)
            .werewolfPressScale(pressed)
            .padding(horizontal = t.spacingSm)
    } else {
        modifier.fillMaxWidth().then(if (largeText) Modifier.heightIn(min = style.legendItemMinHeight) else Modifier)
    }
    androidx.compose.foundation.layout.Row(
        modifier = rowModifier,
        verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
        horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(style.legendItemGap),
    ) {
        WerewolfChartKey(type = type, paletteIndex = paletteIndex, comparison = comparison, distinguish = distinguish, hidden = hidden, isOther = isOther)
        androidx.compose.foundation.text.BasicText(
            text = label,
            style = TextStyle(
                color = labelColor,
                fontSize = style.legendLabelFontSize,
                fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                textDecoration = if (hidden) androidx.compose.ui.text.style.TextDecoration.LineThrough else null,
            ),
            maxLines = if (largeText) Int.MAX_VALUE else 1,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
            modifier = if (valueText != null) Modifier.weight(1f) else Modifier,
        )
        if (valueText != null) {
            androidx.compose.foundation.text.BasicText(
                text = valueText,
                style = TextStyle(color = style.legendValueColor, fontSize = style.legendValueFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans), fontFeatureSettings = "tnum"),
            )
        }
        if (shareText != null) {
            androidx.compose.foundation.text.BasicText(
                text = shareText,
                style = TextStyle(color = style.legendValueColor, fontSize = style.legendValueFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans), fontFeatureSettings = "tnum"),
            )
        }
    }
}
