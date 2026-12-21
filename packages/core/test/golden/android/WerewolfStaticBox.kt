// Generated file, must not be edited by hand. Source: components/static-box.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfVerticalControlPadding

enum class WerewolfStaticBoxVariant {
    Neutral,
    Accent,
}

@Composable
fun WerewolfStaticBox(
    label: String,
    modifier: Modifier = Modifier,
    variant: WerewolfStaticBoxVariant = WerewolfStaticBoxVariant.Neutral,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = when (variant) {
        // werewolf:variant=neutral
        WerewolfStaticBoxVariant.Neutral -> t.colorBackgroundSurface
        // werewolf:variant=accent
        WerewolfStaticBoxVariant.Accent -> t.colorAccent
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.height
    val rootHeight = t.sizeInlineMd
    // werewolf:property=root.min-width
    val rootMinWidth = t.sizeInlineMd / 2
    // werewolf:property=root.padding-inline
    val rootPaddingInline = t.spacingMd
    // werewolf:property=label.color
    val labelColor: Color = when (variant) {
        // werewolf:variant=neutral
        WerewolfStaticBoxVariant.Neutral -> t.colorTextPrimary
        // werewolf:variant=accent
        WerewolfStaticBoxVariant.Accent -> t.colorTextOnAccent
    }
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.font-weight
    val labelFontWeight = t.fontWeightMedium
    val rootShape = werewolfCornerShape(rootBorderRadius)
    CompositionLocalProvider(LocalWerewolfContentColor provides labelColor) {
        Row(
            modifier = modifier
                .heightIn(min = rootHeight)
                .widthIn(min = rootMinWidth)
                .background(rootBackgroundColor, rootShape)
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            BasicText(
                text = label,
                style = LocalWerewolfTextStyle.current.copy(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (labelFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = labelFontSize,
                    fontWeight = werewolfFontWeight(labelFontWeight),
                ),
            )
        }
    }
}
