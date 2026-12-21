// Generated file, must not be edited by hand. Source: components/token.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfTokenAvatarSlot
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfTokenColor {
    Pink,
    Red,
    Orange,
    Yellow,
    Green,
    Teal,
    Blue,
    Purple,
    Gray,
}

@Composable
fun WerewolfToken(
    modifier: Modifier = Modifier,
    color: WerewolfTokenColor = WerewolfTokenColor.Pink,
    avatar: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = when (color) {
        // werewolf:color=pink
        WerewolfTokenColor.Pink -> t.colorBackgroundPink
        // werewolf:color=red
        WerewolfTokenColor.Red -> t.colorBackgroundRed
        // werewolf:color=orange
        WerewolfTokenColor.Orange -> t.colorBackgroundOrange
        // werewolf:color=yellow
        WerewolfTokenColor.Yellow -> t.colorBackgroundYellow
        // werewolf:color=green
        WerewolfTokenColor.Green -> t.colorBackgroundGreen
        // werewolf:color=teal
        WerewolfTokenColor.Teal -> t.colorBackgroundTeal
        // werewolf:color=blue
        WerewolfTokenColor.Blue -> t.colorBackgroundBlue
        // werewolf:color=purple
        WerewolfTokenColor.Purple -> t.colorBackgroundPurple
        // werewolf:color=gray
        WerewolfTokenColor.Gray -> t.colorBackgroundGray
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusFull
    // werewolf:property=root.color
    val rootColor: Color = when (color) {
        // werewolf:color=pink
        WerewolfTokenColor.Pink -> t.colorTextPink
        // werewolf:color=red
        WerewolfTokenColor.Red -> t.colorTextRed
        // werewolf:color=orange
        WerewolfTokenColor.Orange -> t.colorTextOrange
        // werewolf:color=yellow
        WerewolfTokenColor.Yellow -> t.colorTextYellow
        // werewolf:color=green
        WerewolfTokenColor.Green -> t.colorTextGreen
        // werewolf:color=teal
        WerewolfTokenColor.Teal -> t.colorTextTeal
        // werewolf:color=blue
        WerewolfTokenColor.Blue -> t.colorTextBlue
        // werewolf:color=purple
        WerewolfTokenColor.Purple -> t.colorTextPurple
        // werewolf:color=gray
        WerewolfTokenColor.Gray -> t.colorTextGray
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
    val rootHeight = t.sizeInlineSm
    // werewolf:property=root.padding-inline
    val rootPaddingInline = t.spacingSm
    // werewolf:property=swatch.border-color
    val swatchBorderColor = t.colorBorderStrong
    // werewolf:property=swatch.border-radius
    val swatchBorderRadius = t.radiusFull
    // werewolf:property=swatch.border-width
    val swatchBorderWidth = t.borderWidth
    // werewolf:property=icon.color
    val iconColor: Color = when (color) {
        // werewolf:color=pink
        WerewolfTokenColor.Pink -> t.colorTextPink
        // werewolf:color=red
        WerewolfTokenColor.Red -> t.colorTextRed
        // werewolf:color=orange
        WerewolfTokenColor.Orange -> t.colorTextOrange
        // werewolf:color=yellow
        WerewolfTokenColor.Yellow -> t.colorTextYellow
        // werewolf:color=green
        WerewolfTokenColor.Green -> t.colorTextGreen
        // werewolf:color=teal
        WerewolfTokenColor.Teal -> t.colorTextTeal
        // werewolf:color=blue
        WerewolfTokenColor.Blue -> t.colorTextBlue
        // werewolf:color=purple
        WerewolfTokenColor.Purple -> t.colorTextPurple
        // werewolf:color=gray
        WerewolfTokenColor.Gray -> t.colorTextGray
    }
    // werewolf:property=icon.height
    val iconHeight = t.sizeIconSm
    // werewolf:property=icon.width
    val iconWidth = t.sizeIconSm
    // werewolf:property=remove.border-radius
    val removeBorderRadius = t.radiusFull
    // werewolf:property=remove.outline-color
    val removeOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=remove.outline-offset
    val removeOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=remove.outline-width
    val removeOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=remove.overlay
    val removeOverlay: Color? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.colorOverlayPressed
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorOverlayHover
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=remove.scale
    val removeScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=remove.transition-duration
    val removeTransitionDuration = t.durationFastMs
    // werewolf:property=remove.transition-timing-function
    val removeTransitionTimingFunction = t.easeStandard
    val rootShape = CircleShape
    val swatchShape = CircleShape
    val removeShape = CircleShape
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
                .background(rootBackgroundColor, rootShape)
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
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
            if (avatar != null) {
                WerewolfTokenAvatarSlot {
                    avatar()
                }
            }
            label()
        }
    }
}
