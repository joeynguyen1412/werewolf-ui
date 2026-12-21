// Generated file, must not be edited by hand. Source: components/kbd.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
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
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfKbdSize {
    Sm,
    Md,
}

@Composable
fun WerewolfKbd(
    modifier: Modifier = Modifier,
    size: WerewolfKbdSize = WerewolfKbdSize.Md,
    children: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=group.gap
    val groupGap = t.spacingXs
    // werewolf:property=root.background-color
    val rootBackgroundColor = t.colorBackgroundRaised
    // werewolf:property=root.border-color
    val rootBorderColor = t.colorBorder
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusInner
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow = t.shadowLow
    // werewolf:property=root.color
    val rootColor = t.colorTextSecondary
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeXs
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfKbdSize.Sm -> t.sizeInlineXs
        // werewolf:size=md
        WerewolfKbdSize.Md -> t.sizeInlineSm
    }
    // werewolf:property=root.min-width
    val rootMinWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfKbdSize.Sm -> t.sizeInlineXs
        // werewolf:size=md
        WerewolfKbdSize.Md -> t.sizeInlineSm
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline = t.spacingXs
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val rootTextStyle = LocalWerewolfFonts.current.textStyle(
        when (rootFontFamily) {
            t.fontFamilySans -> WerewolfFontRole.Sans
            else -> WerewolfFontRole.Mono
        },
        rootFontSize,
        rootFontWeight,
        TextUnit.Unspecified,
    )
    CompositionLocalProvider(LocalWerewolfTextStyle provides rootTextStyle) {
        Row(
            modifier = modifier,
            horizontalArrangement = Arrangement.spacedBy(groupGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier
                    .heightIn(min = rootHeight)
                    .widthIn(min = rootMinWidth)
                    .werewolfShadow(rootBoxShadow, rootShape)
                    .background(rootBackgroundColor, rootShape)
                    .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                    .border(rootBorderWidth, rootBorderColor, rootShape)
                    .padding(start = rootPaddingInline, end = rootPaddingInline)
                    .werewolfVerticalControlPadding(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides rootColor,
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = rootFontSize, fontWeight = werewolfFontWeight(rootFontWeight)),
                ) {
                    children()
                }
            }
        }
    }
}
