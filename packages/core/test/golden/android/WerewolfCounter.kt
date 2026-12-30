// Generated file, must not be edited by hand. Source: components/counter.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.hoverable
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.setProgress
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfCounterSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfCounter(
    value: Float,
    onValueChange: (Float) -> Unit,
    modifier: Modifier = Modifier,
    decrementLabel: String = LocalWerewolfStrings.current.decrease,
    enabled: Boolean = true,
    incrementLabel: String = LocalWerewolfStrings.current.increase,
    invalid: Boolean = false,
    max: Float? = null,
    min: Float = 0f,
    readOnly: Boolean = false,
    size: WerewolfCounterSize = WerewolfCounterSize.Md,
    step: Float = 1f,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
    val atMin = value <= min
    val atMax = max != null && value >= max
    val formattedValue = if (value % 1f == 0f) value.toLong().toString() else value.toString()
    val onStep: (Float) -> Unit = { direction ->
        val moved = min + Math.round((value + direction * step - min) / step) * step
        val next = moved.coerceIn(min, maxOf(min, max ?: Float.POSITIVE_INFINITY))
        if (next != value) onValueChange(next)
    }
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=read-only
        if (readOnly) {
            return@run t.colorBackgroundSurface
        }
        // werewolf:state=default
        t.colorBackgroundWell
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorBorderControl
        }
        // werewolf:state=default
        t.colorBorderStrong
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.color
    val rootColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeInput
    // werewolf:property=root.gap
    val rootGap = t.spacing2xs
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=root.padding
    val rootPadding = t.spacing2xs + t.borderWidth
    // werewolf:property=root.ring-color
    val rootRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.ring-width
    val rootRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationFastMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeStandard
    // werewolf:property=input.color
    val inputColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=read-only
        if (readOnly) {
            return@run t.colorTextSecondary
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=input.font-family
    val inputFontFamily = t.fontFamilySans
    // werewolf:property=input.font-size
    val inputFontSize = t.fontSizeInput
    // werewolf:property=input.min-width
    val inputMinWidth = t.spacing3xl
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val animatedInputColor by animateColorAsState(
        targetValue = inputColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "inputColor",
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
                .hoverable(interactionSource = interactionSource)
                .focusable(interactionSource = interactionSource)
                .werewolfHitArea()
                .heightIn(min = rootHeight)
                .werewolfShadow(rootBoxShadow, rootShape)
                .werewolfRing(
                    rootRingColor,
                    rootRingWidth,
                    rootShape,
                )
                .background(animatedRootBackgroundColor, rootShape)
                .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                .clip(rootShape)
                .werewolfBorder(rootBorderWidth, rootBorderColor, rootShape, dashed = !enabled)
                .padding(rootPadding),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (!readOnly) {
                WerewolfCounterDecrement(
                    onClick = { onStep(-1f) },
                    enabled = enabled && !atMin,
                    size = size,
                    modifier = Modifier.semantics { contentDescription = decrementLabel },
                )
            }
            Box(
                modifier = Modifier
                    .widthIn(min = inputMinWidth),
            ) {
                BasicText(
                    text = formattedValue,
                    modifier = Modifier.widthIn(min = inputMinWidth).clearAndSetSemantics {
                        stateDescription = formattedValue
                        if (enabled && !readOnly) {
                            progressBarRangeInfo = ProgressBarRangeInfo(value, min..maxOf(min, max ?: Float.MAX_VALUE))
                            setProgress { target -> if (target > value && !atMax) onStep(1f) else if (target < value && !atMin) onStep(-1f); true }
                        }
                    },
                    style = LocalWerewolfTextStyle.current.copy(
                        fontFeatureSettings = "tnum",
                        textAlign = TextAlign.Center,
                        color = animatedInputColor,
                        fontFamily = LocalWerewolfFonts.current.resolve(
                            when (inputFontFamily) {
                                t.fontFamilySans -> WerewolfFontRole.Sans
                                else -> WerewolfFontRole.Mono
                            },
                        ),
                        fontSize = inputFontSize,
                    ),
                )
            }
            if (!readOnly) {
                WerewolfCounterIncrement(
                    onClick = { onStep(1f) },
                    enabled = enabled && !atMax,
                    size = size,
                    modifier = Modifier.semantics { contentDescription = incrementLabel },
                )
            }
        }
    }
}

@Composable
fun WerewolfCounter(
    defaultValue: Float = 0f,
    modifier: Modifier = Modifier,
    onValueChange: (Float) -> Unit = {},
    decrementLabel: String = LocalWerewolfStrings.current.decrease,
    enabled: Boolean = true,
    incrementLabel: String = LocalWerewolfStrings.current.increase,
    invalid: Boolean = false,
    max: Float? = null,
    min: Float = 0f,
    readOnly: Boolean = false,
    size: WerewolfCounterSize = WerewolfCounterSize.Md,
    step: Float = 1f,
) {
    var value by remember { mutableStateOf(defaultValue.coerceIn(min, maxOf(min, max ?: Float.POSITIVE_INFINITY))) }
    WerewolfCounter(
        value = value,
        onValueChange = { value = it; onValueChange(it) },
        modifier = modifier,
        decrementLabel = decrementLabel,
        enabled = enabled,
        incrementLabel = incrementLabel,
        invalid = invalid,
        max = max,
        min = min,
        readOnly = readOnly,
        size = size,
        step = step,
    )
}

