// Generated file, must not be edited by hand. Source: components/button.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfButtonGroup
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfGroupButtonSize
import dev.werewolfui.runtime.WerewolfGroupButtonVariant
import dev.werewolfui.runtime.WerewolfSpinnerArc
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfButtonGroupFocusBounds
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfGlass
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfSeatBackground
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfButtonShape {
    Default,
    Circle,
}

enum class WerewolfButtonSize {
    Sm,
    Md,
    Lg,
    Xl;

    companion object {
        internal fun fromGroup(value: WerewolfGroupButtonSize): WerewolfButtonSize = when (value) {
            WerewolfGroupButtonSize.Sm -> Sm
            WerewolfGroupButtonSize.Md -> Md
            WerewolfGroupButtonSize.Lg -> Lg
            WerewolfGroupButtonSize.Xl -> Xl
        }
    }
}

enum class WerewolfButtonVariant {
    Solid,
    Secondary,
    Soft,
    Ghost,
    Link,
    Destructive,
    DestructiveSoft,
    Glass;

    companion object {
        internal fun fromGroup(value: WerewolfGroupButtonVariant): WerewolfButtonVariant = when (value) {
            WerewolfGroupButtonVariant.Secondary -> Secondary
            WerewolfGroupButtonVariant.Solid -> Solid
            WerewolfGroupButtonVariant.Soft -> Soft
            WerewolfGroupButtonVariant.Ghost -> Ghost
            WerewolfGroupButtonVariant.Destructive -> Destructive
            WerewolfGroupButtonVariant.DestructiveSoft -> DestructiveSoft
        }
    }
}

@Composable
fun WerewolfButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    fullWidth: Boolean = false,
    loading: Boolean = false,
    loadingText: String = "",
    size: WerewolfButtonSize? = null,
    variant: WerewolfButtonVariant? = null,
    leadingIcon: (@Composable () -> Unit)? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
) {
    WerewolfButton(
        onClick = onClick,
        iconOnly = false,
        accessibilityLabel = "",
        modifier = modifier,
        enabled = enabled,
        fullWidth = fullWidth,
        loading = loading,
        loadingText = loadingText,
        shape = WerewolfButtonShape.Default,
        size = size,
        variant = variant,
        leadingIcon = leadingIcon,
        trailingIcon = trailingIcon,
        label = label,
    )
}

