// Generated file, must not be edited by hand. Source: components/toggle-group.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfMarkSlide
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.rememberWerewolfMarkSlide
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfMarkBounds
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfSeatBackground
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfSlidingMark
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfToggleGroupOrientation {
    Horizontal,
    Vertical,
}

enum class WerewolfToggleGroupSize {
    Sm,
    Md,
    Lg,
    Xl,
}

enum class WerewolfToggleGroupVariant {
    Default,
    Outline,
}

internal class WerewolfToggleGroupSelection(
    val value: String?,
    val onValueChange: (String) -> Unit,
    val enabled: Boolean,
    val size: WerewolfToggleGroupSize,
    val variant: WerewolfToggleGroupVariant,
    val markSlide: WerewolfMarkSlide?,
)

internal val LocalWerewolfToggleGroup = staticCompositionLocalOf { WerewolfToggleGroupSelection(null, {}, true, WerewolfToggleGroupSize.Md, WerewolfToggleGroupVariant.Default, null) }

@Composable
fun WerewolfToggleGroup(
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    orientation: WerewolfToggleGroupOrientation = WerewolfToggleGroupOrientation.Horizontal,
    size: WerewolfToggleGroupSize = WerewolfToggleGroupSize.Md,
    variant: WerewolfToggleGroupVariant = WerewolfToggleGroupVariant.Default,
    items: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=wrapper.gap
    val wrapperGap = t.spacingXs
    CompositionLocalProvider(LocalWerewolfToggleGroup provides WerewolfToggleGroupSelection(value, { onValueChange(if (it == value) "" else it) }, enabled, size, variant, rememberWerewolfMarkSlide())) {
        Column(
            modifier = modifier
                .selectableGroup(),
            verticalArrangement = Arrangement.spacedBy(wrapperGap, Alignment.CenterVertically),
            horizontalAlignment = Alignment.Start,
        ) {
            if (orientation == WerewolfToggleGroupOrientation.Horizontal) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(wrapperGap, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    items()
                }
            }
            if (orientation == WerewolfToggleGroupOrientation.Vertical) {
                Column(
                    verticalArrangement = Arrangement.spacedBy(wrapperGap, Alignment.CenterVertically),
                    horizontalAlignment = Alignment.Start,
                ) {
                    items()
                }
            }
        }
    }
}

@Composable
fun WerewolfToggleGroup(
    defaultValue: String? = null,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    orientation: WerewolfToggleGroupOrientation = WerewolfToggleGroupOrientation.Horizontal,
    size: WerewolfToggleGroupSize = WerewolfToggleGroupSize.Md,
    variant: WerewolfToggleGroupVariant = WerewolfToggleGroupVariant.Default,
    items: @Composable () -> Unit,
) {
    var value by remember { mutableStateOf(defaultValue) }
    WerewolfToggleGroup(
        value = value,
        onValueChange = { value = it.ifEmpty { null } },
        modifier = modifier,
        enabled = enabled,
        orientation = orientation,
        size = size,
        variant = variant,
        items = items,
    )
}

