// Generated file, must not be edited by hand. Source: components/field.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole


@Composable
fun WerewolfField(
    modifier: Modifier = Modifier,
    description: (@Composable () -> Unit)? = null,
    error: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
    control: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.gap
    val rootGap = t.spacingXs
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-family
    val descriptionFontFamily = t.fontFamilySans
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeXs
    // werewolf:property=error.color
    val errorColor = t.colorTextDanger
    // werewolf:property=error.font-family
    val errorFontFamily = t.fontFamilySans
    // werewolf:property=error.font-size
    val errorFontSize = t.fontSizeXs
    // werewolf:property=error.gap
    val errorGap = t.spacingXs
    CompositionLocalProvider(LocalWerewolfContentColor provides descriptionColor) {
        Column(
            modifier = modifier,
            verticalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterVertically),
            horizontalAlignment = Alignment.Start,
        ) {
            label()
            control()
            CompositionLocalProvider(
                LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontFamily = LocalWerewolfFonts.current.resolve(when (descriptionFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = descriptionFontSize),
                LocalWerewolfContentColor provides descriptionColor,
            ) {
                description?.invoke()
            }
            CompositionLocalProvider(
                LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = errorColor, fontFamily = LocalWerewolfFonts.current.resolve(when (errorFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = errorFontSize),
                LocalWerewolfContentColor provides errorColor,
            ) {
                error?.invoke()
            }
        }
    }
}
