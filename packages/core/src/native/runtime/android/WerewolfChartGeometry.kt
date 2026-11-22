// Werewolf native runtime. Hand-written, independent of the seed.
// A port of registry/werewolf/lib/chart/geometry.ts, checked against packages/core/test/fixtures/chart-geometry.json.
package dev.werewolfui.runtime

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin

/** A pair of numbers: a value domain, or the pixel range a domain maps to. */
data class WerewolfChartSpan(val from: Double, val to: Double)

data class WerewolfChartPoint(val x: Double, val y: Double)

data class WerewolfChartStackValue(val start: Double, val end: Double)

/** One command of a path in the web's vocabulary: M, L, C (three points), A (rx ry rotation large sweep x y) or Z. */
class WerewolfChartPathCommand(val kind: Char, val values: List<Double>)

data class WerewolfChartDonutSector(val cx: Double, val cy: Double, val inner: Double, val outer: Double, val start: Double, val end: Double)

data class WerewolfChartFrame(val left: Double, val right: Double, val top: Double, val bottom: Double)

data class WerewolfChartBreadth(val breadth: Double, val gutter: Double)

data class WerewolfChartDonutLayout(val diameter: Double, val radius: Double, val inner: Double)

data class WerewolfChartAngle(val row: Int, val start: Double, val end: Double, val drawStart: Double, val drawEnd: Double)

data class WerewolfChartSegment(val row: Int, val x: Double, val width: Double)

/** One stripe of a series pattern: a line segment and its stroke width, in the plot's coordinates. */
data class WerewolfChartPatternLine(val x1: Double, val y1: Double, val x2: Double, val y2: Double, val width: Double)

object WerewolfChartGeometry {
    const val BAR_SHARE = 0.62
    const val BAR_MAX = 28.0
    const val STACK_MAX = 44.0
    const val BAR_GAP = 2.0
    const val AXIS_TOP = 14.0
    const val AXIS_BOTTOM = 30.0
    const val AXIS_RIGHT = 20.0
    const val BARE_INSET = 5.0
    const val GUTTER_MIN = 32.0
    const val GUTTER_SHARE = 0.3
    const val CATEGORY_GUTTER_MAX = 88.0
    const val LABEL_ADVANCE = 7.0
    const val LABEL_PADDING = 12.0
    const val ACTIVE_GROWTH = 4.0
    const val PART_GAP = 2.0
    const val MARKER_RADIUS = 3.0
    const val LABEL_CHARACTER = 8.0

    private const val FULL_CIRCLE = PI * 2
    private const val EPSILON = 2.220446049250313e-16

    fun scaleLinear(value: Double, domain: WerewolfChartSpan, range: WerewolfChartSpan): Double {
        val originalDistance = domain.to - domain.from
        val originalOffset = value - domain.from
        val largest = max(max(abs(domain.from), abs(domain.to)), abs(value))
        val magnitude = if (largest == 0.0 || largest.isNaN()) 1.0 else largest
        val start = domain.from / magnitude
        val distance = domain.to / magnitude - start
        val proportion = if (originalDistance == 0.0) {
            0.5
        } else if (originalDistance.isFinite() && originalOffset.isFinite()) {
            originalOffset / originalDistance
        } else {
            (value / magnitude - start) / distance
        }
        return range.from * (1 - proportion) + range.to * proportion
    }

    fun domainMidpoint(domain: WerewolfChartSpan): Double = domain.from / 2 + domain.to / 2

    fun valueDomain(values: List<Double?>, includeZero: Boolean): WerewolfChartSpan {
        val finite = values.filterNotNull().filter { it.isFinite() }
        if (finite.isEmpty()) return WerewolfChartSpan(0.0, 1.0)
        var low = if (includeZero) 0.0 else Double.POSITIVE_INFINITY
        var high = if (includeZero) 0.0 else Double.NEGATIVE_INFINITY
        for (value in finite) {
            low = min(low, value)
            high = max(high, value)
        }
        if (low == high) {
            if (low == 0.0) return WerewolfChartSpan(0.0, 1.0)
            val scaled = abs(low) * 0.1
            val padding = if (scaled == 0.0) Double.MIN_VALUE else scaled
            if ((low - padding).isFinite()) low -= padding
            if ((high + padding).isFinite()) high += padding
        }
        return WerewolfChartSpan(low, high)
    }

    fun normalizedShares(values: List<Double?>): List<Double?> {
        var total = 0.0
        for (value in values) total += value ?: 0.0
        return values.map { value -> if (value == null) null else if (total == 0.0) 0.0 else value / total * 100 }
    }