@Composable
fun WerewolfToggleGroupItem(
    value: String,
    modifier: Modifier = Modifier,
    accessibilityLabel: String = "",
    enabled: Boolean = true,
    iconOnly: Boolean = false,
    size: WerewolfToggleGroupSize? = null,
    variant: WerewolfToggleGroupVariant? = null,
    icon: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val group = LocalWerewolfToggleGroup.current
    val checked = group.value == value
    val isEnabled = enabled && group.enabled
    val size = size ?: group.size
    val variant = variant ?: group.variant
    val selected = checked
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfToggleGroupVariant.Default -> run {
            // werewolf:state=selected+disabled
            if (selected && !isEnabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=outline
        WerewolfToggleGroupVariant.Outline -> run {
            // werewolf:state=selected+disabled
            if (selected && !isEnabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run t.colorBackgroundDisabled
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.colorBackgroundSeatTop
            }
            // werewolf:state=default
            t.colorBackgroundSurface
        }
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfToggleGroupVariant.Default -> null
        // werewolf:variant=outline
        WerewolfToggleGroupVariant.Outline -> run {
            // werewolf:state=selected+disabled
            if (selected && !isEnabled) {
                return@run null
            }
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run null
            }
            // werewolf:state=selected
            if (selected) {
                return@run null
            }
            // werewolf:state=default
            t.colorBorder
        }
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusElement
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=default
        WerewolfToggleGroupVariant.Default -> null
        // werewolf:variant=outline
        WerewolfToggleGroupVariant.Outline -> run {
            // werewolf:state=selected+disabled
            if (selected && !isEnabled) {
                return@run null
            }
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run null
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.shadowSeat
            }
            // werewolf:state=default
            t.shadowPanel
        }
    }
    // werewolf:property=root.color
    val rootColor: Color = run {
        // werewolf:state=selected+disabled
        if (selected && !isEnabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorTextPrimary
        }
        // werewolf:state=selected
        if (selected) {
            return@run t.colorTextPrimary
        }
        // werewolf:state=default
        t.colorTextSecondary
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.font-size
    val rootFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfToggleGroupSize.Sm -> t.fontSizeSm
        // werewolf:size=md
        WerewolfToggleGroupSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfToggleGroupSize.Lg -> t.fontSizeSm
        // werewolf:size=xl
        WerewolfToggleGroupSize.Xl -> t.fontSizeMd
    }
    // werewolf:property=root.font-weight
    val rootFontWeight = t.fontWeightMedium
    // werewolf:property=root.gap
    val rootGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfToggleGroupSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfToggleGroupSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfToggleGroupSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfToggleGroupSize.Xl -> t.spacingSm
    }
    // werewolf:property=root.height
    val rootHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfToggleGroupSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfToggleGroupSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfToggleGroupSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfToggleGroupSize.Xl -> t.sizeElementXl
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
    val rootOverlay: Color? = run {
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
    // werewolf:property=root.padding-inline
    val rootPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfToggleGroupSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfToggleGroupSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfToggleGroupSize.Lg -> t.spacingLg
        // werewolf:size=xl
        WerewolfToggleGroupSize.Xl -> t.spacingXl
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
    // werewolf:property=mark.background-color
    val markBackgroundColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfToggleGroupVariant.Default -> run {
            // werewolf:state=selected+disabled
            if (selected && !isEnabled) {
                return@run null
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.colorBackgroundSeatTop
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=outline
        WerewolfToggleGroupVariant.Outline -> null
    }
    // werewolf:property=mark.border-radius
    val markBorderRadius = t.radiusElement
    // werewolf:property=mark.box-shadow
    val markBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=default
        WerewolfToggleGroupVariant.Default -> run {
            // werewolf:state=selected+disabled
            if (selected && !isEnabled) {
                return@run null
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.shadowSeat
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=outline
        WerewolfToggleGroupVariant.Outline -> null
    }
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=selected+disabled
        if (selected && !isEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=selected
        if (selected) {
            return@run t.colorIconAccent
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfToggleGroupSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfToggleGroupSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfToggleGroupSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfToggleGroupSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfToggleGroupSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfToggleGroupSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfToggleGroupSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfToggleGroupSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=indicator.border-radius
    val indicatorBorderRadius = t.radiusElement
    // werewolf:property=indicator.transition-duration
    val indicatorTransitionDuration = t.durationSeatMs
    // werewolf:property=indicator.transition-timing-function
    val indicatorTransitionTimingFunction = t.easeSeat
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val markShape = werewolfCornerShape(markBorderRadius)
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
    val animatedMarkBackgroundColor by animateColorAsState(
        targetValue = markBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "markBackgroundColor",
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
    )
    CompositionLocalProvider(
        LocalWerewolfContentColor provides animatedRootColor,
        LocalWerewolfTextStyle provides rootTextStyle,
    ) {
        Box(
            modifier = modifier
                .semantics { if (accessibilityLabel.isNotEmpty()) contentDescription = accessibilityLabel }
                .zIndex(if (checked) 0f else 1f)
                .werewolfMarkBounds(group.markSlide, value)
                .selectable(
                    selected = checked,
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = isEnabled,
                    role = Role.RadioButton,
                    onClick = { group.onValueChange(value) },
                )
                .hoverable(interactionSource = interactionSource),
            contentAlignment = Alignment.Center,
        ) {
            if (selected) {
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .werewolfSlidingMark(group.markSlide, value, if (reduced) null else indicatorTransitionDuration, indicatorTransitionTimingFunction.toCubicBezierEasing())
                        .werewolfShadow(markBoxShadow, markShape)
                        .werewolfSeatBackground(markBackgroundColor ?: Color.Transparent, markBackgroundColor == t.colorBackgroundSeatTop, t, markShape)
                        .werewolfInsetShadow(markBoxShadow, markShape),
                )
            }
            Row(
                modifier = Modifier
                    .graphicsLayer {
                        scaleX = scale
                        scaleY = scale
                    }
                    .heightIn(min = rootHeight)
                    .then(if (iconOnly) Modifier.width(rootHeight) else Modifier)
                    .werewolfShadow(rootBoxShadow, rootShape)
                    .werewolfSeatBackground(animatedRootBackgroundColor, rootBackgroundColor == t.colorBackgroundSeatTop, t, rootShape)
                    .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                    .border(rootBorderWidth, rootBorderColor ?: Color.Transparent, rootShape)
                    .werewolfOverlay(rootOverlay ?: Color.Transparent, rootShape, rootOverlay != null)
                    .werewolfFocusRing(
                        rootOutlineColor != null,
                        rootShape,
                    )
                    .padding(start = if (iconOnly) 0.dp else rootPaddingInline, end = if (iconOnly) 0.dp else rootPaddingInline)
                    .then(if (iconOnly) Modifier else Modifier.werewolfVerticalControlPadding()),
                horizontalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CompositionLocalProvider(LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = rootFontSize, fontWeight = werewolfFontWeight(rootFontWeight))) {
                    if (icon != null) {
                        Box(
                            modifier = Modifier
                                .width(iconWidth)
                                .height(iconHeight),
                            contentAlignment = Alignment.Center,
                        ) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                                icon()
                            }
                        }
                    }
                    if (iconOnly) {
                        CompositionLocalProvider(LocalWerewolfContentColor provides animatedIconColor) {
                            Box(modifier = Modifier.size(width = iconWidth, height = iconHeight), contentAlignment = Alignment.Center) {
                                label?.invoke()
                            }
                        }
                    } else {
                        label?.invoke()
                    }
                }
            }
        }
    }
}
