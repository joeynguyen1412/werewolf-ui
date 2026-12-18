// Generated file, must not be edited by hand. Source: components/calendar.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfCalendarGrid
import dev.werewolfui.runtime.WerewolfCalendarStyle
import dev.werewolfui.runtime.WerewolfControlLatch
import dev.werewolfui.runtime.WerewolfDatePickerValue
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.werewolfHitArea

enum class WerewolfCalendarMode {
    Single,
    Range,
}

@Composable
fun WerewolfCalendar(
    modifier: Modifier = Modifier,
    mode: WerewolfCalendarMode = WerewolfCalendarMode.Single,
    value: WerewolfDatePickerValue? = null,
    defaultValue: WerewolfDatePickerValue? = null,
    onValueChange: ((WerewolfDatePickerValue?) -> Unit)? = null,
    minDate: String? = null,
    maxDate: String? = null,
    weekStartsOn: Int? = null,
    enabled: Boolean = true,
    rangeStartLabel: String = LocalWerewolfStrings.current.rangeStart,
    rangeEndLabel: String = LocalWerewolfStrings.current.rangeEnd,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    var current by remember { mutableStateOf(defaultValue) }
    val latch = remember { WerewolfControlLatch() }
    val style = WerewolfCalendarStyle(
        rootFontFamily = t.fontFamilySans,
        rootColor = t.colorTextPrimary,
        rootPadding = t.spacingMd,
        labelFontSize = t.fontSizeSm,
        labelFontWeight = t.fontWeightMedium,
        labelHeight = t.sizeElementMd,
        headFontSize = t.fontSizeXs,
        headFontWeight = t.fontWeightMedium,
        headColor = t.colorTextSecondary,
        itemHeight = t.sizeElementMd,
        itemBorderWidth = t.borderWidth,
        itemRadius = t.radiusElement,
        itemFontSize = t.fontSizeSm,
        itemFontWeight = t.fontWeightMedium,
        itemHoverOverlay = t.colorOverlayHover,
        itemPressedOverlay = t.colorOverlayPressed,
        itemDisabledColor = t.colorTextDisabled,
        selectedBackgroundColor = t.colorAccent,
        selectedColor = t.colorTextOnAccent,
        iconColor = t.colorIconSecondary,
        rangeBackgroundColor = t.colorAccentMuted,
        rangeColor = t.colorTextOnMuted,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
        itemTransitionDurationMs = t.durationFastMs,
        itemTransitionEasing = t.easeStandard,
        itemScalePressed = t.scalePressed,
    )
    WerewolfCalendarGrid(
        isRange = mode == WerewolfCalendarMode.Range,
        value = if (latch.see(value != null)) value else current,
        minDate = minDate,
        maxDate = maxDate,
        weekStartsOn = weekStartsOn,
        rangeStartLabel = rangeStartLabel,
        rangeEndLabel = rangeEndLabel,
        enabled = enabled,
        style = style,
        onChange = { next ->
            if (!latch.see(value != null)) current = next
            onValueChange?.invoke(next)
        },
        modifier = modifier.werewolfHitArea(),
    )
}
