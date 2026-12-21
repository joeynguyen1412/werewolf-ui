// Generated file, must not be edited by hand. Source: components/number-input.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfNumberText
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
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfNumberInputSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfNumberInput(
    value: Float?,
    onValueChange: (Float?) -> Unit,
    modifier: Modifier = Modifier,
    clampOnBlur: Boolean = true,
    decrementLabel: String = LocalWerewolfStrings.current.decrease,
    enabled: Boolean = true,
    incrementLabel: String = LocalWerewolfStrings.current.increase,
    invalid: Boolean = false,
    max: Float? = null,
    min: Float? = null,
    placeholder: String = "",
    readOnly: Boolean = false,
    showStepButtons: Boolean = true,
    size: WerewolfNumberInputSize = WerewolfNumberInputSize.Md,
    step: Float = 1f,
) {
    val t = LocalWerewolf.current
    val formatNumber: (Float?) -> String = { number -> if (number == null) "" else if (number % 1f == 0f) number.toLong().toString() else number.toString() }
    var draftText by remember { mutableStateOf(formatNumber(value)) }
    var parseInvalid by remember { mutableStateOf(false) }
    var rangeInvalid by remember { mutableStateOf(false) }
    var wasFocused by remember { mutableStateOf(false) }
    LaunchedEffect(value) {
        if (!wasFocused) {
            draftText = formatNumber(value)
            parseInvalid = false
            rangeInvalid = false
        }
    }
    val effectiveInvalid = invalid || parseInvalid || rangeInvalid
    val atMin = min != null && value != null && value <= min
    val atMax = max != null && value != null && value >= max
    val onStep: (Float) -> Unit = { direction ->
        val origin = min ?: 0f
        val base = value ?: origin
        val moved = origin + Math.round((base + direction * step - origin) / step) * step
        val cappedLow = if (min != null) maxOf(min, moved) else moved
        val next = if (max != null) minOf(max, cappedLow) else cappedLow
        parseInvalid = false
        rangeInvalid = false
        draftText = formatNumber(next)
        if (next != value) onValueChange(next)
    }
    val commitDraft: () -> Unit = {
        val trimmed = draftText.trim()
        if (trimmed.isEmpty()) {
            parseInvalid = false
            rangeInvalid = false
            if (value != null) onValueChange(null)
        } else {
            val parsed = WerewolfNumberText.parse(trimmed)
            if (parsed == null) {
                parseInvalid = true
                rangeInvalid = false
            } else {
                val outOfRange = (min != null && parsed < min) || (max != null && parsed > max)
                if (!clampOnBlur && outOfRange) {
                    parseInvalid = false
                    rangeInvalid = true
                } else {
                    parseInvalid = false
                    rangeInvalid = false
                    val origin = min ?: 0f
                    val clampedLow = if (min != null) maxOf(min, parsed) else parsed
                    val clamped = if (max != null) minOf(max, clampedLow) else clampedLow
                    val rounded = origin + Math.round((clamped - origin) / step) * step
                    val finalLow = if (min != null) maxOf(min, rounded) else rounded
                    val finalValue = if (max != null) minOf(max, finalLow) else finalLow
                    draftText = formatNumber(finalValue)
                    if (finalValue != value) onValueChange(finalValue)
                }
            }
        }
    }
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    val fieldFocus = remember { FocusRequester() }
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBackgroundRaised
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
        if (effectiveInvalid) {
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
    val rootColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.gap
    val rootGap = t.spacingXs
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfNumberInputSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfNumberInputSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfNumberInputSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfNumberInputSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfNumberInputSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfNumberInputSize.Md -> t.spacingXs
        // werewolf:size=lg
        WerewolfNumberInputSize.Lg -> t.spacingXs
        // werewolf:size=xl
        WerewolfNumberInputSize.Xl -> t.spacingSm
    }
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
    // werewolf:property=input.padding-inline
    val inputPaddingInline = t.spacingSm
    // werewolf:property=placeholder.color
    val placeholderColor = t.colorTextSecondary
    // werewolf:property=stepDivider.border-color
    val stepDividerBorderColor = t.colorBorderStrong
    // werewolf:property=stepDivider.border-inline-start-width
    val stepDividerBorderInlineStartWidth = t.borderWidth
    // werewolf:property=stepButtons.width
    val stepButtonsWidth = t.sizeElementMd
    // werewolf:property=stepRule.border-color
    val stepRuleBorderColor = t.colorBorderStrong
    // werewolf:property=stepRule.border-top-width
    val stepRuleBorderTopWidth = t.borderWidth
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedRootColor by animateColorAsState(
        targetValue = rootColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootColor",
    )
    val animatedInputColor by animateColorAsState(
        targetValue = inputColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "inputColor",
    )
    val animatedPlaceholderColor by animateColorAsState(
        targetValue = placeholderColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "placeholderColor",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides animatedRootColor) {
        Row(
            modifier = modifier
                .fillMaxWidth()
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .heightIn(min = rootHeight)
                .height(IntrinsicSize.Min)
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
                .padding(start = rootPaddingInline, end = if (showStepButtons && !readOnly) 0.dp else rootPaddingInline),
            horizontalArrangement = Arrangement.spacedBy((if (showStepButtons && !readOnly) 0.dp else rootGap), Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val fieldStyle = TextStyle(
                color = animatedInputColor,
                fontSize = inputFontSize,
                fontFamily = LocalWerewolfFonts.current.resolve(when (inputFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
            )
            BasicTextField(
                value = if (readOnly) formatNumber(value) else draftText,
                onValueChange = { next -> if (!readOnly) { draftText = next; if (next.isBlank()) { parseInvalid = false; rangeInvalid = false; if (value != null) onValueChange(null) } } },
                modifier = Modifier
                    .werewolfInvalid(effectiveInvalid)
                    .weight(1f)
                    .padding(start = inputPaddingInline, end = inputPaddingInline)
                    .werewolfVerticalControlPadding()
                    .focusRequester(fieldFocus)
                    .onFocusChanged { state -> if (wasFocused && !state.isFocused && !readOnly) commitDraft(); wasFocused = state.isFocused },
                enabled = enabled,
                readOnly = readOnly,
                textStyle = fieldStyle,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Done),
                keyboardActions = KeyboardActions(onDone = { if (!readOnly) commitDraft() }),
                singleLine = true,
                visualTransformation = VisualTransformation.None,
                interactionSource = interactionSource,
                decorationBox = { inner ->
                    Box {
                        if ((if (readOnly) formatNumber(value) else draftText).isEmpty() && placeholder.isNotEmpty()) {
                            BasicText(
                                text = placeholder,
                                style = TextStyle(
                                    color = animatedPlaceholderColor,
                                    fontSize = inputFontSize,
                                    fontFamily = LocalWerewolfFonts.current.resolve(when (inputFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
                                ),
                            )
                        }
                        inner()
                    }
                },
            )
            if (showStepButtons && !readOnly) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight().width(stepDividerBorderInlineStartWidth)
                        .background(stepDividerBorderColor),
                )
            }
            if (showStepButtons && !readOnly) {
                Column(
                    modifier = Modifier
                        .width(stepButtonsWidth)
                        .fillMaxHeight(),
                    verticalArrangement = Arrangement.Top,
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    WerewolfNumberInputIncrement(
                        onClick = { onStep(1f) },
                        enabled = enabled && !atMax,
                        size = size,
                        modifier = Modifier.weight(1f).fillMaxWidth().semantics { contentDescription = incrementLabel },
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxWidth().height(stepRuleBorderTopWidth)
                            .background(stepRuleBorderColor),
                    )
                    WerewolfNumberInputDecrement(
                        onClick = { onStep(-1f) },
                        enabled = enabled && !atMin,
                        size = size,
                        modifier = Modifier.weight(1f).fillMaxWidth().semantics { contentDescription = decrementLabel },
                    )
                }
            }
        }
    }
}

@Composable
fun WerewolfNumberInput(
    defaultValue: Float? = null,
    modifier: Modifier = Modifier,
    onValueChange: (Float?) -> Unit = {},
    clampOnBlur: Boolean = true,
    decrementLabel: String = LocalWerewolfStrings.current.decrease,
    enabled: Boolean = true,
    incrementLabel: String = LocalWerewolfStrings.current.increase,
    invalid: Boolean = false,
    max: Float? = null,
    min: Float? = null,
    placeholder: String = "",
    readOnly: Boolean = false,
    showStepButtons: Boolean = true,
    size: WerewolfNumberInputSize = WerewolfNumberInputSize.Md,
    step: Float = 1f,
) {
    var value by remember { mutableStateOf(defaultValue?.let { raw -> val low = if (min != null) maxOf(min, raw) else raw; if (max != null) minOf(max, low) else low }) }
    WerewolfNumberInput(
        value = value,
        onValueChange = { value = it; onValueChange(it) },
        modifier = modifier,
        clampOnBlur = clampOnBlur,
        decrementLabel = decrementLabel,
        enabled = enabled,
        incrementLabel = incrementLabel,
        invalid = invalid,
        max = max,
        min = min,
        placeholder = placeholder,
        readOnly = readOnly,
        showStepButtons = showStepButtons,
        size = size,
        step = step,
    )
}

@Composable
private fun WerewolfNumberInputDecrement(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    size: WerewolfNumberInputSize = WerewolfNumberInputSize.Md,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=decrement.border-radius
    val decrementBorderRadius = t.radiusNone
    // werewolf:property=decrement.color
    val decrementColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconPrimary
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
    // werewolf:property=decrement.transition-duration
    val decrementTransitionDuration = t.durationFastMs
    // werewolf:property=decrement.transition-timing-function
    val decrementTransitionTimingFunction = t.easeStandard
    // werewolf:property=decrementIcon.color
    val decrementIconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconPrimary
    }
    // werewolf:property=decrementIcon.height
    val decrementIconHeight = t.sizeIconSm
    // werewolf:property=decrementIcon.width
    val decrementIconWidth = t.sizeIconSm
    val decrementShape = werewolfCornerShape(decrementBorderRadius)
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
                .werewolfOverlay(decrementOverlay ?: Color.Transparent, decrementShape, decrementOverlay != null)
                .werewolfFocusRing(
                    decrementOutlineColor != null,
                    decrementShape,
                ),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(
                imageVector = LocalWerewolfIcons.current.chevronDown,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedDecrementIconColor),
                modifier = Modifier.size(width = decrementIconWidth, height = decrementIconHeight),
            )
        }
    }
}

