// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import dev.werewolfui.tokens.WerewolfRadius
import dev.werewolfui.tokens.WerewolfTokens

val LocalWerewolf = staticCompositionLocalOf { WerewolfTokens.light }

val LocalWerewolfContentColor = compositionLocalOf { Color.Unspecified }

object Werewolf {
    val tokens: WerewolfTokens
        @Composable get() = LocalWerewolf.current
}

/**
 * [radius] picks one of the web radius presets at run time, over the seed's `radius-base`: the five radius steps and the
 * corner smoothing. null keeps the generated tokens.
 */
@Composable
fun WerewolfTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    radius: WerewolfRadius? = null,
    fonts: WerewolfFonts = WerewolfFonts.Default,
    icons: WerewolfIcons = WerewolfIcons.Default,
    strings: WerewolfStrings = LocalWerewolfStrings.current,
    content: @Composable () -> Unit,
) {
    val theme = remember(darkTheme, radius) {
        if (radius == null) {
            if (darkTheme) WerewolfTokens.dark else WerewolfTokens.light
        } else {
            WerewolfTokens(darkTheme, radius)
        }
    }
    CompositionLocalProvider(
        LocalWerewolf provides theme,
        LocalWerewolfFonts provides fonts,
        LocalWerewolfIcons provides icons,
        LocalWerewolfStrings provides strings,
        LocalWerewolfContentColor provides theme.colorTextPrimary,
    ) {
        WerewolfLayerHost(content)
    }
}
