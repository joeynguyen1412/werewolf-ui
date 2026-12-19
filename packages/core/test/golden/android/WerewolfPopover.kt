// Generated file, must not be edited by hand. Source: components/popover.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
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
import dev.werewolfui.runtime.WerewolfOverlayAlign
import dev.werewolfui.runtime.WerewolfOverlaySide
import dev.werewolfui.runtime.WerewolfPopoverAnchor
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfShadowLayer


@Composable
fun WerewolfPopover(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center,
    modal: Boolean = false,
    side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom,
    trigger: @Composable () -> Unit,
    content: @Composable () -> Unit,
) {
    WerewolfPopoverAnchor(
        open = open,
        onOpenChange = onOpenChange,
        modifier = modifier,
        modal = modal,
        side = side,
        align = align,
        trigger = trigger,
    ) {
        val t = LocalWerewolf.current
        // werewolf:property=content.background-color
        val contentBackgroundColor = t.colorBackgroundRaised
        // werewolf:property=content.border-color
        val contentBorderColor = t.colorBorder
        // werewolf:property=content.border-radius
        val contentBorderRadius = t.radiusContainer
        // werewolf:property=content.border-width
        val contentBorderWidth = t.borderWidth
        // werewolf:property=content.box-shadow
        val contentBoxShadow = t.shadowMed
        // werewolf:property=content.color
        val contentColor = t.colorTextPrimary
        // werewolf:property=content.font-family
        val contentFontFamily = t.fontFamilySans
        // werewolf:property=content.font-size
        val contentFontSize = t.fontSizeSm
        // werewolf:property=content.padding-block
        val contentPaddingBlock = t.spacingMd
        // werewolf:property=content.padding-inline
        val contentPaddingInline = t.spacingLg
        val contentShape = werewolfCornerShape(contentBorderRadius)
        val rootTextStyle = LocalWerewolfTextStyle.current.copy(
            fontFamily = LocalWerewolfFonts.current.resolve(when (contentFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
            fontSize = contentFontSize,
        )
        CompositionLocalProvider(
            LocalWerewolfContentColor provides contentColor,
            LocalWerewolfTextStyle provides rootTextStyle,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .werewolfShadow(contentBoxShadow, contentShape)
                    .background(contentBackgroundColor, contentShape)
                    .werewolfInsetShadow(contentBoxShadow, contentShape, contentBorderWidth)
                    .border(contentBorderWidth, contentBorderColor, contentShape)
                    .padding(start = contentPaddingInline, end = contentPaddingInline)
                    .padding(top = contentPaddingBlock, bottom = contentPaddingBlock)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.Top,
                horizontalAlignment = Alignment.Start,
            ) {
                Box(
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides contentColor) {
                        content()
                    }
                }
            }
        }
    }
}
