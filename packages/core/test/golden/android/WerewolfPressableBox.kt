// Generated file, must not be edited by hand. Source: components/pressable-box.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfPressableBoxVariant {
    Solid,
}

@Composable
fun WerewolfPressableBox(
    onClick: () -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    variant: WerewolfPressableBoxVariant = WerewolfPressableBoxVariant.Solid,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorAccent
        }
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius: Dp = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.radiusElement
    }
    // werewolf:property=root.color
    val rootColor: Color = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextOnAccent
        }
    }
    // werewolf:property=root.height
    val rootHeight: Dp = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.sizeElementMd
    }
    // werewolf:property=root.outline-color
    val rootOutlineColor: Color? = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=focus-visible
            if (focusVisible) {
                return@run t.colorFocusRing
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=root.outline-offset
    val rootOutlineOffset: Dp? = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=focus-visible
            if (focusVisible) {
                return@run t.outlineOffsetFocusRing
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=root.outline-width
    val rootOutlineWidth: Dp? = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=focus-visible
            if (focusVisible) {
                return@run t.outlineWidthFocusRing
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=root.overlay
    val rootOverlay: Color? = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=pressed
            if (pressed) {
                return@run t.colorOverlayPressedOnAccent
            }
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorOverlayHoverOnAccent
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.spacingMd
    }
    // werewolf:property=root.scale
    val rootScale: Float? = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> run {
            // werewolf:state=pressed
            if (pressed) {
                return@run t.scalePressed
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=root.transition-duration
    val rootTransitionDuration: Int = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.durationFastMs
    }
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction: WerewolfEasing = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.easeStandard
    }
    // werewolf:property=label.font-family
    val labelFontFamily: String = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.fontFamilySans
    }
    // werewolf:property=label.font-size
    val labelFontSize: TextUnit = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.fontSizeMd
    }
    // werewolf:property=label.font-weight
    val labelFontWeight: Float = when (variant) {
        // werewolf:variant=solid
        WerewolfPressableBoxVariant.Solid -> t.fontWeightMedium
    }
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val scale by animateFloatAsState(
        targetValue = if (reduced || rootScale == null) 1f else rootScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides animatedRootColor) {
        Row(
            modifier = modifier
                .semantics { role = Role.Button }
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    onClick = onClick,
                )
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .heightIn(min = rootHeight)
                .background(animatedRootBackgroundColor, rootShape)
                .werewolfOverlay(rootOverlay ?: Color.Transparent, rootShape, rootOverlay != null)
                .werewolfFocusRing(
                    rootOutlineColor != null,
                    rootShape,
                )
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leadingIcon != null) {
                leadingIcon?.invoke()
            }
            BasicText(
                text = label,
                style = LocalWerewolfTextStyle.current.copy(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (labelFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = labelFontSize,
                    fontWeight = werewolfFontWeight(labelFontWeight),
                ),
            )
        }
    }
}
