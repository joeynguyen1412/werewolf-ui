// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit

enum class WerewolfFontRole {
    Sans,
    Mono,
}

@Immutable
data class WerewolfFonts(
    val sans: FontFamily? = null,
    val mono: FontFamily? = null,
    private val registeredSans: FontFamily? = null,
    private val registeredMono: FontFamily? = null,
) {
    fun resolve(role: WerewolfFontRole): FontFamily = when (role) {
        WerewolfFontRole.Sans -> sans ?: registeredSans ?: FontFamily.Default
        WerewolfFontRole.Mono -> mono ?: registeredMono ?: FontFamily.Monospace
    }

    fun textStyle(role: WerewolfFontRole, size: TextUnit, weight: Float, lineHeight: TextUnit): TextStyle = TextStyle(
        fontFamily = resolve(role),
        fontSize = size,
        fontWeight = werewolfFontWeight(weight),
        lineHeight = lineHeight,
    )

    companion object {
        val Default = WerewolfFonts()

        fun fromResources(
            geist: Int? = null,
            jetBrainsMono: Int? = null,
            sans: FontFamily? = null,
            mono: FontFamily? = null,
        ): WerewolfFonts = WerewolfFonts(
            sans = sans,
            mono = mono,
            registeredSans = geist?.let { FontFamily(Font(resId = it)) },
            registeredMono = jetBrainsMono?.let { FontFamily(Font(resId = it)) },
        )
    }
}

fun werewolfFontWeight(value: Float): FontWeight = FontWeight(value.toInt().coerceIn(1, 1000))

val LocalWerewolfFonts = staticCompositionLocalOf { WerewolfFonts.Default }

val LocalWerewolfTextStyle = compositionLocalOf { TextStyle.Default }

@Composable
fun WerewolfText(text: String, modifier: Modifier = Modifier) {
    val color = LocalWerewolfContentColor.current
    val style = LocalWerewolfTextStyle.current
    BasicText(
        text = text,
        modifier = modifier,
        style = if (color == Color.Unspecified) style else style.copy(color = color),
    )
}
