// Generated file, must not be edited by hand. Source: components/message-actions.spec.json (werewolf-ui 0.1.0-beta.8).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfMenuSection
import dev.werewolfui.runtime.WerewolfMessageActionsDefaults
import dev.werewolfui.runtime.WerewolfMessageActionsHost
import dev.werewolfui.runtime.WerewolfMessageActionsLabels
import dev.werewolfui.runtime.WerewolfMessageActionsStyle
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.werewolfHitArea

@Composable
fun WerewolfMessageActions(
    modifier: Modifier = Modifier,
    onReact: ((String) -> Unit)? = null,
    quickReactions: List<String> = WerewolfMessageActionsDefaults.quickReactions,
    frequentEmoji: List<String>? = null,
    onReply: (() -> Unit)? = null,
    onForward: (() -> Unit)? = null,
    pinned: Boolean = false,
    onPinnedChange: ((Boolean) -> Unit)? = null,
    onSelect: (() -> Unit)? = null,
    sections: List<WerewolfMenuSection> = emptyList(),
    disabled: Boolean = false,
    haptics: Boolean = true,
    onOpenChange: ((Boolean) -> Unit)? = null,
    labels: WerewolfMessageActionsLabels = WerewolfMessageActionsLabels.from(LocalWerewolfStrings.current),
    content: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val style = WerewolfMessageActionsStyle(
        rootFontFamily = t.fontFamilySans,
        rootGap = t.spacing2xs,
        rootRadius = t.radiusElement,
        rootBackgroundColor = t.colorBackgroundRaised,
        rootPadding = t.spacing2xs,
        rootShadow = t.shadowMed,
        rootRingColor = t.colorBorder,
        reactionRadius = t.radiusElement,
        reactionFontSize = t.fontSizeXl,
        reactionHoverOverlay = t.colorOverlayHover,
        reactionPressedOverlay = t.colorOverlayPressed,
        reactionScalePressed = t.scalePressed,
        reactionTransitionDurationMs = t.durationFastMs,
        reactionTransitionEasing = t.easeStandard,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
    )
    WerewolfMessageActionsHost(
        onReact = onReact,
        quickReactions = quickReactions,
        frequentEmoji = frequentEmoji,
        onReply = onReply,
        onForward = onForward,
        pinned = pinned,
        onPinnedChange = onPinnedChange,
        onSelect = onSelect,
        sections = sections,
        labels = labels,
        disabled = disabled,
        haptics = haptics,
        onOpenChange = onOpenChange,
        style = style,
        modifier = modifier.werewolfHitArea(),
        pickerSheet = { pickerOpen, onPickerOpenChange, onPick ->
            WerewolfSheet(
                open = pickerOpen,
                onOpenChange = onPickerOpenChange,
                title = labels.emojiPicker.picker,
            ) {
                WerewolfEmojiPicker(
                    onEmojiSelect = onPick,
                    frequent = frequentEmoji ?: quickReactions,
                    autoFocus = true,
                    labels = labels.emojiPicker,
                )
            }
        },
        content = content,
    )
}
