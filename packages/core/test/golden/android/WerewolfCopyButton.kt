// Generated file, must not be edited by hand. Source: components/copy-button.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfCopyButtonHost
import dev.werewolfui.runtime.WerewolfCopyButtonStyle
import dev.werewolfui.runtime.rememberReduceMotion

enum class WerewolfCopyButtonVariant {
    Ghost,
    Secondary,
    Soft,
}

enum class WerewolfCopyButtonSize {
    Sm,
    Md,
    Lg,
    Xl,
}

@Composable
fun WerewolfCopyButton(
    value: String,
    modifier: Modifier = Modifier,
    label: String? = null,
    copiedLabel: String? = null,
    variant: WerewolfCopyButtonVariant = WerewolfCopyButtonVariant.Ghost,
    size: WerewolfCopyButtonSize = WerewolfCopyButtonSize.Md,
    iconOnly: Boolean = true,
    timeout: Int = 2000,
    enabled: Boolean = true,
    onCopy: ((String) -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    rememberReduceMotion()
    t.fontFamilySans.let {}
    val height = when (size) {
        WerewolfCopyButtonSize.Sm -> t.sizeElementSm
        WerewolfCopyButtonSize.Md -> t.sizeElementMd
        WerewolfCopyButtonSize.Lg -> t.sizeElementLg
        WerewolfCopyButtonSize.Xl -> t.sizeElementXl
    }
    val paddingInline = when (size) {
        WerewolfCopyButtonSize.Sm -> t.spacingMd
        WerewolfCopyButtonSize.Md -> t.spacingMd
        WerewolfCopyButtonSize.Lg -> t.spacingLg
        WerewolfCopyButtonSize.Xl -> t.spacingXl
    }
    val gap = when (size) {
        WerewolfCopyButtonSize.Sm -> t.spacingXs
        WerewolfCopyButtonSize.Md -> t.spacingSm
        WerewolfCopyButtonSize.Lg -> t.spacingSm
        WerewolfCopyButtonSize.Xl -> t.spacingSm
    }
    val fontSize = when (size) {
        WerewolfCopyButtonSize.Sm -> t.fontSizeSm
        WerewolfCopyButtonSize.Md -> t.fontSizeSm
        WerewolfCopyButtonSize.Lg -> t.fontSizeSm
        WerewolfCopyButtonSize.Xl -> t.fontSizeMd
    }
    val iconWidth = when (size) {
        WerewolfCopyButtonSize.Sm -> t.sizeIconMd
        WerewolfCopyButtonSize.Md -> t.sizeIconMd
        WerewolfCopyButtonSize.Lg -> t.sizeIconMd
        WerewolfCopyButtonSize.Xl -> t.sizeIconLg
    }
    val iconHeight = when (size) {
        WerewolfCopyButtonSize.Sm -> t.sizeIconMd
        WerewolfCopyButtonSize.Md -> t.sizeIconMd
        WerewolfCopyButtonSize.Lg -> t.sizeIconMd
        WerewolfCopyButtonSize.Xl -> t.sizeIconLg
    }
    val backgroundColor = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> Color.Transparent
        WerewolfCopyButtonVariant.Secondary -> t.colorBackgroundSeatTop
        WerewolfCopyButtonVariant.Soft -> t.colorAccentMuted
    }
    val shadow = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> null
        WerewolfCopyButtonVariant.Secondary -> t.shadowSeat
        WerewolfCopyButtonVariant.Soft -> null
    }
    val textColor = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> t.colorTextSecondary
        WerewolfCopyButtonVariant.Secondary -> t.colorTextPrimary
        WerewolfCopyButtonVariant.Soft -> t.colorTextOnMuted
    }
    val hoverTextColor = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> t.colorTextPrimary
        WerewolfCopyButtonVariant.Secondary -> t.colorTextPrimary
        WerewolfCopyButtonVariant.Soft -> t.colorTextOnMuted
    }
    val iconColor = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> t.colorIconSecondary
        WerewolfCopyButtonVariant.Secondary -> t.colorIconSecondary
        WerewolfCopyButtonVariant.Soft -> t.colorTextOnMuted
    }
    val hoverIconColor = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> t.colorIconPrimary
        WerewolfCopyButtonVariant.Secondary -> t.colorIconSecondary
        WerewolfCopyButtonVariant.Soft -> t.colorTextOnMuted
    }
    val hoverOverlay = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> t.colorOverlayHover
        WerewolfCopyButtonVariant.Secondary -> t.colorOverlayHover
        WerewolfCopyButtonVariant.Soft -> t.colorOverlayHover
    }
    val pressedOverlay = when (variant) {
        WerewolfCopyButtonVariant.Ghost -> t.colorOverlayPressed
        WerewolfCopyButtonVariant.Secondary -> t.colorOverlayPressed
        WerewolfCopyButtonVariant.Soft -> t.colorOverlayPressed
    }
    val style = WerewolfCopyButtonStyle(
        borderRadius = t.radiusElement,
        borderWidth = t.borderWidth,
        fontSize = fontSize,
        fontWeight = t.fontWeightMedium,
        height = height,
        paddingInline = paddingInline,
        gap = gap,
        iconWidth = iconWidth,
        iconHeight = iconHeight,
        backgroundColor = backgroundColor,
        isSeated = variant == WerewolfCopyButtonVariant.Secondary,
        shadow = shadow,
        textColor = textColor,
        hoverTextColor = hoverTextColor,
        iconColor = iconColor,
        hoverIconColor = hoverIconColor,
        successColor = t.colorTextSuccess,
        disabledBackgroundColor = t.colorBackgroundDisabled,
        disabledTextColor = t.colorTextDisabled,
        disabledIconColor = t.colorIconDisabled,
        hoverOverlay = hoverOverlay,
        pressedOverlay = pressedOverlay,
        scalePressed = t.scalePressed,
        transitionDurationMs = t.durationFastMs,
        transitionEasing = t.easeStandard,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
    )
    WerewolfCopyButtonHost(
        value = value,
        label = label,
        copiedLabel = copiedLabel,
        iconOnly = iconOnly,
        timeout = timeout,
        enabled = enabled,
        onCopy = onCopy,
        style = style,
        modifier = modifier,
    )
}
