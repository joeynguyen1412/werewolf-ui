// Generated file, must not be edited by hand. Source: components/avatar.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfAvatarOverride
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfAvatarColor {
    Gray,
    Red,
    Orange,
    Yellow,
    Green,
    Teal,
    Blue,
    Purple,
    Pink,
}

enum class WerewolfAvatarShape {
    Circle,
    Square,
}

enum class WerewolfAvatarSize {
    Xs,
    Sm,
    Md,
    Lg,
    Xl,
}

enum class WerewolfAvatarVariant {
    Soft,
    Solid,
}

@Composable
fun WerewolfAvatar(
    alt: String,
    modifier: Modifier = Modifier,
    color: WerewolfAvatarColor = WerewolfAvatarColor.Gray,
    shape: WerewolfAvatarShape = WerewolfAvatarShape.Circle,
    size: WerewolfAvatarSize = WerewolfAvatarSize.Md,
    variant: WerewolfAvatarVariant = WerewolfAvatarVariant.Soft,
    icon: (@Composable () -> Unit)? = null,
    image: (@Composable () -> Unit)? = null,
    fallback: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val avatarOverride = LocalWerewolfAvatarOverride.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = when (color) {
        // werewolf:color=gray
        WerewolfAvatarColor.Gray -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundGray
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorGray
        }
        // werewolf:color=red
        WerewolfAvatarColor.Red -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundRed
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorRed
        }
        // werewolf:color=orange
        WerewolfAvatarColor.Orange -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundOrange
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorOrange
        }
        // werewolf:color=yellow
        WerewolfAvatarColor.Yellow -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundYellow
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorYellow
        }
        // werewolf:color=green
        WerewolfAvatarColor.Green -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundGreen
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorGreen
        }
        // werewolf:color=teal
        WerewolfAvatarColor.Teal -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundTeal
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTeal
        }
        // werewolf:color=blue
        WerewolfAvatarColor.Blue -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundBlue
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorBlue
        }
        // werewolf:color=purple
        WerewolfAvatarColor.Purple -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundPurple
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorPurple
        }
        // werewolf:color=pink
        WerewolfAvatarColor.Pink -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorBackgroundPink
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorPink
        }
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius: Dp = when (shape) {
        // werewolf:shape=circle
        WerewolfAvatarShape.Circle -> t.radiusFull
        // werewolf:shape=square
        WerewolfAvatarShape.Square -> t.radiusElement
    }
    // werewolf:property=root.color
    val rootColor: Color = when (color) {
        // werewolf:color=gray
        WerewolfAvatarColor.Gray -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextGray
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnGray
        }
        // werewolf:color=red
        WerewolfAvatarColor.Red -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextRed
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnRed
        }
        // werewolf:color=orange
        WerewolfAvatarColor.Orange -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextOrange
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnOrange
        }
        // werewolf:color=yellow
        WerewolfAvatarColor.Yellow -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextYellow
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnYellow
        }
        // werewolf:color=green
        WerewolfAvatarColor.Green -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextGreen
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnGreen
        }
        // werewolf:color=teal
        WerewolfAvatarColor.Teal -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextTeal
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnTeal
        }
        // werewolf:color=blue
        WerewolfAvatarColor.Blue -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextBlue
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnBlue
        }
        // werewolf:color=purple
        WerewolfAvatarColor.Purple -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextPurple
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnPurple
        }
        // werewolf:color=pink
        WerewolfAvatarColor.Pink -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextPink
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> t.colorTextOnPink
        }
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize: TextUnit = when (size) {
        // werewolf:size=xs
        WerewolfAvatarSize.Xs -> t.fontSizeXs
        // werewolf:size=sm
        WerewolfAvatarSize.Sm -> t.fontSizeXs
        // werewolf:size=md
        WerewolfAvatarSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfAvatarSize.Lg -> t.fontSizeMd
        // werewolf:size=xl
        WerewolfAvatarSize.Xl -> t.fontSizeLg
    }
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=xs
        WerewolfAvatarSize.Xs -> t.spacingLg + t.spacingXs
        // werewolf:size=sm
        WerewolfAvatarSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfAvatarSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfAvatarSize.Lg -> t.spacing2xl + t.spacingSm
        // werewolf:size=xl
        WerewolfAvatarSize.Xl -> t.spacing3xl
    }
    // werewolf:property=root.width
    val rootWidth: Dp = when (size) {
        // werewolf:size=xs
        WerewolfAvatarSize.Xs -> t.spacingLg + t.spacingXs
        // werewolf:size=sm
        WerewolfAvatarSize.Sm -> t.spacingXl
        // werewolf:size=md
        WerewolfAvatarSize.Md -> t.spacing2xl
        // werewolf:size=lg
        WerewolfAvatarSize.Lg -> t.spacing2xl + t.spacingSm
        // werewolf:size=xl
        WerewolfAvatarSize.Xl -> t.spacing3xl
    }
    // werewolf:property=icon.color
    val iconColor: Color? = when (color) {
        // werewolf:color=gray
        WerewolfAvatarColor.Gray -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextGray
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=red
        WerewolfAvatarColor.Red -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextRed
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=orange
        WerewolfAvatarColor.Orange -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextOrange
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=yellow
        WerewolfAvatarColor.Yellow -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextYellow
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=green
        WerewolfAvatarColor.Green -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextGreen
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=teal
        WerewolfAvatarColor.Teal -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextTeal
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=blue
        WerewolfAvatarColor.Blue -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextBlue
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=purple
        WerewolfAvatarColor.Purple -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextPurple
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
        // werewolf:color=pink
        WerewolfAvatarColor.Pink -> when (variant) {
            // werewolf:variant=soft
            WerewolfAvatarVariant.Soft -> t.colorTextPink
            // werewolf:variant=solid
            WerewolfAvatarVariant.Solid -> null
        }
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=xs
        WerewolfAvatarSize.Xs -> t.sizeIconSm
        // werewolf:size=sm
        WerewolfAvatarSize.Sm -> t.sizeIconSm
        // werewolf:size=md
        WerewolfAvatarSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfAvatarSize.Lg -> t.sizeIconLg
        // werewolf:size=xl
        WerewolfAvatarSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=xs
        WerewolfAvatarSize.Xs -> t.sizeIconSm
        // werewolf:size=sm
        WerewolfAvatarSize.Sm -> t.sizeIconSm
        // werewolf:size=md
        WerewolfAvatarSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfAvatarSize.Lg -> t.sizeIconLg
        // werewolf:size=xl
        WerewolfAvatarSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=image.transition-duration
    val imageTransitionDuration = t.durationMediumMs
    // werewolf:property=image.transition-timing-function
    val imageTransitionTimingFunction = t.easeStandard
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val rootTextStyle = LocalWerewolfFonts.current.textStyle(
        when (rootFontFamily) {
            t.fontFamilySans -> WerewolfFontRole.Sans
            else -> WerewolfFontRole.Mono
        },
        avatarOverride?.fontSize ?: rootFontSize,
        rootFontWeight,
        (avatarOverride?.fontSize ?: rootFontSize),
    ).copy(lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.Both))
    CompositionLocalProvider(
        LocalWerewolfContentColor provides rootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Box(
            modifier = modifier
                .clearAndSetSemantics {
                    if (alt.isEmpty()) hideFromAccessibility() else {
                        role = Role.Image
                        contentDescription = alt
                    }
                }
                .then(if (avatarOverride != null) Modifier.size(avatarOverride.size) else Modifier)
                .width(rootWidth)
                .height(rootHeight)
                .background(rootBackgroundColor, rootShape)
                .clip(rootShape),
            contentAlignment = Alignment.Center,
        ) {
            if (avatarOverride?.hideText != true) {
                fallback()
            }
            if (icon != null) {
                Box(
                    modifier = Modifier
                        .width(iconWidth)
                        .height(iconHeight),
                    contentAlignment = Alignment.Center,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides (iconColor ?: LocalWerewolfContentColor.current)) {
                        icon()
                    }
                }
            }
            if (image != null) {
                image?.invoke()
            }
        }
    }
}
