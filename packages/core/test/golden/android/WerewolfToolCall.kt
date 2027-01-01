// Generated file, must not be edited by hand. Source: components/tool-call.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfToolCallHost
import dev.werewolfui.runtime.WerewolfToolCallKind
import dev.werewolfui.runtime.WerewolfToolCallLabels
import dev.werewolfui.runtime.WerewolfToolCallStyle

enum class WerewolfToolCallStatus {
    Running,
    Success,
    Error,
}

@Composable
fun WerewolfToolCall(
    title: String,
    modifier: Modifier = Modifier,
    tool: String? = null,
    status: WerewolfToolCallStatus = WerewolfToolCallStatus.Success,
    duration: String? = null,
    input: String? = null,
    output: String? = null,
    open: Boolean? = null,
    defaultOpen: Boolean = false,
    onOpenChange: ((Boolean) -> Unit)? = null,
    labels: WerewolfToolCallLabels? = null,
    content: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val strings = LocalWerewolfStrings.current
    t.fontFamilySans.let {}
    t.fontFamilyMono.let {}
    val kind = when (status) {
        WerewolfToolCallStatus.Running -> WerewolfToolCallKind.Running
        WerewolfToolCallStatus.Success -> WerewolfToolCallKind.Success
        WerewolfToolCallStatus.Error -> WerewolfToolCallKind.Error
    }
    val statusColor = when (status) {
        WerewolfToolCallStatus.Running -> t.colorIconSecondary
        WerewolfToolCallStatus.Success -> t.colorTextSuccess
        WerewolfToolCallStatus.Error -> t.colorTextDanger
    }
    val outputPayloadBorderColor = when (status) {
        WerewolfToolCallStatus.Running -> t.colorBorder
        WerewolfToolCallStatus.Success -> t.colorBorder
        WerewolfToolCallStatus.Error -> t.colorBorderDanger
    }
    val outputPayloadBackgroundColor = when (status) {
        WerewolfToolCallStatus.Running -> t.colorBackgroundPage
        WerewolfToolCallStatus.Success -> t.colorBackgroundPage
        WerewolfToolCallStatus.Error -> t.colorBackgroundDanger
    }
    val outputPayloadTextColor = when (status) {
        WerewolfToolCallStatus.Running -> t.colorTextSecondary
        WerewolfToolCallStatus.Success -> t.colorTextSecondary
        WerewolfToolCallStatus.Error -> t.colorTextDanger
    }
    val style = WerewolfToolCallStyle(
        rootBackgroundColor = t.colorBackgroundSunken,
        rootBorderColor = t.colorBorder,
        rootBorderWidth = t.borderWidth,
        rootRadius = t.radiusContainer,
        rootTextColor = t.colorTextPrimary,
        headerMinHeight = t.sizeElementMd,
        headerPaddingInline = t.spacingMd,
        headerPaddingBlock = t.spacingSm,
        headerGap = t.spacingSm,
        headerRadius = t.radiusContainer,
        headerHoverOverlay = t.colorOverlayHover,
        headerPressedOverlay = t.colorOverlayPressed,
        headerTransitionDurationMs = t.durationFastMs,
        headerTransitionEasing = t.easeStandard,
        statusColor = statusColor,
        titleFontSize = t.fontSizeSm,
        titleFontWeight = t.fontWeightMedium,
        titleColor = t.colorTextPrimary,
        toolFontSize = t.fontSizeXs,
        toolColor = t.colorTextTertiary,
        durationFontSize = t.fontSizeXs,
        durationColor = t.colorTextTertiary,
        chevronColor = t.colorIconSecondary,
        chevronTransitionDurationMs = t.durationMediumMs,
        chevronTransitionEasing = t.easeStandard,
        contentFontSize = t.fontSizeSm,
        contentColor = t.colorTextSecondary,
        contentTransitionDurationMs = t.durationMediumMs,
        contentTransitionEasing = t.easeEnter,
        bodyPadding = t.spacingMd,
        bodyGap = t.spacingSm,
        bodyBorderTopWidth = t.borderWidth,
        bodyBorderColor = t.colorBorder,
        labelFontSize = t.fontSizeXs,
        labelFontWeight = t.fontWeightMedium,
        labelColor = t.colorTextSecondary,
        payloadRadius = t.radiusInner,
        payloadBorderWidth = t.borderWidth,
        payloadBorderColor = t.colorBorder,
        payloadBackgroundColor = t.colorBackgroundPage,
        payloadPaddingInline = t.spacingSm,
        payloadPaddingBlock = t.spacingXs,
        payloadFontSize = t.fontSizeXs,
        payloadTextColor = t.colorTextSecondary,
        outputPayloadBorderColor = outputPayloadBorderColor,
        outputPayloadBackgroundColor = outputPayloadBackgroundColor,
        outputPayloadTextColor = outputPayloadTextColor,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
    )
    WerewolfToolCallHost(
        title = title,
        tool = tool,
        kind = kind,
        duration = duration,
        input = input,
        output = output,
        open = open,
        defaultOpen = defaultOpen,
        onOpenChange = onOpenChange,
        labels = labels ?: WerewolfToolCallLabels.from(strings),
        style = style,
        modifier = modifier,
        content = content,
    )
}
