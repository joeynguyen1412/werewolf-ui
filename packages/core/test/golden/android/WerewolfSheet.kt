// Generated file, must not be edited by hand. Source: components/sheet.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfDetent
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfLayer
import dev.werewolfui.runtime.WerewolfPresent
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfTopBorder
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfSheetSize {
    Sm,
    Md,
    Lg,
    Full,
}

@Composable
fun WerewolfSheet(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    handleLabel: String = LocalWerewolfStrings.current.close,
    size: WerewolfSheetSize = WerewolfSheetSize.Md,
    swipeToDismiss: Boolean = true,
    description: (@Composable () -> Unit)? = null,
    footer: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    val detent = when (size) {
        WerewolfSheetSize.Sm -> WerewolfDetent.Sm
        WerewolfSheetSize.Md -> WerewolfDetent.Md
        WerewolfSheetSize.Lg -> WerewolfDetent.Lg
        WerewolfSheetSize.Full -> WerewolfDetent.Full
    }
    WerewolfPresent(
        open = open,
        layer = WerewolfLayer.Sheet,
        title = title,
        onDismissRequest = { onOpenChange(false) },
        detent = detent,
        dismissOnScrim = true,
        swipeToDismiss = swipeToDismiss,
        dismissLabel = handleLabel,
    ) {
        val t = LocalWerewolf.current
        // werewolf:property=content.background-color
        val contentBackgroundColor = t.colorBackgroundRaised
        // werewolf:property=content.border-color
        val contentBorderColor = t.colorBorder
        // werewolf:property=content.border-top-radius
        val contentBorderTopRadius: Dp? = when (size) {
            // werewolf:size=sm
            WerewolfSheetSize.Sm -> t.radiusShell
            // werewolf:size=md
            WerewolfSheetSize.Md -> t.radiusShell
            // werewolf:size=lg
            WerewolfSheetSize.Lg -> t.radiusShell
            // werewolf:size=full
            WerewolfSheetSize.Full -> null
        }
        // werewolf:property=content.border-top-width
        val contentBorderTopWidth = t.borderWidth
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
        // werewolf:property=handle.background-color
        val handleBackgroundColor = t.colorBorderStrong
        // werewolf:property=handle.border-radius
        val handleBorderRadius = t.radiusFull
        // werewolf:property=handle.height
        val handleHeight = t.spacingXs
        // werewolf:property=handle.width
        val handleWidth = t.sizeElementXl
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
        val contentShape = werewolfCornerShape(topStart = (contentBorderTopRadius ?: 0.dp), topEnd = (contentBorderTopRadius ?: 0.dp), bottomEnd = 0.dp, bottomStart = 0.dp)
        val handleShape = CircleShape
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
                    .werewolfInsetShadow(contentBoxShadow, contentShape)
                    .werewolfTopBorder(contentBorderTopWidth, contentBorderColor, contentShape, (contentBorderTopRadius ?: 0.dp))
                    .padding(contentPadding),
                verticalArrangement = Arrangement.spacedBy(contentGap, Alignment.Top),
                horizontalAlignment = Alignment.Start,
            ) {
                if (swipeToDismiss) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth(),
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(
                            modifier = Modifier
                                .width(handleWidth)
                                .height(handleHeight)
                                .background(handleBackgroundColor, handleShape)
                                .semantics { contentDescription = handleLabel; role = Role.Button; onClick(label = handleLabel) { onOpenChange(false); true } },
                        )
                    }
                }
                Column(
                    verticalArrangement = Arrangement.spacedBy(headerGap, Alignment.Top),
                    horizontalAlignment = Alignment.Start,
                ) {
                    BasicText(
                        text = title,
                        style = TextStyle(
                            color = titleColor,
                            fontSize = titleFontSize,
                            fontWeight = werewolfFontWeight(titleFontWeight),
                            lineHeight = titleLineHeight,
                        ),
                    )
                    if (description != null) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontSize = descriptionFontSize),
                            LocalWerewolfContentColor provides descriptionColor,
                        ) {
                            description?.invoke()
                        }
                    }
                }
                Box(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState()),
                ) {
                    content()
                }
                if (footer != null) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(footerGap, Alignment.End),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        if (footer != null) {
                            footer?.invoke()
                        }
                    }
                }
            }
        }
    }
}