    fun stackValues(values: List<Double?>): List<WerewolfChartStackValue?> {
        var positive = 0.0
        var negative = 0.0
        return values.map { value ->
            if (value == null) {
                null
            } else {
                val start = if (value < 0) negative else positive
                val end = start + value
                if (value < 0) negative = end else positive = end
                WerewolfChartStackValue(start, end)
            }
        }
    }

    fun lineSegments(points: List<WerewolfChartPoint?>): List<List<WerewolfChartPoint>> {
        val segments = ArrayList<List<WerewolfChartPoint>>()
        var current = ArrayList<WerewolfChartPoint>()
        for (point in points) {
            if (point == null) {
                if (current.isNotEmpty()) segments.add(current)
                current = ArrayList()
            } else {
                current.add(point)
            }
        }
        if (current.isNotEmpty()) segments.add(current)
        return segments
    }

    fun linePath(points: List<WerewolfChartPoint>): List<WerewolfChartPathCommand> =
        points.mapIndexed { index, point -> WerewolfChartPathCommand(if (index == 0) 'M' else 'L', listOf(point.x, point.y)) }

    /** Monotone cubic path through the points: smooth, yet it never overshoots a value or invents a peak. */
    fun smoothPath(points: List<WerewolfChartPoint>): List<WerewolfChartPathCommand> {
        val count = points.size
        if (count < 3) return linePath(points)
        val dx = DoubleArray(count - 1)
        val slope = DoubleArray(count - 1)
        for (index in 0 until count - 1) {
            dx[index] = points[index + 1].x - points[index].x
            slope[index] = if (dx[index] == 0.0) 0.0 else (points[index + 1].y - points[index].y) / dx[index]
        }
        val tangent = DoubleArray(count) { index ->
            if (index == 0) {
                slope[0]
            } else if (index == count - 1) {
                slope[count - 2]
            } else {
                val before = slope[index - 1]
                val after = slope[index]
                if (before * after <= 0) {
                    0.0
                } else {
                    (3 * (dx[index - 1] + dx[index])) / ((2 * dx[index] + dx[index - 1]) / before + (dx[index] + 2 * dx[index - 1]) / after)
                }
            }
        }
        val commands = ArrayList<WerewolfChartPathCommand>()
        commands.add(WerewolfChartPathCommand('M', listOf(points[0].x, points[0].y)))
        for (index in 0 until count - 1) {
            val third = dx[index] / 3
            val from = points[index]
            val to = points[index + 1]
            commands.add(
                WerewolfChartPathCommand(
                    'C',
                    listOf(from.x + third, from.y + tangent[index] * third, to.x - third, to.y - tangent[index + 1] * third, to.x, to.y),
                ),
            )
        }
        return commands
    }

    private fun radialPoint(cx: Double, cy: Double, radius: Double, angle: Double): List<Double> =
        listOf(cx + radius * cos(angle - PI / 2), cy + radius * sin(angle - PI / 2))

    fun donutSector(sector: WerewolfChartDonutSector): List<WerewolfChartPathCommand> {
        val (cx, cy, inner, outer, start, end) = sector
        if (end <= start || outer <= 0) return emptyList()
        fun point(radius: Double, angle: Double) = radialPoint(cx, cy, radius, angle)
        fun move(kind: Char, values: List<Double>) = WerewolfChartPathCommand(kind, values)
        fun arc(radius: Double, large: Double, sweep: Double, to: List<Double>) =
            WerewolfChartPathCommand('A', listOf(radius, radius, 0.0, large, sweep) + to)
        if (end - start >= FULL_CIRCLE - EPSILON * 8) {
            val middle = start + PI
            return listOf(
                move('M', point(outer, start)),
                arc(outer, 1.0, 1.0, point(outer, middle)),
                arc(outer, 1.0, 1.0, point(outer, end)),
                move('L', point(inner, end)),
                arc(inner, 1.0, 0.0, point(inner, middle)),
                arc(inner, 1.0, 0.0, point(inner, start)),
                WerewolfChartPathCommand('Z', emptyList()),
            )
        }
        val large = if (end - start > PI) 1.0 else 0.0
        return listOf(
            move('M', point(outer, start)),
            arc(outer, large, 1.0, point(outer, end)),
            move('L', point(inner, end)),
            arc(inner, large, 0.0, point(inner, start)),
            WerewolfChartPathCommand('Z', emptyList()),
        )
    }

    // StrictMath.pow is fdlibm, the algorithm V8 uses for **, so a tick step matches the web to the last bit.
    private fun pow10(exponent: Int): Double = StrictMath.pow(10.0, exponent.toDouble())

