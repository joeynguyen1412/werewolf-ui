// Werewolf native runtime. Hand-written, independent of the seed.
// Pure value math with no UI dependency.
package dev.werewolfui.runtime

import kotlin.math.roundToInt
import kotlin.math.roundToLong

/** The value math of a one-thumb range control, shared by the control, its accessibility actions and the tests. */
object WerewolfRange {
    /** More ticks than this are not drawn under the track. */
    const val MAX_TICKS = 21

    fun clamp(value: Float, min: Float, max: Float): Float = if (max > min) value.coerceIn(min, max) else min

    fun fraction(value: Float, min: Float, max: Float): Float = if (max > min) (clamp(value, min, max) - min) / (max - min) else 0f

    /** The nearest multiple of [step] counted from [min], kept inside the range. A step of zero or less leaves the value as it is. */
    fun snap(value: Float, min: Float, max: Float, step: Float): Float {
        val clamped = clamp(value, min, max)
        if (step <= 0f) return clamped
        val count = ((clamped - min) / step).roundToInt()
        return clamp(tidy(min + count * step), min, max)
    }

    /** The value under a finger at [fraction] (0 to 1) of the travel. Snaps to [step] only when [snaps] is true. */
    fun valueAt(fraction: Float, min: Float, max: Float, step: Float, snaps: Boolean): Float {
        val raw = min + fraction.coerceIn(0f, 1f) * (max - min)
        return if (snaps) snap(raw, min, max, step) else clamp(raw, min, max)
    }

    /** One accessibility increment or decrement: [count] steps away, snapped. */
    fun adjusted(value: Float, count: Int, min: Float, max: Float, step: Float): Float {
        val size = if (step > 0f) step else (max - min) / 100f
        return snap(value + count * size, min, max, size)
    }

    /** The tick values of a stepped range, or none when there are fewer than two or more than [MAX_TICKS]. */
    fun tickValues(min: Float, max: Float, step: Float): List<Float> {
        if (step <= 0f || max <= min) return emptyList()
        val count = ((max - min) / step + 0.000001f).toInt() + 1
        if (count < 2 || count > MAX_TICKS) return emptyList()
        return List(count) { tidy(min + it * step) }
    }

    /** The value as text: whole numbers without a decimal point, others to at most two decimals. */
    fun text(value: Float): String {
        val rounded = (value.toDouble() * 100.0).roundToLong() / 100.0
        return if (rounded == rounded.roundToLong().toDouble()) rounded.roundToLong().toString() else rounded.toString()
    }

    private fun tidy(value: Float): Float = ((value.toDouble() * 1_000_000.0).roundToLong() / 1_000_000.0).toFloat()
}
