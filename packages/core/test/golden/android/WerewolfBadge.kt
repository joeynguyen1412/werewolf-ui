// Generated file, must not be edited by hand. Source: components/badge.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfBadgeSize {
    Sm,
    Md,
}

enum class WerewolfBadgeVariant {
    Default,
    Accent,
    Outline,
    Destructive,
    Success,
    Warning,
    Info,
    Red,
    Orange,
    Yellow,
    Green,
    Teal,
    Blue,
    Purple,
    Pink,
}

@Composable
fun WerewolfBadge(
    modifier: Modifier = Modifier,
    dot: Boolean = false,
    size: WerewolfBadgeSize = WerewolfBadgeSize.Md,
    variant: WerewolfBadgeVariant = WerewolfBadgeVariant.Default,
    icon: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> t.colorBackgroundGray
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.colorAccentMuted
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> null
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> t.colorBackgroundDanger
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> t.colorBackgroundSuccess
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> t.colorBackgroundWarning
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> t.colorBackgroundInfo
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> t.colorBackgroundRed
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> t.colorBackgroundOrange
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> t.colorBackgroundYellow
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> t.colorBackgroundGreen
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> t.colorBackgroundTeal
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> t.colorBackgroundBlue
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> t.colorBackgroundPurple
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> t.colorBackgroundPink
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> null
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> null
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> t.colorBorder
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> null
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> null
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> null
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> null
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> null
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> null
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> null
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> null
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> null
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> null
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> null
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.color
    val rootColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> t.colorTextGray
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.colorTextOnMuted
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> t.colorTextPrimary
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> t.colorTextDanger
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> t.colorTextSuccess
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> t.colorTextWarning
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> t.colorTextInfo
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> t.colorTextRed
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> t.colorTextOrange
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> t.colorTextYellow
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> t.colorTextGreen
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> t.colorTextTeal
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> t.colorTextBlue
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> t.colorTextPurple
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> t.colorTextPink
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeXs
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.gap
    val rootGap = t.spacingXs
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfBadgeSize.Sm -> t.sizeInlineSm
        // werewolf:size=md
        WerewolfBadgeSize.Md -> t.sizeInlineMd
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfBadgeSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfBadgeSize.Md -> t.spacingSm
    }
    // werewolf:property=dot.background-color
    val dotBackgroundColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> t.colorGray
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.colorAccentHot
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> t.colorGray
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> t.colorDanger
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> t.colorSuccess
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> t.colorWarning
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> t.colorInfo
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> t.colorRed
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> t.colorOrange
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> t.colorYellow
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> t.colorGreen
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> t.colorTeal
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> t.colorBlue
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> t.colorPurple
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> t.colorPink
    }
    // werewolf:property=dot.border-radius
    val dotBorderRadius = t.radiusFull
    // werewolf:property=dot.box-shadow
    val dotBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> null
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.shadowGlowAccent
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> null
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> null
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> null
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> null
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> null
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> null
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> null
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> null
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> null
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> null
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> null
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> null
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> null
    }
    // werewolf:property=dot.height
    val dotHeight = t.spacing2xs * 3
    // werewolf:property=dot.width
    val dotWidth = t.spacing2xs * 3
    // werewolf:property=icon.color
    val iconColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> t.colorTextGray
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.colorIconAccent
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> t.colorIconPrimary
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> t.colorTextDanger
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> t.colorTextSuccess
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> t.colorTextWarning
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> t.colorTextInfo
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> t.colorTextRed
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> t.colorTextOrange
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> t.colorTextYellow
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> t.colorTextGreen
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> t.colorTextTeal
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> t.colorTextBlue
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> t.colorTextPurple
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> t.colorTextPink
    }
    // werewolf:property=icon.height
    val iconHeight = t.sizeIconSm
    // werewolf:property=icon.width
    val iconWidth = t.sizeIconSm
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val dotShape = CircleShape
    val rootTextStyle = LocalWerewolfFonts.current.textStyle(
        when (rootFontFamily) {
            t.fontFamilySans -> WerewolfFontRole.Sans
            else -> WerewolfFontRole.Mono
        },
        rootFontSize,
        rootFontWeight,
        TextUnit.Unspecified,
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides rootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Row(
            modifier = modifier
                .heightIn(min = rootHeight)
                .background(rootBackgroundColor ?: Color.Transparent, rootShape)
                .border(rootBorderWidth, rootBorderColor ?: Color.Transparent, rootShape)
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (dot) {
                Box(
                    modifier = Modifier
                        .width(dotWidth)
                        .height(dotHeight)
                        .werewolfShadow(dotBoxShadow, dotShape)
                        .background(dotBackgroundColor, dotShape),
                )
            }
            if (icon != null) {
                Box(
                    modifier = Modifier
                        .width(iconWidth)
                        .height(iconHeight)
                        .clearAndSetSemantics {},
                    contentAlignment = Alignment.Center,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                        icon()
                    }
                }
            }
            label()
        }
    }
}