    private fun tickStep(span: Double, intervals: Int): Double? {
        val rough = span / max(1, intervals)
        if (!span.isFinite() || rough <= 0) return null
        val magnitude = pow10(floor(log10(rough)).toInt())
        val fraction = rough / magnitude
        val factor = if (fraction < 1.5) 1.0 else if (fraction < 3.5) 2.0 else if (fraction < 7.5) 5.0 else 10.0
        val step = factor * magnitude
        return if (step.isFinite() && step > 0) step else null
    }

    /** Human-readable ticks inside the domain, retaining the caller's exact scale bounds. */
    fun chartTicks(domain: WerewolfChartSpan, intervals: Int = 4): List<Double> {
        val span = domain.to - domain.from
        if (!span.isFinite() || span <= 0) return listOf(domain.from, domainMidpoint(domain), domain.to)
        val step = tickStep(span, intervals) ?: return listOf(domain.from, domain.to)
        val first = ceil(domain.from / step) * step
        val count = min(10.0, max(0.0, floor((domain.to - first) / step) + 1)).toInt()
        val ticks = List(count) { index -> first + index * step }
        return if (ticks.size >= 2) ticks else listOf(domain.from, domain.to)
    }

    /** Extends a derived domain outward to whole tick steps, so the extreme marks never touch the plot edge unlabeled. */
    fun niceDomain(domain: WerewolfChartSpan, intervals: Int = 4): WerewolfChartSpan {
        val step = tickStep(domain.to - domain.from, intervals) ?: return domain
        val low = floor(domain.from / step) * step
        val high = ceil(domain.to / step) * step
        return if (low.isFinite() && high.isFinite() && high > low) WerewolfChartSpan(low, high) else domain
    }

    /** Interval count for a value axis of a given pixel length, about one label per spacing. */
    fun tickIntervals(length: Double, spacing: Double): Int = max(1.0, min(8.0, floor(length / spacing))).toInt()

    fun barBand(step: Double, count: Int, grouped: Boolean): Double {
        val series = max(1, count)
        val limit = if (grouped) series * BAR_MAX + (series - 1) * BAR_GAP else STACK_MAX
        return min(step * BAR_SHARE, limit)
    }

    fun barBreadth(band: Double, count: Int, grouped: Boolean): WerewolfChartBreadth {
        val breadth = band / (if (grouped) count else 1)
        return WerewolfChartBreadth(breadth, if (grouped && count > 1) min(BAR_GAP, breadth * 0.25) else 0.0)
    }

    /** The per-character estimate gutter: the longest tick label, capped to a share of the plot. `length` counts UTF-16 units like the web. */
    fun valueGutter(labels: List<String>, width: Double): Double {
        var widest = GUTTER_MIN
        for (label in labels) widest = max(widest, label.length * LABEL_ADVANCE + LABEL_PADDING)
        return min(widest, width * GUTTER_SHARE)
    }

    fun categoryGutter(width: Double): Double = min(CATEGORY_GUTTER_MAX, width * GUTTER_SHARE)

    fun axesVisible(width: Double, height: Double, compact: Boolean, axes: Boolean): Boolean =
        !compact && axes && width >= 160 && height >= 100

    fun plotFrame(width: Double, height: Double, axes: Boolean, gutter: Double): WerewolfChartFrame {
        val top = if (axes) AXIS_TOP else BARE_INSET
        val bottom = max(top + 1, height - (if (axes) AXIS_BOTTOM else BARE_INSET))
        val left = if (axes) gutter else BARE_INSET
        val right = max(left + 1, width - (if (axes) AXIS_RIGHT else BARE_INSET))
        return WerewolfChartFrame(left, right, top, bottom)
    }

    fun labelCapacity(length: Double, horizontal: Boolean): Int = max(2.0, floor(length / (if (horizontal) 20 else 80))).toInt()

    fun shownLabels(count: Int, capacity: Int): List<Int> {
        val step = max(1.0, ceil((count - 1).toDouble() / max(1, capacity - 1))).toInt()
        val shown = ArrayList<Int>()
        for (index in 0 until count) {
            if (index == count - 1 || (index % step == 0 && index <= count - 1 - step)) shown.add(index)
        }
        return shown
    }

    fun donutLayout(width: Double, height: Double): WerewolfChartDonutLayout {
        val diameter = max(32.0, min(min(220.0, height), width * 0.52))
        val radius = diameter / 2 - ACTIVE_GROWTH
        return WerewolfChartDonutLayout(diameter, radius, radius * 0.68)
    }

