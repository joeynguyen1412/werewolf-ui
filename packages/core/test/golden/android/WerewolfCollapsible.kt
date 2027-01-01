// Generated file, must not be edited by hand. Source: components/collapsible.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfCollapsibleHost
import dev.werewolfui.runtime.WerewolfCollapsibleStyle
import dev.werewolfui.runtime.rememberReduceMotion

@Composable
fun WerewolfCollapsible(
    open: Boolean,
    onOpenChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    trigger: @Composable (Boolean) -> Unit,
    content: @Composable () -> Unit,
) {
    WerewolfCollapsibleHost(
        open = open,
        defaultOpen = open,
        onOpenChange = onOpenChange,
        enabled = enabled,
        style = collapsibleStyle(),
        modifier = modifier,
        trigger = trigger,
        content = content,
    )
}

@Composable
fun WerewolfCollapsible(
    defaultOpen: Boolean = false,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    onOpenChange: ((Boolean) -> Unit)? = null,
    trigger: @Composable (Boolean) -> Unit,
    content: @Composable () -> Unit,
) {
    WerewolfCollapsibleHost(
        open = null,
        defaultOpen = defaultOpen,
        onOpenChange = onOpenChange,
        enabled = enabled,
        style = collapsibleStyle(),
        modifier = modifier,
        trigger = trigger,
        content = content,
    )
}

@Composable
private fun collapsibleStyle(): WerewolfCollapsibleStyle {
    val t = LocalWerewolf.current
    rememberReduceMotion()
    t.fontFamilySans.let {}
    val style = WerewolfCollapsibleStyle(
        triggerMinHeight = t.sizeElementSm,
        triggerPaddingInline = t.spacingSm,
        triggerPaddingBlock = t.spacingXs,
        triggerGap = t.spacingXs,
        triggerRadius = t.radiusElement,
        triggerFontSize = t.fontSizeSm,
        triggerFontWeight = t.fontWeightMedium,
        triggerColor = t.colorTextPrimary,
        triggerDisabledColor = t.colorTextDisabled,
        triggerHoverOverlay = t.colorOverlayHover,
        triggerPressedOverlay = t.colorOverlayPressed,
        triggerScalePressed = t.scalePressed,
        triggerTransitionDurationMs = t.durationFastMs,
        triggerTransitionEasing = t.easeStandard,
        iconColor = t.colorIconSecondary,
        iconDisabledColor = t.colorIconDisabled,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
        contentFontSize = t.fontSizeSm,
        contentColor = t.colorTextSecondary,
        contentTransitionDurationMs = t.durationMediumMs,
        contentTransitionEasing = t.easeEnter,
        bodyPaddingBlock = t.spacingSm,
    )
    return style
}
