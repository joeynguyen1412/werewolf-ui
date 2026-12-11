// Generated file, must not be edited by hand. Source: components/emoji-picker.spec.json (werewolf-ui 0.1.0-beta.9).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfEmojiCategory
import dev.werewolfui.runtime.WerewolfEmojiData
import dev.werewolfui.runtime.WerewolfEmojiPickerLabels
import dev.werewolfui.runtime.WerewolfEmojiPickerStyle
import dev.werewolfui.runtime.WerewolfEmojiPickerView
import dev.werewolfui.runtime.rememberReduceMotion

@Composable
fun WerewolfEmojiPicker(
    modifier: Modifier = Modifier,
    onEmojiSelect: ((String) -> Unit)? = null,
    frequent: List<String> = emptyList(),
    categories: List<WerewolfEmojiCategory> = WerewolfEmojiData.categories,
    columns: Int = 8,
    autoFocus: Boolean = false,
    enabled: Boolean = true,
    labels: WerewolfEmojiPickerLabels = WerewolfEmojiPickerLabels.from(LocalWerewolfStrings.current),
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val style = WerewolfEmojiPickerStyle(
        rootFontFamily = t.fontFamilySans,
        rootGap = t.spacingSm,
        navGap = t.spacing2xs,
        categoryRadius = t.radiusElement,
        categoryColor = t.colorIconSecondary,
        categoryCurrentBackgroundColor = t.colorAccentMuted,
        categoryCurrentColor = t.colorIconAccent,
        categoryHoverOverlay = t.colorOverlayHover,
        categoryPressedOverlay = t.colorOverlayPressed,
        viewportRadius = t.radiusContainer,
        sectionGap = t.spacingXs,
        sectionPaddingBottom = t.spacingSm,
        headingFontSize = t.fontSizeXs,
        headingFontWeight = t.fontWeightMedium,
        headingColor = t.colorTextSecondary,
        itemRadius = t.radiusElement,
        itemFontSize = t.fontSizeXl,
        itemHoverOverlay = t.colorOverlayHover,
        itemPressedOverlay = t.colorOverlayPressed,
        itemScalePressed = t.scalePressed,
        itemTransitionDurationMs = t.durationFastMs,
        itemTransitionEasing = t.easeStandard,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
        emptyFontSize = t.fontSizeSm,
        emptyColor = t.colorTextSecondary,
    )
    WerewolfEmojiPickerView(
        frequent = frequent,
        categories = categories,
        columns = columns,
        autoFocus = autoFocus,
        labels = labels,
        enabled = enabled,
        style = style,
        onEmojiSelect = onEmojiSelect,
        modifier = modifier,
    )
}