    fun donutAngles(shares: List<Double>, radius: Double): List<WerewolfChartAngle> {
        val pad = if (shares.count { it > 0 } > 1) PART_GAP / radius else 0.0
        var angle = 0.0
        val sectors = ArrayList<WerewolfChartAngle>()
        shares.forEachIndexed { row, share ->
            val start = angle
            angle += share / 100 * PI * 2
            if (share > 0) {
                val trim = angle - start > pad * 2
                sectors.add(WerewolfChartAngle(row, start, angle, if (trim) start + pad / 2 else start, if (trim) angle - pad / 2 else angle))
            }
        }
        return sectors
    }

    fun compositionSegments(shares: List<Double>, width: Double, inset: Double = 2.0): List<WerewolfChartSegment> {
        val room = max(1.0, max(1.0, width - inset * 2) - PART_GAP * max(0, shares.count { it > 0 } - 1))
        var x = inset
        val segments = ArrayList<WerewolfChartSegment>()
        shares.forEachIndexed { row, share ->
            if (share > 0) {
                val segmentWidth = share / 100 * room
                segments.add(WerewolfChartSegment(row, x, segmentWidth))
                x += segmentWidth + PART_GAP
            }
        }
        return segments
    }

    // Dash tables of the web's seriesDash: a lone number list is a dash then a gap, repeated.
    private val dashes: List<List<Double>?> = listOf(
        null,
        listOf(7.0, 4.0),
        listOf(2.0, 4.0),
        listOf(10.0, 3.0, 2.0, 3.0),
        listOf(12.0, 4.0),
        listOf(3.0, 3.0, 9.0, 3.0),
        listOf(1.0, 3.0),
        listOf(8.0, 3.0, 1.0, 3.0, 1.0, 3.0),
    )
    private val comparisonDashes: List<List<Double>?> = listOf(
        listOf(5.0, 4.0),
        listOf(6.0, 4.0),
        listOf(2.0, 4.0),
        listOf(10.0, 3.0, 2.0, 3.0),
        listOf(12.0, 4.0),
        listOf(3.0, 3.0, 9.0, 3.0),
        listOf(1.0, 3.0),
        listOf(8.0, 3.0, 1.0, 3.0, 1.0, 3.0),
    )

    fun seriesDash(index: Int, comparison: Boolean = false, distinguish: Boolean = false): List<Double>? {
        if (!comparison && !distinguish) return null
        val table = if (comparison) comparisonDashes else dashes
        return table[index.mod(table.size)]
    }

    /** The row whose position is nearest to `position`; the first of two equally near rows wins, as on the web. */
    fun nearestIndex(positions: List<Double>, position: Double): Int {
        var best = 0
        positions.forEachIndexed { index, value ->
            if (abs(value - position) < abs(positions[best] - position)) best = index
        }
        return best
    }

    /**
     * Stripes that cover a rectangle for one series, at the web's pattern angle and spacing: a stripe every `6 + 2 * index`,
     * rotated 45 degrees (-45 for odd series), plus a thinner cross line from the fifth series.
     */
    fun patternLines(left: Double, top: Double, right: Double, bottom: Double, index: Int): List<WerewolfChartPatternLine> {
        val size = 6.0 + index * 2.0
        val angle = (if (index % 2 == 1) -45.0 else 45.0) * PI / 180
        val ux = cos(angle)
        val uy = sin(angle)
        val vx = -uy
        val vy = ux
        val corners = listOf(left to top, right to top, left to bottom, right to bottom)
        val along = corners.map { it.first * ux + it.second * uy }
        val across = corners.map { it.first * vx + it.second * vy }
        val uLow = along.min()
        val uHigh = along.max()
        val vLow = across.min()
        val vHigh = across.max()
        val lines = ArrayList<WerewolfChartPatternLine>()
        var k = ceil(uLow / size)
        while (k * size <= uHigh) {
            val u = k * size
            lines.add(WerewolfChartPatternLine(u * ux + vLow * vx, u * uy + vLow * vy, u * ux + vHigh * vx, u * uy + vHigh * vy, 2.0))
            k += 1.0
        }
        if (index > 3) {
            val offset = 3.0 + index
            var j = ceil((vLow - offset) / size)
            while (j * size + offset <= vHigh) {
                val v = j * size + offset
                lines.add(WerewolfChartPatternLine(uLow * ux + v * vx, uLow * uy + v * vy, uHigh * ux + v * vx, uHigh * uy + v * vy, 1.0))
                j += 1.0
            }
        }
        return lines
    }
}
