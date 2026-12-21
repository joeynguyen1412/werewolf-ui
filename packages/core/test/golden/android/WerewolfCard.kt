// Generated file, must not be edited by hand. Source: components/card.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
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
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfGlass
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfCardSize {
    Sm,
    Md,
}

enum class WerewolfCardVariant {
    Outline,
    Sunken,
    Glass,
}

@Composable
fun WerewolfCard(
    modifier: Modifier = Modifier,
    size: WerewolfCardSize = WerewolfCardSize.Md,
    variant: WerewolfCardVariant = WerewolfCardVariant.Outline,
    description: (@Composable () -> Unit)? = null,
    footer: (@Composable () -> Unit)? = null,
    title: (@Composable () -> Unit)? = null,
    content: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = when (variant) {
        // werewolf:variant=outline
        WerewolfCardVariant.Outline -> t.colorBackgroundSurface
        // werewolf:variant=sunken
        WerewolfCardVariant.Sunken -> t.colorBackgroundSunken
        // werewolf:variant=glass
        WerewolfCardVariant.Glass -> t.colorBackgroundMaterialChrome
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = when (variant) {
        // werewolf:variant=outline
        WerewolfCardVariant.Outline -> null
        // werewolf:variant=sunken
        WerewolfCardVariant.Sunken -> t.colorBorder
        // werewolf:variant=glass
        WerewolfCardVariant.Glass -> null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusContainer
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer> = when (variant) {
        // werewolf:variant=outline
        WerewolfCardVariant.Outline -> t.shadowPanel
        // werewolf:variant=sunken
        WerewolfCardVariant.Sunken -> t.shadowInset
        // werewolf:variant=glass
        WerewolfCardVariant.Glass -> t.shadowMed
    }
    // werewolf:property=root.color
    val rootColor = t.colorTextPrimary
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=header.gap
    val headerGap = t.spacingSm
    // werewolf:property=header.padding
    val headerPadding: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCardSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfCardSize.Md -> t.spacingXl
    }
    // werewolf:property=title.color
    val titleColor = t.colorTextPrimary
    // werewolf:property=title.font-size
    val titleFontSize = t.fontSizeMd
    // werewolf:property=title.font-weight
    val titleFontWeight = t.fontWeightMedium
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    // werewolf:property=contentFirst.padding-top
    val contentFirstPaddingTop: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCardSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfCardSize.Md -> t.spacingXl
    }
    // werewolf:property=content.padding-bottom
    val contentPaddingBottom: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCardSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfCardSize.Md -> t.spacingXl
    }
    // werewolf:property=content.padding-inline
    val contentPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCardSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfCardSize.Md -> t.spacingXl
    }
    // werewolf:property=footer.gap
    val footerGap = t.spacingSm
    // werewolf:property=footer.padding-bottom
    val footerPaddingBottom: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCardSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfCardSize.Md -> t.spacingXl
    }
    // werewolf:property=footer.padding-inline
    val footerPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCardSize.Sm -> t.spacingLg
        // werewolf:size=md
        WerewolfCardSize.Md -> t.spacingXl
    }
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides rootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Column(
            modifier = modifier
                .werewolfShadow(rootBoxShadow, rootShape)
                .then(if (rootBackgroundColor == t.colorBackgroundMaterialChrome) Modifier.werewolfGlass(rootShape, rootBackgroundColor) else Modifier.background(rootBackgroundColor, rootShape))
                .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                .border(rootBorderWidth, (if (rootBackgroundColor == t.colorBackgroundMaterialChrome) Color.Transparent else rootBorderColor ?: Color.Transparent), rootShape),
            verticalArrangement = Arrangement.Top,
            horizontalAlignment = Alignment.Start,
        ) {
            if (title != null) {
                Column(
                    modifier = Modifier
                        .padding(headerPadding),
                    verticalArrangement = Arrangement.spacedBy(headerGap, Alignment.Top),
                    horizontalAlignment = Alignment.Start,
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = titleColor, fontSize = titleFontSize, fontWeight = werewolfFontWeight(titleFontWeight)),
                        LocalWerewolfContentColor provides titleColor,
                    ) {
                        title?.invoke()
                    }
                    if (description != null) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontSize = descriptionFontSize),
                            LocalWerewolfContentColor provides descriptionColor,
                        ) {
                            description?.invoke()
                        }
                    }
                }
            }
            if (title == null) {
                Column(
                    modifier = Modifier
                        .padding(top = contentFirstPaddingTop),
                    verticalArrangement = Arrangement.Top,
                    horizontalAlignment = Alignment.Start,
                ) {
                }
            }
            Column(
                modifier = Modifier
                    .padding(start = contentPaddingInline, end = contentPaddingInline)
                    .padding(bottom = contentPaddingBottom),
                verticalArrangement = Arrangement.Top,
                horizontalAlignment = Alignment.Start,
            ) {
                content()
            }
            if (footer != null) {
                Row(
                    modifier = Modifier
                        .padding(start = footerPaddingInline, end = footerPaddingInline)
                        .padding(bottom = footerPaddingBottom),
                    horizontalArrangement = Arrangement.spacedBy(footerGap, Alignment.Start),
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
