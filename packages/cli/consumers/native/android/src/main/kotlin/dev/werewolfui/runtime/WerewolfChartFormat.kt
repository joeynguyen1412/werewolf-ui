// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.icu.text.CompactDecimalFormat
import android.icu.text.NumberFormat
import java.util.Locale

object WerewolfChartFormat {
    /** A tick label in compact locale notation, such as 1.2M, so it never needs truncation. */
    fun compact(value: Double, locale: Locale = Locale.getDefault()): String {
        val format = CompactDecimalFormat.getInstance(locale, CompactDecimalFormat.CompactStyle.SHORT)
        format.maximumFractionDigits = 1
        return format.format(value)
    }

    /** A full value in locale notation, used by the readout. */
    fun value(value: Double, locale: Locale = Locale.getDefault()): String = NumberFormat.getInstance(locale).format(value)
}
