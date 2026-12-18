// Generated file, must not be edited by hand. Source: components/slider.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfRange
import dev.werewolfui.runtime.WerewolfSliderBubbleStyle
import dev.werewolfui.runtime.WerewolfSliderControl
import dev.werewolfui.runtime.WerewolfSliderStyle
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfSliderVariant {
    Default,
    Steps,
}

@Composable
fun WerewolfSlider(
    label: String,
    modifier: Modifier = Modifier,
    value: Float? = null,
    defaultValue: Float = 0f,
    onValueChange: ((Float) -> Unit)? = null,
    onValueCommit: ((Float) -> Unit)? = null,
    min: Float = 0f,
    max: Float = 100f,
    step: Float = 1f,
    variant: WerewolfSliderVariant = WerewolfSliderVariant.Default,
    haptics: Boolean = true,
    enabled: Boolean = true,
) {
    val t = LocalWerewolf.current
    var current by remember { mutableStateOf(defaultValue) }
    var focusVisible by remember { mutableStateOf(false) }
    val resolved = WerewolfRange.clamp(value ?: current, min, max)
    // werewolf:property=track.background-color
    val trackBackgroundColor = t.colorBackgroundTrack
    // werewolf:property=track.border-radius
    val trackBorderRadius = t.radiusFull
    // werewolf:property=track.border-width
    val trackBorderWidth = t.borderWidth
    // werewolf:property=track.height
    val trackHeight = t.spacingMd
    // werewolf:property=track.inset-shadow
    val trackInsetShadow = t.shadowInset
    // werewolf:property=range.background-color
    val rangeBackgroundColor = t.colorAccentDeep
    // werewolf:property=range.border-radius
    val rangeBorderRadius = t.radiusFull
    // werewolf:property=range.color
    val rangeColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=indicator.color
    val indicatorColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=indicator.gap
    val indicatorGap = t.spacingXs
    // werewolf:property=indicator.height
    val indicatorHeight = t.spacingXs + t.spacing2xs
    // werewolf:property=indicator.width
    val indicatorWidth = t.borderWidth
    // werewolf:property=thumb.background-color
    val thumbBackgroundColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=default
        t.colorBackgroundKnob
    }
    // werewolf:property=thumb.border-color
    val thumbBorderColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=default
        t.colorBorderControl
    }
    // werewolf:property=thumb.border-radius
    val thumbBorderRadius = t.radiusFull
    // werewolf:property=thumb.border-width
    val thumbBorderWidth = t.borderWidth
    // werewolf:property=thumb.box-shadow
    val thumbBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=default
        t.shadowMed
    }
    // werewolf:property=thumb.height
    val thumbHeight = t.spacingLg + t.spacingXs
    // werewolf:property=thumb.outline-color
    val thumbOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=thumb.outline-offset
    val thumbOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=thumb.outline-width
    val thumbOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=thumb.width
    val thumbWidth = t.spacingLg + t.spacingXs
    // werewolf:property=grip.border-radius
    val gripBorderRadius = t.radiusFull
    // werewolf:property=grip.color
    val gripColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorTextTertiary
    }
    // werewolf:property=grip.height
    val gripHeight = t.spacingXs + t.spacing2xs
    // werewolf:property=grip.width
    val gripWidth = t.spacingXs + t.spacing2xs
    // werewolf:property=value.background-color
    val valueBackgroundColor = t.colorBackgroundInverse
    // werewolf:property=value.border-radius
    val valueBorderRadius = t.radiusElement
    // werewolf:property=value.border-width
    val valueBorderWidth = t.borderWidth
    // werewolf:property=value.box-shadow
    val valueBoxShadow = t.shadowMed
    // werewolf:property=value.color
    val valueColor = t.colorTextInverse
    // werewolf:property=value.font-family
    val valueFontFamily = t.fontFamilySans
    // werewolf:property=value.font-size
    val valueFontSize = t.fontSizeSm
    // werewolf:property=value.gap
    val valueGap = t.spacingXs
    // werewolf:property=value.padding-block
    val valuePaddingBlock = t.spacingXs
    // werewolf:property=value.padding-inline
    val valuePaddingInline = t.spacingSm
    val bubble = WerewolfSliderBubbleStyle(
        background = valueBackgroundColor,
        foreground = valueColor,
        radius = valueBorderRadius,
        shadow = valueBoxShadow,
        role = WerewolfFontRole.Sans,
        fontSize = valueFontSize,
        horizontalPadding = valuePaddingInline,
        verticalPadding = valuePaddingBlock,
        gap = valueGap,
    )
    val style = WerewolfSliderStyle(
        trackColor = trackBackgroundColor,
        rangeColor = rangeColor ?: rangeBackgroundColor,
        trackHeight = trackHeight,
        trackBorderWidth = trackBorderWidth,
        trackInsetShadow = trackInsetShadow,
        thumbColor = thumbBackgroundColor,
        thumbBorderColor = thumbBorderColor ?: Color.Transparent,
        thumbBorderWidth = thumbBorderWidth,
        thumbRadius = thumbBorderRadius,
        thumbShadow = thumbBoxShadow ?: emptyList(),
        thumbWidth = thumbWidth,
        thumbHeight = thumbHeight,
        focusColor = thumbOutlineColor,
        gripColor = gripColor,
        gripWidth = gripWidth,
        gripHeight = gripHeight,
        tickColor = indicatorColor,
        tickActiveColor = rangeColor ?: rangeBackgroundColor,
        tickWidth = indicatorWidth,
        tickHeight = indicatorHeight,
        tickGap = indicatorGap,
        bubble = bubble,
    )
    WerewolfSliderControl(
        label = label,
        value = resolved,
        lower = min,
        upper = max,
        step = step,
        snaps = variant == WerewolfSliderVariant.Steps,
        haptics = haptics,
        enabled = enabled,
        style = style,
        onFocusChange = { focusVisible = it },
        onChange = { next ->
            if (value == null) current = next
            onValueChange?.invoke(next)
        },
        onCommit = { next -> onValueCommit?.invoke(next) },
        modifier = modifier.werewolfHitArea(),
    )
}
