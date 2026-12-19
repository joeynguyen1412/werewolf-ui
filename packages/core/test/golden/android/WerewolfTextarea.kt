// Generated file, must not be edited by hand. Source: components/textarea.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfTextareaSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfTextarea(
    onValueChange: (String) -> Unit,
    placeholder: String,
    value: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    readOnly: Boolean = false,
    rows: Float = 3f,
    size: WerewolfTextareaSize = WerewolfTextareaSize.Md,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    val fieldFocus = remember { FocusRequester() }
    // werewolf:property=group.background-color
    val groupBackgroundColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBackgroundRaised
        }
        // werewolf:state=default
        t.colorBackgroundWell
    }
    // werewolf:property=group.border-color
    val groupBorderColor: Color = run {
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
    // werewolf:property=group.border-radius
    val groupBorderRadius = t.radiusContainer
    // werewolf:property=group.border-width
    val groupBorderWidth = t.borderWidth
    // werewolf:property=group.box-shadow
    val groupBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.color
    val groupColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=group.font-family
    val groupFontFamily = t.fontFamilySans
    // werewolf:property=group.font-size
    val groupFontSize = t.fontSizeInput
    // werewolf:property=group.line-height
    val groupLineHeight = t.bodyLeading
    // werewolf:property=group.padding-block
    val groupPaddingBlock: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTextareaSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfTextareaSize.Md -> t.spacingXs
        // werewolf:size=lg
        WerewolfTextareaSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfTextareaSize.Xl -> t.spacingMd
    }
    // werewolf:property=group.padding-inline
    val groupPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTextareaSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfTextareaSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfTextareaSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfTextareaSize.Xl -> t.spacingLg
    }
    // werewolf:property=group.ring-color
    val groupRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.ring-width
    val groupRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.transition-duration
    val groupTransitionDuration = t.durationFastMs
    // werewolf:property=group.transition-timing-function
    val groupTransitionTimingFunction = t.easeStandard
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
    val rootBorderRadius = t.radiusContainer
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
    // werewolf:property=root.line-height
    val rootLineHeight = t.bodyLeading
    // werewolf:property=root.min-height
    val rootMinHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTextareaSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfTextareaSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfTextareaSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfTextareaSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=root.padding-block
    val rootPaddingBlock: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTextareaSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfTextareaSize.Md -> t.spacingXs
        // werewolf:size=lg
        WerewolfTextareaSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfTextareaSize.Xl -> t.spacingMd
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTextareaSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfTextareaSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfTextareaSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfTextareaSize.Xl -> t.spacingLg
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
    // werewolf:property=placeholder.color
    val placeholderColor = t.colorTextSecondary
    // werewolf:property=count.color
    val countColor = t.colorTextTertiary
    // werewolf:property=count.font-family
    val countFontFamily = t.fontFamilyMono
    // werewolf:property=count.font-size
    val countFontSize = t.fontSizeXs
    val groupShape = werewolfCornerShape(groupBorderRadius)
    val animatedGroupBackgroundColor by animateColorAsState(
        targetValue = groupBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupBackgroundColor",
    )
    val animatedGroupColor by animateColorAsState(
        targetValue = groupColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupColor",
    )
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
    val animatedPlaceholderColor by animateColorAsState(
        targetValue = placeholderColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "placeholderColor",
    )
    val animatedCountColor by animateColorAsState(
        targetValue = countColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "countColor",
    )
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides animatedGroupColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Column(
            modifier = modifier
                .fillMaxWidth()
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .werewolfShadow(groupBoxShadow, groupShape)
                .background(animatedGroupBackgroundColor, groupShape)
                .werewolfInsetShadow(groupBoxShadow, groupShape, groupBorderWidth)
                .werewolfBorder(groupBorderWidth, groupBorderColor, groupShape, dashed = !enabled)
                .werewolfRing(
                    groupRingColor,
                    groupRingWidth,
                    groupShape,
                )
                .padding(start = groupPaddingInline, end = groupPaddingInline)
                .padding(top = groupPaddingBlock, bottom = groupPaddingBlock),
            verticalArrangement = Arrangement.Top,
            horizontalAlignment = Alignment.Start,
        ) {
            val fieldStyle = TextStyle(
                color = animatedRootColor,
                fontSize = rootFontSize,
                fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
            )
            BasicTextField(
                value = value,
                onValueChange = { next -> if (!readOnly) onValueChange(next) },
                modifier = Modifier
                    .werewolfInvalid(invalid)
                    .fillMaxWidth()
                    .heightIn(min = rootMinHeight)
                    .focusRequester(fieldFocus),
                enabled = enabled,
                readOnly = readOnly,
                textStyle = fieldStyle,
                singleLine = false,
                minLines = rows.toInt().coerceAtLeast(1),
                maxLines = rows.toInt().coerceAtLeast(1),
                visualTransformation = VisualTransformation.None,
                interactionSource = interactionSource,
                decorationBox = { inner ->
                    Box {
                        if (value.isEmpty() && placeholder.isNotEmpty()) {
                            BasicText(
                                text = placeholder,
                                style = TextStyle(
                                    color = animatedPlaceholderColor,
                                    fontSize = rootFontSize,
                                    fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }),
                                ),
                            )
                        }
                        inner()
                    }
                },
            )
        }
    }
}
