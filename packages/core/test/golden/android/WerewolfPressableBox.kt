// Generated file, must not be edited by hand. Source: components/pressable-box.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.tokens.WerewolfEasing

enum class WerewolfPressableBoxVariant {
    Solid,
}

private data class WerewolfPressableBoxStyle(
    val rootShape: Shape,
    val rootHeight: Dp,
    val rootBackgroundColor: Color,
    val rootColor: Color,
    val rootPaddingInline: Dp,
    val rootOverlay: Color,
    val rootOverlayActive: Boolean,
    val rootScale: Float,
    val rootTransitionDuration: Int,
    val rootTransitionTimingFunction: WerewolfEasing,
    val rootOutlineColor: Color?,
    val rootOutlineOffset: Dp?,
    val rootOutlineWidth: Dp?,
    val labelFontFamily: String,
    val labelFontSize: TextUnit,
    val labelFontWeight: Float,
)

@Composable
fun WerewolfPressableBox(
    onClick: () -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    variant: WerewolfPressableBoxVariant = WerewolfPressableBoxVariant.Solid,
    enabled: Boolean = true,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    val style = when (variant) {
        WerewolfPressableBoxVariant.Solid -> when {
            // werewolf:branch state=disabled variant=solid
            !enabled -> WerewolfPressableBoxStyle(
                rootShape = RoundedCornerShape(t.radiusElement),
                rootHeight = t.sizeElementMd,
                rootBackgroundColor = t.colorBackgroundDisabled,
                rootColor = t.colorTextDisabled,
                rootPaddingInline = t.spacingMd,
                rootOverlay = Color.Transparent,
                rootOverlayActive = false,
                rootScale = 1f,
                rootTransitionDuration = t.durationFastMs,
                rootTransitionTimingFunction = t.easeStandard,
                rootOutlineColor = null,
                rootOutlineOffset = null,
                rootOutlineWidth = null,
                labelFontFamily = t.fontFamilySans,
                labelFontSize = t.fontSizeMd,
                labelFontWeight = t.fontWeightMedium,
            )
            // werewolf:branch state=pressed variant=solid
            pressed -> WerewolfPressableBoxStyle(
                rootShape = RoundedCornerShape(t.radiusElement),
                rootHeight = t.sizeElementMd,
                rootBackgroundColor = t.colorAccent,
                rootColor = t.colorTextOnAccent,
                rootPaddingInline = t.spacingMd,
                rootOverlay = t.colorOverlayPressedOnAccent,
                rootOverlayActive = true,
                rootScale = t.scalePressed,
                rootTransitionDuration = t.durationFastMs,
                rootTransitionTimingFunction = t.easeStandard,
                rootOutlineColor = null,
                rootOutlineOffset = null,
                rootOutlineWidth = null,
                labelFontFamily = t.fontFamilySans,
                labelFontSize = t.fontSizeMd,
                labelFontWeight = t.fontWeightMedium,
            )
            // werewolf:branch state=hover variant=solid
            hovered -> WerewolfPressableBoxStyle(
                rootShape = RoundedCornerShape(t.radiusElement),
                rootHeight = t.sizeElementMd,
                rootBackgroundColor = t.colorAccent,
                rootColor = t.colorTextOnAccent,
                rootPaddingInline = t.spacingMd,
                rootOverlay = t.colorOverlayHoverOnAccent,
                rootOverlayActive = true,
                rootScale = 1f,
                rootTransitionDuration = t.durationFastMs,
                rootTransitionTimingFunction = t.easeStandard,
                rootOutlineColor = null,
                rootOutlineOffset = null,
                rootOutlineWidth = null,
                labelFontFamily = t.fontFamilySans,
                labelFontSize = t.fontSizeMd,
                labelFontWeight = t.fontWeightMedium,
            )
            // werewolf:branch state=focus-visible variant=solid
            focusVisible -> WerewolfPressableBoxStyle(
                rootShape = RoundedCornerShape(t.radiusElement),
                rootHeight = t.sizeElementMd,
                rootBackgroundColor = t.colorAccent,
                rootColor = t.colorTextOnAccent,
                rootPaddingInline = t.spacingMd,
                rootOverlay = Color.Transparent,
                rootOverlayActive = false,
                rootScale = 1f,
                rootTransitionDuration = t.durationFastMs,
                rootTransitionTimingFunction = t.easeStandard,
                rootOutlineColor = t.colorFocusRing,
                rootOutlineOffset = t.outlineOffsetFocusRing,
                rootOutlineWidth = t.outlineWidthFocusRing,
                labelFontFamily = t.fontFamilySans,
                labelFontSize = t.fontSizeMd,
                labelFontWeight = t.fontWeightMedium,
            )
            // werewolf:branch state=default variant=solid
            else -> WerewolfPressableBoxStyle(
                rootShape = RoundedCornerShape(t.radiusElement),
                rootHeight = t.sizeElementMd,
                rootBackgroundColor = t.colorAccent,
                rootColor = t.colorTextOnAccent,
                rootPaddingInline = t.spacingMd,
                rootOverlay = Color.Transparent,
                rootOverlayActive = false,
                rootScale = 1f,
                rootTransitionDuration = t.durationFastMs,
                rootTransitionTimingFunction = t.easeStandard,
                rootOutlineColor = null,
                rootOutlineOffset = null,
                rootOutlineWidth = null,
                labelFontFamily = t.fontFamilySans,
                labelFontSize = t.fontSizeMd,
                labelFontWeight = t.fontWeightMedium,
            )
        }
    }
    val rootBackgroundColor by animateColorAsState(
        targetValue = style.rootBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = style.rootTransitionDuration, easing = style.rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val rootColor by animateColorAsState(
        targetValue = style.rootColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = style.rootTransitionDuration, easing = style.rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val scale by animateFloatAsState(
        targetValue = if (reduced) 1f else style.rootScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = style.rootTransitionDuration, easing = style.rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides rootColor) {
        Row(
            modifier = modifier
                .semantics { role = Role.Button }
                .werewolfHitArea()
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    onClick = onClick,
                )
                .hoverable(interactionSource = interactionSource)
                .focusable(interactionSource = interactionSource)
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .height(style.rootHeight)
                .background(rootBackgroundColor, style.rootShape)
                .padding(start = style.rootPaddingInline, end = style.rootPaddingInline)
                .werewolfOverlay(style.rootOverlay, style.rootShape, style.rootOverlayActive)
                .werewolfFocusRing(
                    focusVisible && style.rootOutlineColor != null && style.rootOutlineOffset != null && style.rootOutlineWidth != null,
                    style.rootShape,
                ),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leadingIcon != null) {
                leadingIcon?.invoke()
            }
            BasicText(
                text = label,
                style = TextStyle(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (style.labelFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = style.labelFontSize,
                    fontWeight = werewolfFontWeight(style.labelFontWeight),
                ),
            )
        }
    }
}
