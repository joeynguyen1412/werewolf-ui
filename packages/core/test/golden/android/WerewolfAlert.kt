// Generated file, must not be edited by hand. Source: components/alert.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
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
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfAlertVariant {
    Info,
    Success,
    Warning,
    Danger,
}

@Composable
fun WerewolfAlert(
    modifier: Modifier = Modifier,
    variant: WerewolfAlertVariant = WerewolfAlertVariant.Info,
    action: (@Composable () -> Unit)? = null,
    children: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    title: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = when (variant) {
        // werewolf:variant=info
        WerewolfAlertVariant.Info -> t.colorBackgroundInfo
        // werewolf:variant=success
        WerewolfAlertVariant.Success -> t.colorBackgroundSuccess
        // werewolf:variant=warning
        WerewolfAlertVariant.Warning -> t.colorBackgroundWarning
        // werewolf:variant=danger
        WerewolfAlertVariant.Danger -> t.colorBackgroundDanger
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color = when (variant) {
        // werewolf:variant=info
        WerewolfAlertVariant.Info -> t.colorBorderInfo
        // werewolf:variant=success
        WerewolfAlertVariant.Success -> t.colorBorderSuccess
        // werewolf:variant=warning
        WerewolfAlertVariant.Warning -> t.colorBorderWarning
        // werewolf:variant=danger
        WerewolfAlertVariant.Danger -> t.colorBorderDanger
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusContainer
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.color
    val rootColor = t.colorTextPrimary
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeSm
    // werewolf:property=root.gap
    val rootGap = t.spacingMd
    // werewolf:property=root.padding-block
    val rootPaddingBlock = t.spacingMd
    // werewolf:property=root.padding-inline
    val rootPaddingInline = t.spacingLg
    // werewolf:property=icon.color
    val iconColor: Color = when (variant) {
        // werewolf:variant=info
        WerewolfAlertVariant.Info -> t.colorTextInfo
        // werewolf:variant=success
        WerewolfAlertVariant.Success -> t.colorTextSuccess
        // werewolf:variant=warning
        WerewolfAlertVariant.Warning -> t.colorTextWarning
        // werewolf:variant=danger
        WerewolfAlertVariant.Danger -> t.colorTextDanger
    }
    // werewolf:property=content.gap
    val contentGap = t.spacingXs
    // werewolf:property=title.font-weight
    val titleFontWeight = t.fontWeightMedium
    // werewolf:property=body.font-size
    val bodyFontSize = t.fontSizeSm
    // werewolf:property=actions.padding-block
    val actionsPaddingBlock = t.spacingXs
    // werewolf:property=close.border-radius
    val closeBorderRadius = t.radiusInner
    // werewolf:property=close.color
    val closeColor = t.colorIconPrimary
    // werewolf:property=close.outline-color
    val closeOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=close.outline-offset
    val closeOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=close.outline-width
    val closeOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=close.overlay
    val closeOverlay: Color? = run {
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
    // werewolf:property=close.scale
    val closeScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=close.transition-duration
    val closeTransitionDuration = t.durationFastMs
    // werewolf:property=close.transition-timing-function
    val closeTransitionTimingFunction = t.easeStandard
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val closeShape = werewolfCornerShape(closeBorderRadius)
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides rootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Row(
            modifier = modifier
                .background(rootBackgroundColor, rootShape)
                .border(rootBorderWidth, rootBorderColor, rootShape)
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .padding(top = rootPaddingBlock, bottom = rootPaddingBlock),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.Top,
        ) {
            if (icon != null) {
                Box(
                    modifier = Modifier
                        .clearAndSetSemantics {},
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                        icon()
                    }
                }
            }
            Column(
                verticalArrangement = Arrangement.spacedBy(contentGap, Alignment.CenterVertically),
                horizontalAlignment = Alignment.Start,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontWeight = werewolfFontWeight(titleFontWeight)),
                ) {
                    title()
                }
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontSize = bodyFontSize),
                ) {
                    children?.invoke()
                }
                if (action != null) {
                    action?.invoke()
                }
            }
        }
    }
}