@Composable
private fun WerewolfNumberInputIncrement(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    size: WerewolfNumberInputSize = WerewolfNumberInputSize.Md,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=increment.border-radius
    val incrementBorderRadius = t.radiusNone
    // werewolf:property=increment.color
    val incrementColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconPrimary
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
    // werewolf:property=increment.transition-duration
    val incrementTransitionDuration = t.durationFastMs
    // werewolf:property=increment.transition-timing-function
    val incrementTransitionTimingFunction = t.easeStandard
    // werewolf:property=incrementIcon.color
    val incrementIconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconPrimary
    }
    // werewolf:property=incrementIcon.height
    val incrementIconHeight = t.sizeIconSm
    // werewolf:property=incrementIcon.width
    val incrementIconWidth = t.sizeIconSm
    val incrementShape = werewolfCornerShape(incrementBorderRadius)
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
                .werewolfOverlay(incrementOverlay ?: Color.Transparent, incrementShape, incrementOverlay != null)
                .werewolfFocusRing(
                    incrementOutlineColor != null,
                    incrementShape,
                ),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(
                imageVector = LocalWerewolfIcons.current.chevronUp,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedIncrementIconColor),
                modifier = Modifier.size(width = incrementIconWidth, height = incrementIconHeight),
            )
        }
    }
}
