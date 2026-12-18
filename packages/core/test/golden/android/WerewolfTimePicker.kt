// Generated file, must not be edited by hand. Source: components/time-picker.spec.json (werewolf-ui 0.0.0-test).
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
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.WerewolfTimeColumns
import dev.werewolfui.runtime.WerewolfTimeMath
import dev.werewolfui.runtime.WerewolfTimeStep
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfTimePickerSize {
    Sm,
    Md,
    Lg,
    Xl,
}

enum class WerewolfTimePickerMinuteStep {
    One,
    Five,
    Fifteen,
    Thirty,
}

private fun WerewolfTimePickerMinuteStep.toTimeStep(): WerewolfTimeStep = when (this) {
    WerewolfTimePickerMinuteStep.One -> WerewolfTimeStep.One
    WerewolfTimePickerMinuteStep.Five -> WerewolfTimeStep.Five
    WerewolfTimePickerMinuteStep.Fifteen -> WerewolfTimeStep.Fifteen
    WerewolfTimePickerMinuteStep.Thirty -> WerewolfTimeStep.Thirty
}

@Composable
fun WerewolfTimePicker(
    sheetTitle: String,
    modifier: Modifier = Modifier,
    value: String? = null,
    onValueChange: ((String) -> Unit)? = null,
    minuteStep: WerewolfTimePickerMinuteStep = WerewolfTimePickerMinuteStep.Five,
    placeholder: String = LocalWerewolfStrings.current.pickTime,
    size: WerewolfTimePickerSize = WerewolfTimePickerSize.Md,
    hourLabel: String = LocalWerewolfStrings.current.hours,
    minuteLabel: String = LocalWerewolfStrings.current.minutes,
    invalid: Boolean = false,
    enabled: Boolean = true,
) {
    val context = LocalContext.current
    var isOpen by remember { mutableStateOf(false) }
    var draftHour by remember { mutableIntStateOf(0) }
    var draftMinute by remember { mutableIntStateOf(0) }
    val step = minuteStep.toTimeStep()
    fun openSheet() {
        if (!enabled) return
        val (h, m) = WerewolfTimeMath.initialDraft(value, step)
        draftHour = h
        draftMinute = m
        isOpen = true
    }
    val displayValue = WerewolfTimeMath.displayText(context, value)
    WerewolfTimePickerTrigger(
        valueText = displayValue ?: placeholder,
        onClick = { openSheet() },
        modifier = modifier,
        enabled = enabled,
        invalid = invalid,
        placeholder = displayValue == null,
        size = size,
    )
    WerewolfSheet(
        open = isOpen && enabled,
        onOpenChange = { next ->
            if (next) openSheet() else isOpen = false
        },
        title = sheetTitle.ifEmpty { placeholder },
        size = WerewolfSheetSize.Sm,
        footer = {
            WerewolfButton(
                onClick = {
                    onValueChange?.invoke(WerewolfTimeMath.format(draftHour, draftMinute))
                    isOpen = false
                },
                fullWidth = true,
            ) {
                WerewolfText(LocalWerewolfStrings.current.done)
            }
        },
    ) {
        WerewolfTimeColumns(
            hour = draftHour,
            minute = draftMinute,
            minuteStep = step,
            hourLabel = hourLabel,
            minuteLabel = minuteLabel,
            onTimeChange = { h, m ->
                draftHour = h
                draftMinute = m
            },
        )
    }
}

@Composable
private fun WerewolfTimePickerTrigger(
    onClick: () -> Unit,
    valueText: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    placeholder: Boolean = false,
    size: WerewolfTimePickerSize = WerewolfTimePickerSize.Md,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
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
        // werewolf:state=placeholder
        if (placeholder) {
            return@run t.colorTextSecondary
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize = t.fontSizeInput
    // werewolf:property=root.gap
    val rootGap = t.spacingSm
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimePickerSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfTimePickerSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfTimePickerSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfTimePickerSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimePickerSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfTimePickerSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfTimePickerSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfTimePickerSize.Xl -> t.spacingLg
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
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimePickerSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfTimePickerSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfTimePickerSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfTimePickerSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTimePickerSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfTimePickerSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfTimePickerSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfTimePickerSize.Xl -> t.sizeIconLg
    }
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
                .semantics { role = Role.Button }
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    onClick = onClick,
                )
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .heightIn(min = rootHeight)
                .werewolfShadow(rootBoxShadow, rootShape)
                .background(animatedRootBackgroundColor, rootShape)
                .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                .werewolfBorder(rootBorderWidth, rootBorderColor, rootShape, dashed = !enabled)
                .werewolfRing(
                    rootRingColor,
                    rootRingWidth,
                    rootShape,
                )
                .padding(start = rootPaddingInline, end = rootPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Image(
                imageVector = LocalWerewolfIcons.current.clock,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedIconColor),
                modifier = Modifier.size(width = iconWidth, height = iconHeight),
            )
            BasicText(
                text = valueText,
                style = TextStyle(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (rootFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = rootFontSize,
                ),
            )
            Spacer(Modifier.weight(1f))
        }
    }
}