@Composable
private fun WerewolfCounterDecrement(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    size: WerewolfCounterSize = WerewolfCounterSize.Md,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=decrement.background-color
    val decrementBackgroundColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=default
        t.colorAccentMuted
    }
    // werewolf:property=decrement.border-radius
    val decrementBorderRadius = t.radiusElement - t.spacing2xs - t.borderWidth
    // werewolf:property=decrement.color
    val decrementColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorTextOnMuted
    }
    // werewolf:property=decrement.height
    val decrementHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
    }
    // werewolf:property=decrement.outline-color
    val decrementOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=decrement.outline-offset
    val decrementOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=decrement.outline-width
    val decrementOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=decrement.overlay
    val decrementOverlay: Color? = run {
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
    // werewolf:property=decrement.scale
    val decrementScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=decrement.transition-duration
    val decrementTransitionDuration = t.durationFastMs
    // werewolf:property=decrement.transition-timing-function
    val decrementTransitionTimingFunction = t.easeStandard
    // werewolf:property=decrement.width
    val decrementWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
    }
    // werewolf:property=decrementIcon.color
    val decrementIconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorTextOnMuted
    }
    // werewolf:property=decrementIcon.height
    val decrementIconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=decrementIcon.width
    val decrementIconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeIconLg
    }
    val decrementShape = werewolfCornerShape(decrementBorderRadius)
    val animatedDecrementBackgroundColor by animateColorAsState(
        targetValue = decrementBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = decrementTransitionDuration, easing = decrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "decrementBackgroundColor",
    )
    val animatedDecrementColor by animateColorAsState(
        targetValue = decrementColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = decrementTransitionDuration, easing = decrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "decrementColor",
    )
    val animatedDecrementIconColor by animateColorAsState(
        targetValue = decrementIconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = decrementTransitionDuration, easing = decrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "decrementIconColor",
    )
    val scale by animateFloatAsState(
        targetValue = if (reduced || decrementScale == null) 1f else decrementScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = decrementTransitionDuration, easing = decrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides animatedDecrementColor) {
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
                .width(decrementWidth)
                .height(decrementHeight)
                .background(animatedDecrementBackgroundColor, decrementShape)
                .werewolfOverlay(decrementOverlay ?: Color.Transparent, decrementShape, decrementOverlay != null)
                .werewolfFocusRing(
                    decrementOutlineColor != null,
                    decrementShape,
                ),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(
                imageVector = LocalWerewolfIcons.current.minus,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedDecrementIconColor),
                modifier = Modifier.size(width = decrementIconWidth, height = decrementIconHeight),
            )
        }
    }
}

@Composable
private fun WerewolfCounterIncrement(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    size: WerewolfCounterSize = WerewolfCounterSize.Md,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=increment.background-color
    val incrementBackgroundColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=default
        t.colorAccentMuted
    }
    // werewolf:property=increment.border-radius
    val incrementBorderRadius = t.radiusElement - t.spacing2xs - t.borderWidth
    // werewolf:property=increment.color
    val incrementColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorTextOnMuted
    }
    // werewolf:property=increment.height
    val incrementHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
    }
    // werewolf:property=increment.outline-color
    val incrementOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=increment.outline-offset
    val incrementOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=increment.outline-width
    val incrementOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=increment.overlay
    val incrementOverlay: Color? = run {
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
    // werewolf:property=increment.scale
    val incrementScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=increment.transition-duration
    val incrementTransitionDuration = t.durationFastMs
    // werewolf:property=increment.transition-timing-function
    val incrementTransitionTimingFunction = t.easeStandard
    // werewolf:property=increment.width
    val incrementWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
    }
    // werewolf:property=incrementIcon.color
    val incrementIconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorTextOnMuted
    }
    // werewolf:property=incrementIcon.height
    val incrementIconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=incrementIcon.width
    val incrementIconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfCounterSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfCounterSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfCounterSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfCounterSize.Xl -> t.sizeIconLg
    }
    val incrementShape = werewolfCornerShape(incrementBorderRadius)
    val animatedIncrementBackgroundColor by animateColorAsState(
        targetValue = incrementBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = incrementTransitionDuration, easing = incrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "incrementBackgroundColor",
    )
    val animatedIncrementColor by animateColorAsState(
        targetValue = incrementColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = incrementTransitionDuration, easing = incrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "incrementColor",
    )
    val animatedIncrementIconColor by animateColorAsState(
        targetValue = incrementIconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = incrementTransitionDuration, easing = incrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "incrementIconColor",
    )
    val scale by animateFloatAsState(
        targetValue = if (reduced || incrementScale == null) 1f else incrementScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = incrementTransitionDuration, easing = incrementTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides animatedIncrementColor) {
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
                .width(incrementWidth)
                .height(incrementHeight)
                .background(animatedIncrementBackgroundColor, incrementShape)
                .werewolfOverlay(incrementOverlay ?: Color.Transparent, incrementShape, incrementOverlay != null)
                .werewolfFocusRing(
                    incrementOutlineColor != null,
                    incrementShape,
                ),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(
                imageVector = LocalWerewolfIcons.current.plus,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedIncrementIconColor),
                modifier = Modifier.size(width = incrementIconWidth, height = incrementIconHeight),
            )
        }
    }
}
