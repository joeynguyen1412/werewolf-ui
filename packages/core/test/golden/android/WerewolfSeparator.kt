// Generated file, must not be edited by hand. Source: components/separator.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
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

enum class WerewolfSeparatorOrientation {
    Horizontal,
    Vertical,
}

@Composable
fun WerewolfSeparator(
    modifier: Modifier = Modifier,
    orientation: WerewolfSeparatorOrientation = WerewolfSeparatorOrientation.Horizontal,
    label: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    // werewolf:property=wrapper.gap
    val wrapperGap = t.spacingMd
    // werewolf:property=root.border-color
    val rootBorderColor = t.colorBorder
    // werewolf:property=root.border-inline-start-width
    val rootBorderInlineStartWidth: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfSeparatorOrientation.Horizontal -> null
        // werewolf:orientation=vertical
        WerewolfSeparatorOrientation.Vertical -> t.borderWidth
    }
    // werewolf:property=root.border-top-width
    val rootBorderTopWidth: Dp? = when (orientation) {
        // werewolf:orientation=horizontal
        WerewolfSeparatorOrientation.Horizontal -> t.borderWidth
        // werewolf:orientation=vertical
        WerewolfSeparatorOrientation.Vertical -> null
    }
    // werewolf:property=label.color
    val labelColor = t.colorTextSecondary
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=line.border-color
    val lineBorderColor = t.colorBorder
    // werewolf:property=line.border-top-width
    val lineBorderTopWidth = t.borderWidth
    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(wrapperGap, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            modifier = Modifier
                .then(if (rootBorderTopWidth != null) Modifier.weight(1f).height(rootBorderTopWidth) else Modifier)
                .then(if (rootBorderInlineStartWidth != null) Modifier.fillMaxHeight().width(rootBorderInlineStartWidth) else Modifier)
                .background(rootBorderColor),
        )
        if (orientation == WerewolfSeparatorOrientation.Horizontal && label != null) {
            CompositionLocalProvider(
                LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize),
                LocalWerewolfContentColor provides labelColor,
            ) {
                label?.invoke()
            }
        }
        if (orientation == WerewolfSeparatorOrientation.Horizontal && label != null) {
            Box(
                modifier = Modifier
                    .weight(1f).height(lineBorderTopWidth)
                    .background(lineBorderColor),
            )
        }
    }
}