@Composable
fun WerewolfButton(
    onClick: () -> Unit,
    iconOnly: Boolean,
    accessibilityLabel: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    fullWidth: Boolean = false,
    loading: Boolean = false,
    loadingText: String = "",
    shape: WerewolfButtonShape = WerewolfButtonShape.Default,
    size: WerewolfButtonSize? = null,
    variant: WerewolfButtonVariant? = null,
    leadingIcon: (@Composable () -> Unit)? = null,
    trailingIcon: (@Composable () -> Unit)? = null,
    label: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val buttonGroup = LocalWerewolfButtonGroup.current
    val resolvedSize = size ?: buttonGroup?.size?.let { WerewolfButtonSize.fromGroup(it) } ?: WerewolfButtonSize.Md
    val resolvedVariant = variant ?: buttonGroup?.variant?.let { WerewolfButtonVariant.fromGroup(it) } ?: WerewolfButtonVariant.Solid
    @Suppress("NAME_SHADOWING") val size = resolvedSize
    @Suppress("NAME_SHADOWING") val variant = resolvedVariant
    val reduced = rememberReduceMotion()
    val busyLabel = LocalWerewolfStrings.current.busy
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = when (variant) {
        // werewolf:variant=solid
        WerewolfButtonVariant.Solid -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorAccent
        }
        // werewolf:variant=secondary
        WerewolfButtonVariant.Secondary -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorBackgroundSeatTop
        }
        // werewolf:variant=soft
        WerewolfButtonVariant.Soft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorAccentMuted
        }
        // werewolf:variant=ghost
        WerewolfButtonVariant.Ghost -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=link
        WerewolfButtonVariant.Link -> null
        // werewolf:variant=destructive
        WerewolfButtonVariant.Destructive -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorDanger
        }
        // werewolf:variant=destructive-soft
        WerewolfButtonVariant.DestructiveSoft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorBackgroundDanger
        }
        // werewolf:variant=glass
        WerewolfButtonVariant.Glass -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            t.colorBackgroundMaterialChrome
        }
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = when (variant) {
        // werewolf:variant=solid
        WerewolfButtonVariant.Solid -> null
        // werewolf:variant=secondary
        WerewolfButtonVariant.Secondary -> null
        // werewolf:variant=soft
        WerewolfButtonVariant.Soft -> null
        // werewolf:variant=ghost
        WerewolfButtonVariant.Ghost -> null
        // werewolf:variant=link
        WerewolfButtonVariant.Link -> null
        // werewolf:variant=destructive
        WerewolfButtonVariant.Destructive -> null
        // werewolf:variant=destructive-soft
        WerewolfButtonVariant.DestructiveSoft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run null
            }
            // werewolf:state=default
            t.colorBorderDanger
        }
        // werewolf:variant=glass
        WerewolfButtonVariant.Glass -> null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=solid
        WerewolfButtonVariant.Solid -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run null
            }
            // werewolf:state=default
            t.shadowLow
        }
        // werewolf:variant=secondary
        WerewolfButtonVariant.Secondary -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run null
            }
            // werewolf:state=default
            t.shadowSeat
        }
        // werewolf:variant=soft
        WerewolfButtonVariant.Soft -> null
        // werewolf:variant=ghost
        WerewolfButtonVariant.Ghost -> null
        // werewolf:variant=link
        WerewolfButtonVariant.Link -> null
        // werewolf:variant=destructive
        WerewolfButtonVariant.Destructive -> null
        // werewolf:variant=destructive-soft
        WerewolfButtonVariant.DestructiveSoft -> null
        // werewolf:variant=glass
        WerewolfButtonVariant.Glass -> null
    }
    // werewolf:property=root.color
    val rootColor: Color = when (variant) {
        // werewolf:variant=solid
        WerewolfButtonVariant.Solid -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextOnAccent
        }
        // werewolf:variant=secondary
        WerewolfButtonVariant.Secondary -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextPrimary
        }
        // werewolf:variant=soft
        WerewolfButtonVariant.Soft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextOnMuted
        }
        // werewolf:variant=ghost
        WerewolfButtonVariant.Ghost -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorTextPrimary
            }
            // werewolf:state=default
            t.colorTextSecondary
        }
        // werewolf:variant=link
        WerewolfButtonVariant.Link -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextAccent
        }
        // werewolf:variant=destructive
        WerewolfButtonVariant.Destructive -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextOnDanger
        }
        // werewolf:variant=destructive-soft
        WerewolfButtonVariant.DestructiveSoft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextDanger
        }
        // werewolf:variant=glass
        WerewolfButtonVariant.Glass -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=default
            t.colorTextPrimary
        }
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfButtonSize.Sm -> t.fontSizeSm
        // werewolf:size=md
        WerewolfButtonSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfButtonSize.Lg -> t.fontSizeSm
        // werewolf:size=xl
        WerewolfButtonSize.Xl -> t.fontSizeMd
    }
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.gap
    val rootGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfButtonSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfButtonSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfButtonSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfButtonSize.Xl -> t.spacingSm
    }
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfButtonSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfButtonSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfButtonSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfButtonSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=root.outline-color
    val rootOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.outline-offset
    val rootOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.outline-width
    val rootOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.overlay
    val rootOverlay: Color? = when (variant) {
        // werewolf:variant=solid
        WerewolfButtonVariant.Solid -> run {
            // werewolf:state=pressed
            if (pressed) {
                return@run t.colorOverlayPressedOnAccent
            }
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorOverlayHoverOnAccent
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=secondary
        WerewolfButtonVariant.Secondary -> run {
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
        // werewolf:variant=soft
        WerewolfButtonVariant.Soft -> run {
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
        // werewolf:variant=ghost
        WerewolfButtonVariant.Ghost -> run {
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
        // werewolf:variant=link
        WerewolfButtonVariant.Link -> null
        // werewolf:variant=destructive
        WerewolfButtonVariant.Destructive -> run {
            // werewolf:state=pressed
            if (pressed) {
                return@run t.colorOverlayPressedOnDanger
            }
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorOverlayHoverOnDanger
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=destructive-soft
        WerewolfButtonVariant.DestructiveSoft -> run {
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
        // werewolf:variant=glass
        WerewolfButtonVariant.Glass -> run {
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
    }
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfButtonSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfButtonSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfButtonSize.Lg -> t.spacingLg
        // werewolf:size=xl
        WerewolfButtonSize.Xl -> t.spacingXl
    }
    // werewolf:property=root.scale
    val rootScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.transition-duration
    val rootTransitionDuration = t.durationFastMs
    // werewolf:property=root.transition-timing-function
    val rootTransitionTimingFunction = t.easeStandard
    // werewolf:property=icon.color
    val iconColor: Color = when (variant) {
        // werewolf:variant=solid
        WerewolfButtonVariant.Solid -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorIconOnAccent
        }
        // werewolf:variant=secondary
        WerewolfButtonVariant.Secondary -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorIconSecondary
        }
        // werewolf:variant=soft
        WerewolfButtonVariant.Soft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorTextOnMuted
        }
        // werewolf:variant=ghost
        WerewolfButtonVariant.Ghost -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorIconPrimary
            }
            // werewolf:state=default
            t.colorIconSecondary
        }
        // werewolf:variant=link
        WerewolfButtonVariant.Link -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorIconAccent
        }
        // werewolf:variant=destructive
        WerewolfButtonVariant.Destructive -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorIconOnDanger
        }
        // werewolf:variant=destructive-soft
        WerewolfButtonVariant.DestructiveSoft -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorTextDanger
        }
        // werewolf:variant=glass
        WerewolfButtonVariant.Glass -> run {
            // werewolf:state=disabled
            if (!enabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=default
            t.colorIconPrimary
        }
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfButtonSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfButtonSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfButtonSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfButtonSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfButtonSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfButtonSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfButtonSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfButtonSize.Xl -> t.sizeIconLg
    }
    val rootCornerShape = werewolfCornerShape(rootBorderRadius)
    val rootShape = if (iconOnly && shape == WerewolfButtonShape.Circle) CircleShape else rootCornerShape
    val buttonShape = if (buttonGroup?.attached == true) RectangleShape else rootShape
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
    val scale by animateFloatAsState(
        targetValue = if (reduced || rootScale == null) 1f else rootScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    val rootTextStyle = LocalWerewolfFonts.current.textStyle(
        when (rootFontFamily) {
            t.fontFamilySans -> WerewolfFontRole.Sans
            else -> WerewolfFontRole.Mono
        },
        rootFontSize,
        rootFontWeight,
        TextUnit.Unspecified,
    ).let { if (variant == WerewolfButtonVariant.Link) it.copy(textDecoration = TextDecoration.Underline) else it }
    CompositionLocalProvider(
        LocalWerewolfContentColor provides animatedRootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Box(
            modifier = modifier
                .semantics {
                    role = Role.Button
                    if (accessibilityLabel.isNotEmpty()) contentDescription = accessibilityLabel
                    if (loading) stateDescription = busyLabel
                }
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    onClick = { if (!loading) onClick() },
                )
                .hoverable(interactionSource = interactionSource)
                .then(if (buttonGroup?.attached == true) Modifier.werewolfHitArea(horizontal = buttonGroup.isVertical, vertical = !buttonGroup.isVertical) else Modifier.werewolfHitArea())
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .then(if (variant == WerewolfButtonVariant.Link && !iconOnly) Modifier else Modifier.heightIn(min = rootHeight))
                .then(if (iconOnly && variant != WerewolfButtonVariant.Link) Modifier.width(rootHeight) else Modifier)
                .then(if (fullWidth || buttonGroup?.fillsWidth == true || buttonGroup?.isVertical == true) Modifier.fillMaxWidth() else Modifier)
                .werewolfShadow(if (buttonGroup?.attached == true || rootBackgroundColor == t.colorBackgroundMaterialChrome) null else rootBoxShadow, buttonShape)
                .then(if (rootBackgroundColor == t.colorBackgroundMaterialChrome) Modifier.werewolfGlass(buttonShape, animatedRootBackgroundColor, control = true) else Modifier.werewolfSeatBackground(animatedRootBackgroundColor, rootBackgroundColor == t.colorBackgroundSeatTop, t, buttonShape))
                .werewolfInsetShadow(if (buttonGroup?.attached == true) null else rootBoxShadow, buttonShape, rootBorderWidth)
                .border(rootBorderWidth, (if (buttonGroup?.attached == true) Color.Transparent else (if (rootBackgroundColor == t.colorBackgroundMaterialChrome) Color.Transparent else rootBorderColor ?: Color.Transparent)), buttonShape)
                .werewolfOverlay(rootOverlay ?: Color.Transparent, buttonShape, rootOverlay != null)
                .werewolfFocusRing(
                    rootOutlineColor != null && buttonGroup?.attached != true,
                    buttonShape,
                )
                .werewolfButtonGroupFocusBounds(buttonGroup?.attached == true && rootOutlineColor != null)
                .padding(start = if (iconOnly || variant == WerewolfButtonVariant.Link) 0.dp else rootPaddingInline, end = if (iconOnly || variant == WerewolfButtonVariant.Link) 0.dp else rootPaddingInline)
                .then(if (iconOnly || variant == WerewolfButtonVariant.Link) Modifier else Modifier.werewolfVerticalControlPadding()),
            contentAlignment = Alignment.Center,
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (loading && !(iconOnly || (leadingIcon == null && loadingText.isEmpty()))) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                        WerewolfSpinnerArc(size = iconWidth)
                    }
                }
                if ((leadingIcon != null) && !loading) {
                    Box(
                        modifier = Modifier
                            .width(iconWidth)
                            .height(iconHeight),
                        contentAlignment = Alignment.Center,
                    ) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                            leadingIcon()
                        }
                    }
                }
                Box {
                    val labelAlpha by animateFloatAsState(
                        targetValue = if (loading && (loadingText.isNotEmpty() || iconOnly || leadingIcon == null)) 0f else 1f,
                        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
                        label = "labelAlpha",
                    )
                    Box(
                        modifier = Modifier
                            .graphicsLayer { alpha = labelAlpha }
                            .semantics { if (loading && loadingText.isNotEmpty()) hideFromAccessibility() },
                    ) {
                        if (iconOnly) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                                Box(modifier = Modifier.size(width = iconWidth, height = iconHeight), contentAlignment = Alignment.Center) {
                                    label()
                                }
                            }
                        } else {
                            label()
                        }
                    }
                    if (loadingText.isNotEmpty()) {
                        val loadingAlpha by animateFloatAsState(
                            targetValue = if (loading) 1f else 0f,
                            animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
                            label = "loadingAlpha",
                        )
                        WerewolfText(
                            text = loadingText,
                            modifier = Modifier
                                .graphicsLayer { alpha = loadingAlpha }
                                .semantics { if (!loading) hideFromAccessibility() },
                        )
                    }
                }
                if (trailingIcon != null) {
                    Box(
                        modifier = Modifier
                            .width(iconWidth)
                            .height(iconHeight),
                        contentAlignment = Alignment.Center,
                    ) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                            trailingIcon()
                        }
                    }
                }
            }
            if (loading && (iconOnly || (leadingIcon == null && loadingText.isEmpty()))) {
                CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                    WerewolfSpinnerArc(size = iconWidth)
                }
            }
        }
    }
}
