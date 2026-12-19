// Generated file, must not be edited by hand. Source: components/link.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfLinkVariant {
    Default,
    Subtle,
}

@Composable
fun WerewolfLink(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: WerewolfLinkVariant = WerewolfLinkVariant.Default,
    icon: (@Composable () -> Unit)? = null,
    children: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusInner
    // werewolf:property=root.color
    val rootColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfLinkVariant.Default -> run {
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorTextPrimary
            }
            // werewolf:state=default
            t.colorTextAccent
        }
        // werewolf:variant=subtle
        WerewolfLinkVariant.Subtle -> run {
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorTextPrimary
            }
            // werewolf:state=default
            t.colorTextSecondary
        }
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap = t.spacingXs
    // werewolf:property=root.outline-color
    val rootOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.outline-offset
    val rootOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.outline-width
    val rootOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationFastMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeStandard
    // werewolf:property=icon.color
    val iconColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfLinkVariant.Default -> t.colorIconAccent
        // werewolf:variant=subtle
        WerewolfLinkVariant.Subtle -> t.colorIconSecondary
    }
    // werewolf:property=icon.height
    val iconHeight = t.sizeIconMd
    // werewolf:property=icon.width
    val iconWidth = t.sizeIconMd
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val animatedIconColor by animateColorAsState(
        targetValue = iconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "iconColor",
    )
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides animatedRootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Row(
            modifier = modifier
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    onClick = onClick,
                )
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .werewolfFocusRing(
                    rootOutlineColor != null,
                    rootShape,
                ),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            CompositionLocalProvider(
                LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(textDecoration = TextDecoration.Underline),
            ) {
                children()
            }
            if (icon != null) {
                Box(
                    modifier = Modifier
                        .width(iconWidth)
                        .height(iconHeight),
                    contentAlignment = Alignment.Center,
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                        icon()
                    }
                }
            }
        }
    }
}
