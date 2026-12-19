// Generated file, must not be edited by hand. Source: components/label.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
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
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.tokens.WerewolfEasing


@Composable
fun WerewolfLabel(
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    optional: Boolean = false,
    required: Boolean = false,
    leadingIcon: (@Composable () -> Unit)? = null,
    optionalText: (@Composable () -> Unit)? = null,
    requiredText: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.color
    val rootColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextSecondary
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeSm
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.gap
    val rootGap = t.spacingXs
    // werewolf:property=icon.color
    val iconColor = t.colorIconSecondary
    // werewolf:property=icon.height
    val iconHeight = t.sizeIconMd
    // werewolf:property=icon.width
    val iconWidth = t.sizeIconMd
    // werewolf:property=marker.color
    val markerColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextTertiary
    }
    // werewolf:property=marker.font-size
    val markerFontSize = t.fontSizeXs
    // werewolf:property=marker.font-weight
    val markerFontWeight = t.fontWeightRegular
    // werewolf:property=optional.color
    val optionalColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextTertiary
    }
    // werewolf:property=optional.font-size
    val optionalFontSize = t.fontSizeXs
    // werewolf:property=optional.font-weight
    val optionalFontWeight = t.fontWeightRegular
    // werewolf:property=info.border-radius
    val infoBorderRadius = t.radiusFull
    // werewolf:property=info.color
    val infoColor = t.colorIconSecondary
    // werewolf:property=info.height
    val infoHeight = t.sizeIconLg
    // werewolf:property=info.outline-color
    val infoOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=info.outline-offset
    val infoOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=info.outline-width
    val infoOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=info.overlay
    val infoOverlay: Color? = run {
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
    // werewolf:property=info.scale
    val infoScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=info.transition-duration
    val infoTransitionDuration = t.durationFastMs
    // werewolf:property=info.transition-timing-function
    val infoTransitionTimingFunction = t.easeStandard
    // werewolf:property=info.width
    val infoWidth = t.sizeIconLg
    val infoShape = CircleShape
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
            modifier = modifier,
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leadingIcon != null) {
                Box(
                    modifier = Modifier
                        .width(iconWidth)
                        .height(iconHeight)
                        .clearAndSetSemantics {},
                    contentAlignment = Alignment.Center,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                        leadingIcon()
                    }
                }
            }
            label()
            Spacer(Modifier.weight(1f))
            if (required) {
                if (requiredText != null) {
                    Box(modifier = Modifier.clearAndSetSemantics {}) {
                        CompositionLocalProvider(
                            LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = markerColor, fontSize = markerFontSize, fontWeight = werewolfFontWeight(markerFontWeight)),
                            LocalWerewolfContentColor provides markerColor,
                        ) {
                            requiredText()
                        }
                    }
                } else {
                    BasicText(
                        text = LocalWerewolfStrings.current.required,
                        modifier = Modifier.clearAndSetSemantics {},
                        style = TextStyle(
                            color = markerColor,
                            fontSize = markerFontSize,
                            fontWeight = werewolfFontWeight(markerFontWeight),
                        ),
                    )
                }
            }
            if (optional) {
                if (optionalText != null) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = optionalColor, fontSize = optionalFontSize, fontWeight = werewolfFontWeight(optionalFontWeight)),
                        LocalWerewolfContentColor provides optionalColor,
                    ) {
                        optionalText()
                    }
                } else {
                    BasicText(
                        text = LocalWerewolfStrings.current.optional,
                        style = TextStyle(
                            color = optionalColor,
                            fontSize = optionalFontSize,
                            fontWeight = werewolfFontWeight(optionalFontWeight),
                        ),
                    )
                }
            }
        }
    }
}
