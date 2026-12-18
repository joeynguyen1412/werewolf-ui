// Werewolf native runtime. Hand-written, independent of the seed.
// Pure value math with no UI dependency.
package dev.werewolfui.runtime

import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.roundToInt
import kotlin.math.roundToLong

/** The value math of a one-thumb range control, shared by the control, its accessibility actions and the tests. */
object WerewolfRange {
    /** More ticks than this are not drawn under the track. */
    const val MAX_TICKS = 21

    fun clamp(value: Float, min: Float, max: Float): Float = if (max > min && !value.isNaN()) value.coerceIn(min, max) else min

    fun fraction(value: Float, min: Float, max: Float): Float = if (max > min) (clamp(value, min, max) - min) / (max - min) else 0f

    /** The nearest stop to [value]: a multiple of [step] counted from [min], or [max] itself. A step of zero or less leaves the value as it is. */
    fun snap(value: Float, min: Float, max: Float, step: Float): Float {
        val clamped = clamp(value, min, max)
        if (step <= 0f || max <= min) return clamped
        val grid = clamp(tidy(min + ((clamped - min) / step).roundToInt() * step), min, max)
        return if (abs(max - clamped) <= abs(grid - clamped)) max else grid
    }

    /** The value under a finger at [fraction] (0 to 1) of the travel. Snaps to [step] only when [snaps] is true. */
    fun valueAt(fraction: Float, min: Float, max: Float, step: Float, snaps: Boolean): Float {
        val raw = min + fraction.coerceIn(0f, 1f) * (max - min)
        return if (snaps) snap(raw, min, max, step) else clamp(raw, min, max)
    }

    /** One accessibility step, [count] steps away. A stepped range moves between its stops; a continuous range moves by the step and keeps its value. */
    fun adjusted(value: Float, count: Int, min: Float, max: Float, step: Float, snaps: Boolean): Float {
        if (max <= min) return min
        val size = if (step > 0f) step else (max - min) / 100f
        if (!snaps) return clamp(value + count * size, min, max)
        var next = clamp(value, min, max)
        repeat(abs(count)) {
            next = if (count > 0) nextStop(next, min, max, size) else previousStop(next, min, max, size)
        }
        return next
    }

    /** The number of stops of a stepped range: the multiples of [step] and [max]. Zero when [step] is not positive. */
    fun stopCount(min: Float, max: Float, step: Float): Int {
        if (step <= 0f || max <= min) return 0
        val steps = minOf((max - min) / step + 0.000001f, 1e9f).toInt()
        val onGrid = tidy(min + steps * step) >= max - 0.000001f
        return steps + if (onGrid) 1 else 2
    }

    /** The tick values of a stepped range, or none when there are fewer than two or more than [MAX_TICKS]. */
    fun tickValues(min: Float, max: Float, step: Float): List<Float> {
        val count = stopCount(min, max, step)
        if (count < 2 || count > MAX_TICKS) return emptyList()
        return List(count) { if (it == count - 1) max else tidy(min + it * step) }
    }

    /** The value as text: whole numbers without a decimal point, others to at most two decimals. */
    fun text(value: Float): String {
        val rounded = (value.toDouble() * 100.0).roundToLong() / 100.0
        return if (rounded == rounded.roundToLong().toDouble()) rounded.roundToLong().toString() else rounded.toString()
    }

    private fun nextStop(value: Float, min: Float, max: Float, step: Float): Float {
        if (value >= max) return max
        val index = floor((value - min) / step + 0.000001f) + 1
        return clamp(tidy(min + index * step), min, max)
    }

    private fun previousStop(value: Float, min: Float, max: Float, step: Float): Float {
        if (value <= min) return min
        val index = ceil((value - min) / step - 0.000001f) - 1
        return clamp(tidy(min + index * step), min, max)
    }

    private fun tidy(value: Float): Float = ((value.toDouble() * 1_000_000.0).roundToLong() / 1_000_000.0).toFloat()
}

/**
 * Reads a number typed in a field. Where the device writes decimals with a comma, the keyboard types a comma, so the
 * locale's separator reads as the decimal point; the point itself is read too.
 */
object WerewolfNumberText {
    fun parse(text: String, decimalSeparator: Char = java.text.DecimalFormatSymbols.getInstance().decimalSeparator): Float? {
        var trimmed = text.trim().replace('\u2212', '-')
        if (decimalSeparator != '.') trimmed = trimmed.replace(decimalSeparator, '.')
        val value = trimmed.toFloatOrNull() ?: return null
        return if (value.isFinite()) value else null
    }
}
