// Generated file, must not be edited by hand. Source: components/dialog.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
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
import dev.werewolfui.runtime.LocalWerewolfFooter
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfLayer
import dev.werewolfui.runtime.WerewolfPresent
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfShadowLayer


@Composable
fun WerewolfDialog(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String = "",
    content: (@Composable () -> Unit)? = null,
    footer: (@Composable () -> Unit)? = null,
) {
    WerewolfPresent(
        open = open,
        layer = WerewolfLayer.Dialog,
        title = title,
        onDismissRequest = { onOpenChange(false) },
        dismissOnScrim = true,
    ) {
        val t = LocalWerewolf.current
        // werewolf:property=content.background-color
        val contentBackgroundColor = t.colorBackgroundRaised
        // werewolf:property=content.border-color
        val contentBorderColor = t.colorBorder
        // werewolf:property=content.border-radius
        val contentBorderRadius = t.radiusShell
        // werewolf:property=content.border-width
        val contentBorderWidth = t.borderWidth
        // werewolf:property=content.box-shadow
        val contentBoxShadow = t.shadowHigh
        // werewolf:property=content.color
        val contentColor = t.colorTextPrimary
        // werewolf:property=content.font-family
        val contentFontFamily = t.fontFamilySans
        // werewolf:property=content.gap
        val contentGap = t.spacingLg
        // werewolf:property=content.padding
        val contentPadding = t.spacingXl
        // werewolf:property=header.gap
        val headerGap = t.spacingSm
        // werewolf:property=title.color
        val titleColor = t.colorTextPrimary
        // werewolf:property=title.font-size
        val titleFontSize = t.heading3Size
        // werewolf:property=title.font-weight
        val titleFontWeight = t.heading3Weight
        // werewolf:property=title.line-height
        val titleLineHeight = t.heading3Leading
        // werewolf:property=description.color
        val descriptionColor = t.colorTextSecondary
        // werewolf:property=description.font-size
        val descriptionFontSize = t.fontSizeSm
        // werewolf:property=footer.gap
        val footerGap = t.spacingSm
        val contentShape = werewolfCornerShape(contentBorderRadius)
        val rootTextStyle = LocalWerewolfTextStyle.current.copy(
            fontFamily = LocalWerewolfFonts.current.resolve(when (contentFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
        )
        CompositionLocalProvider(
            LocalWerewolfContentColor provides contentColor,
            LocalWerewolfTextStyle provides rootTextStyle,
        ) {
            Column(
                modifier = modifier
                    .fillMaxWidth()
                    .werewolfShadow(contentBoxShadow, contentShape)
                    .background(contentBackgroundColor, contentShape)
                    .werewolfInsetShadow(contentBoxShadow, contentShape, contentBorderWidth)
                    .border(contentBorderWidth, contentBorderColor, contentShape)
                    .padding(contentPadding),
                verticalArrangement = Arrangement.spacedBy(contentGap, Alignment.CenterVertically),
                horizontalAlignment = Alignment.Start,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(headerGap, Alignment.CenterVertically),
                    horizontalAlignment = Alignment.Start,
                ) {
                    BasicText(
                        text = title,
                        style = LocalWerewolfTextStyle.current.copy(
                            color = titleColor,
                            fontSize = titleFontSize,
                            fontWeight = werewolfFontWeight(titleFontWeight),
                            lineHeight = titleLineHeight,
                        ),
                    )
                    if (description.isNotEmpty()) {
                        BasicText(
                            text = description,
                            style = LocalWerewolfTextStyle.current.copy(
                                color = descriptionColor,
                                fontSize = descriptionFontSize,
                            ),
                        )
                    }
                }
                if (content != null) {
                    Box(modifier = Modifier.fillMaxWidth().weight(1f, fill = false)) {
                        content?.invoke()
                    }
                }
                if (footer != null) {
                    Box(modifier = Modifier.fillMaxWidth()) {
                        CompositionLocalProvider(LocalWerewolfFooter provides true) {
                            footer?.invoke()
                        }
                    }
                }
            }
        }
    }
}