@Composable
fun WerewolfBadge(
    accessibilityLabel: String,
    modifier: Modifier = Modifier,
    ring: Boolean = false,
    variant: WerewolfBadgeVariant = WerewolfBadgeVariant.Default,
) {
    val t = LocalWerewolf.current
    // werewolf:property=dot.background-color
    val dotBackgroundColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> t.colorGray
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.colorAccentHot
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> t.colorGray
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> t.colorDanger
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> t.colorSuccess
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> t.colorWarning
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> t.colorInfo
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> t.colorRed
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> t.colorOrange
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> t.colorYellow
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> t.colorGreen
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> t.colorTeal
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> t.colorBlue
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> t.colorPurple
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> t.colorPink
    }
    // werewolf:property=dot.border-radius
    val dotBorderRadius = t.radiusFull
    // werewolf:property=dot.box-shadow
    val dotBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=default
        WerewolfBadgeVariant.Default -> null
        // werewolf:variant=accent
        WerewolfBadgeVariant.Accent -> t.shadowGlowAccent
        // werewolf:variant=outline
        WerewolfBadgeVariant.Outline -> null
        // werewolf:variant=destructive
        WerewolfBadgeVariant.Destructive -> null
        // werewolf:variant=success
        WerewolfBadgeVariant.Success -> null
        // werewolf:variant=warning
        WerewolfBadgeVariant.Warning -> null
        // werewolf:variant=info
        WerewolfBadgeVariant.Info -> null
        // werewolf:variant=red
        WerewolfBadgeVariant.Red -> null
        // werewolf:variant=orange
        WerewolfBadgeVariant.Orange -> null
        // werewolf:variant=yellow
        WerewolfBadgeVariant.Yellow -> null
        // werewolf:variant=green
        WerewolfBadgeVariant.Green -> null
        // werewolf:variant=teal
        WerewolfBadgeVariant.Teal -> null
        // werewolf:variant=blue
        WerewolfBadgeVariant.Blue -> null
        // werewolf:variant=purple
        WerewolfBadgeVariant.Purple -> null
        // werewolf:variant=pink
        WerewolfBadgeVariant.Pink -> null
    }
    // werewolf:property=dot.height
    val dotHeight = t.spacing2xs * 3
    // werewolf:property=dot.width
    val dotWidth = t.spacing2xs * 3
    // werewolf:property=ring.background-color
    val ringBackgroundColor = t.colorBackgroundPage
    // werewolf:property=ring.border-radius
    val ringBorderRadius = t.radiusFull
    // werewolf:property=ring.padding
    val ringPadding = t.spacing2xs
    val dotShape = CircleShape
    val ringShape = CircleShape
    Box(
        modifier = modifier
            .clearAndSetSemantics {
                if (accessibilityLabel.isEmpty()) hideFromAccessibility() else {
                    role = Role.Image
                    contentDescription = accessibilityLabel
                }
            }
            .background(if (ring) ringBackgroundColor else Color.Transparent, ringShape)
            .padding(if (ring) ringPadding else 0.dp),
    ) {
        Box(modifier = Modifier.width(dotWidth).height(dotHeight).werewolfShadow(dotBoxShadow, dotShape).background(dotBackgroundColor, dotShape))
    }
}
