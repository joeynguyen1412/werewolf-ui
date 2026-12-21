// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.ui.graphics.Color
import dev.werewolfui.tokens.WerewolfTokens

/** The ordered series roles, color-chart-1 to color-chart-8, pinned to tokens/chart-palette.json by a test. */
object WerewolfChartPalette {
    const val COUNT = 8

    fun fill(tokens: WerewolfTokens, index: Int): Color = when (index.mod(COUNT)) {
        0 -> tokens.colorChart1
        1 -> tokens.colorChart2
        2 -> tokens.colorChart3
        3 -> tokens.colorChart4
        4 -> tokens.colorChart5
        5 -> tokens.colorChart6
        6 -> tokens.colorChart7
        else -> tokens.colorChart8
    }

    fun soft(tokens: WerewolfTokens, index: Int): Color = when (index.mod(COUNT)) {
        0 -> tokens.colorBackgroundChart1
        1 -> tokens.colorBackgroundChart2
        2 -> tokens.colorBackgroundChart3
        3 -> tokens.colorBackgroundChart4
        4 -> tokens.colorBackgroundChart5
        5 -> tokens.colorBackgroundChart6
        6 -> tokens.colorBackgroundChart7
        else -> tokens.colorBackgroundChart8
    }

    fun strong(tokens: WerewolfTokens, index: Int): Color = when (index.mod(COUNT)) {
        0 -> tokens.colorBackgroundChartStrong1
        1 -> tokens.colorBackgroundChartStrong2
        2 -> tokens.colorBackgroundChartStrong3
        3 -> tokens.colorBackgroundChartStrong4
        4 -> tokens.colorBackgroundChartStrong5
        5 -> tokens.colorBackgroundChartStrong6
        6 -> tokens.colorBackgroundChartStrong7
        else -> tokens.colorBackgroundChartStrong8
    }

    fun marker(tokens: WerewolfTokens): Color = tokens.colorBorderChartMarker
}
