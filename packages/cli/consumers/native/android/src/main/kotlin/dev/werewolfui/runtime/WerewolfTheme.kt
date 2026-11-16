// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import dev.werewolfui.tokens.WerewolfTokens

val LocalWerewolf = staticCompositionLocalOf { WerewolfTokens.light }

val LocalWerewolfContentColor = compositionLocalOf { Color.Unspecified }

object Werewolf {
    val tokens: WerewolfTokens
        @Composable get() = LocalWerewolf.current
}

@Composable
fun WerewolfTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    fonts: WerewolfFonts = WerewolfFonts(),
    icons: WerewolfIcons = WerewolfIcons(),
    content: @Composable () -> Unit,
) {
    val theme = if (darkTheme) WerewolfTokens.dark else WerewolfTokens.light
    CompositionLocalProvider(
        LocalWerewolf provides theme,
        LocalWerewolfFonts provides fonts,
        LocalWerewolfIcons provides icons,
        LocalWerewolfContentColor provides theme.colorTextPrimary,
    ) {
        WerewolfLayerHost(content)
    }
}
