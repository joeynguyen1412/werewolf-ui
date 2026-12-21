// Generated file, must not be edited by hand. Source: components/switch.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.times
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfLineHeightSp
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfTrackBackground
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfSwitchSize {
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfSwitch(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    required: Boolean = false,
    size: WerewolfSwitchSize = WerewolfSwitchSize.Lg,
    description: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
    requiredText: (@Composable () -> Unit)? = null,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=row.gap
    val rowGap = t.spacingSm
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.colorAccentDeep
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.colorAccentDeep
        }
        // werewolf:state=checked
        if (checked) {
            return@run t.colorAccentDeep
        }
        // werewolf:state=default
        t.colorBackgroundTrack
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusFull
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run null
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=checked
        if (checked) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.color
    val rootColor: Color? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=md
        WerewolfSwitchSize.Md -> t.sizeElementMd / 2 + 2 * t.borderWidth
        // werewolf:size=lg
        WerewolfSwitchSize.Lg -> t.sizeElementLg / 2 + 2 * t.borderWidth
        // werewolf:size=xl
        WerewolfSwitchSize.Xl -> t.sizeElementXl / 2 + 2 * t.borderWidth
    }
    // werewolf:property=root.inset-shadow
    val rootInsetShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run null
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run null
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run null
        }
        // werewolf:state=checked
        if (checked) {
            return@run null
        }
        // werewolf:state=default
        t.shadowInset
    }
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
    // werewolf:property=root.overlay
    val rootOverlay: Color? = run {
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.colorOverlayPressedOnAccent
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.colorOverlayHoverOnAccent
        }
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
    // werewolf:property=root.scale
    val rootScale: Float? = run {
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationFastMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeStandard
    // werewolf:property=root.width
    val rootWidth: Dp = when (size) {
        // werewolf:size=md
        WerewolfSwitchSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfSwitchSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfSwitchSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=thumb.box-shadow
    val thumbBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run null
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.shadowMed
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.shadowMed
        }
        // werewolf:state=checked
        if (checked) {
            return@run t.shadowMed
        }
        // werewolf:state=default
        t.shadowLow
    }
    // werewolf:property=thumb.color
    val thumbColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.colorBackgroundKnob
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.colorBackgroundKnob
        }
        // werewolf:state=checked
        if (checked) {
            return@run t.colorBackgroundKnob
        }
        // werewolf:state=default
        t.colorTextTertiary
    }
    // werewolf:property=thumb.height
    val thumbHeight: Dp = when (size) {
        // werewolf:size=md
        WerewolfSwitchSize.Md -> t.sizeElementMd / 2 - t.spacingXs
        // werewolf:size=lg
        WerewolfSwitchSize.Lg -> t.sizeElementLg / 2 - t.spacingXs
        // werewolf:size=xl
        WerewolfSwitchSize.Xl -> t.sizeElementXl / 2 - t.spacingXs
    }
    // werewolf:property=thumb.offset-inline-start
    val thumbOffsetInlineStart: Dp = when (size) {
        // werewolf:size=md
        WerewolfSwitchSize.Md -> run {
            // werewolf:state=checked+disabled
            if (checked && !enabled) {
                return@run t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+pressed
            if (checked && pressed) {
                return@run t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+hover
            if (checked && hovered) {
                return@run t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked
            if (checked) {
                return@run t.sizeElementMd / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=default
            t.borderWidth + t.spacingXs / 2
        }
        // werewolf:size=lg
        WerewolfSwitchSize.Lg -> run {
            // werewolf:state=checked+disabled
            if (checked && !enabled) {
                return@run t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+pressed
            if (checked && pressed) {
                return@run t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+hover
            if (checked && hovered) {
                return@run t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked
            if (checked) {
                return@run t.sizeElementLg / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=default
            t.borderWidth + t.spacingXs / 2
        }
        // werewolf:size=xl
        WerewolfSwitchSize.Xl -> run {
            // werewolf:state=checked+disabled
            if (checked && !enabled) {
                return@run t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+pressed
            if (checked && pressed) {
                return@run t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked+hover
            if (checked && hovered) {
                return@run t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=checked
            if (checked) {
                return@run t.sizeElementXl / 2 - t.borderWidth + t.spacingXs / 2
            }
            // werewolf:state=default
            t.borderWidth + t.spacingXs / 2
        }
    }
    // werewolf:property=thumb.width
    val thumbWidth: Dp = when (size) {
        // werewolf:size=md
        WerewolfSwitchSize.Md -> t.sizeElementMd / 2 - t.spacingXs
        // werewolf:size=lg
        WerewolfSwitchSize.Lg -> t.sizeElementLg / 2 - t.spacingXs
        // werewolf:size=xl
        WerewolfSwitchSize.Xl -> t.sizeElementXl / 2 - t.spacingXs
    }
    // werewolf:property=text.gap
    val textGap = t.spacingXs
    // werewolf:property=label.color
    val labelColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.font-weight
    val labelFontWeight = t.fontWeightMedium
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-family
    val descriptionFontFamily = t.fontFamilySans
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    val rootShape = CircleShape
    val thumbShape = CircleShape
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val animatedThumbColor by animateColorAsState(
        targetValue = thumbColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "thumbColor",
    )
    val animatedLabelColor by animateColorAsState(
        targetValue = labelColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "labelColor",
    )
    val animatedDescriptionColor by animateColorAsState(
        targetValue = descriptionColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "descriptionColor",
    )
    val scale by animateFloatAsState(
        targetValue = if (reduced || rootScale == null) 1f else rootScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    val animatedThumbOffsetInlineStart by animateDpAsState(
        targetValue = thumbOffsetInlineStart,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "thumbOffsetInlineStart",
    )
    Row(
        modifier = modifier
            .toggleable(
                value = checked,
                interactionSource = interactionSource,
                indication = null,
                enabled = enabled,
                role = Role.Switch,
                onValueChange = onCheckedChange,
            )
            .hoverable(interactionSource = interactionSource)
            .werewolfHitArea(),
        horizontalArrangement = Arrangement.spacedBy(rowGap, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.Top,
    ) {
        Box(
            modifier = Modifier
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .width(rootWidth)
                .height(rootHeight)
                .werewolfShadow(rootBoxShadow, rootShape)
                .werewolfTrackBackground(animatedRootBackgroundColor, checked && enabled, t, rootShape)
                .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                .werewolfInsetShadow(rootInsetShadow, rootShape, rootBorderWidth)
                .border(rootBorderWidth, rootBorderColor ?: Color.Transparent, rootShape)
                .werewolfOverlay(rootOverlay ?: Color.Transparent, rootShape, rootOverlay != null)
                .werewolfFocusRing(
                    rootOutlineColor != null,
                    rootShape,
                ),
            contentAlignment = Alignment.CenterStart,
        ) {
            CompositionLocalProvider(LocalWerewolfContentColor provides (rootColor ?: Color.Transparent)) {
                Box(
                    modifier = Modifier
                        .width(thumbWidth)
                        .height(thumbHeight)
                        .offset(x = animatedThumbOffsetInlineStart)
                        .werewolfShadow(thumbBoxShadow, thumbShape)
                        .background(animatedThumbColor, thumbShape)
                        .werewolfInsetShadow(thumbBoxShadow, thumbShape),
                )
            }
        }
        if (label != null) {
            Column(
                verticalArrangement = Arrangement.spacedBy(textGap, Alignment.Top),
                horizontalAlignment = Alignment.Start,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedLabelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize, lineHeight = werewolfLineHeightSp(labelFontSize, t), lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.None), fontWeight = werewolfFontWeight(labelFontWeight)),
                    LocalWerewolfContentColor provides animatedLabelColor,
                ) {
                    label?.invoke()
                }
                if (description != null) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedDescriptionColor, fontFamily = LocalWerewolfFonts.current.resolve(when (descriptionFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = descriptionFontSize),
                        LocalWerewolfContentColor provides animatedDescriptionColor,
                    ) {
                        description?.invoke()
                    }
                }
            }
        }
    }
}

@Composable
fun WerewolfSwitch(
    defaultChecked: Boolean = false,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    required: Boolean = false,
    size: WerewolfSwitchSize = WerewolfSwitchSize.Lg,
    description: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
    requiredText: (@Composable () -> Unit)? = null,
) {
    var checked by remember { mutableStateOf(defaultChecked) }
    WerewolfSwitch(
        checked = checked,
        onCheckedChange = { checked = it },
        modifier = modifier,
        enabled = enabled,
        invalid = invalid,
        required = required,
        size = size,
        description = description,
        label = label,
        requiredText = requiredText,
    )
}
