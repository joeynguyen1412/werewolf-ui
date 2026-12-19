// Generated file, must not be edited by hand. Source: components/tabs.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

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
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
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
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfEqualRow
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

enum class WerewolfTabsSize {
    Sm,
    Md,
    Lg,
    Xl,
}

enum class WerewolfTabsVariant {
    Underline,
    Segmented,
}

internal class WerewolfTabsSelection(
    val value: String?,
    val onValueChange: (String) -> Unit,
    val enabled: Boolean,
    val fullWidth: Boolean,
    val size: WerewolfTabsSize,
    val variant: WerewolfTabsVariant,
    val markSlide: WerewolfMarkSlide?,
    val markOffsetY: Dp = 0.dp,
)

internal val LocalWerewolfTabs = staticCompositionLocalOf { WerewolfTabsSelection(null, {}, true, false, WerewolfTabsSize.Md, WerewolfTabsVariant.Underline, null) }

@Composable
fun WerewolfTabs(
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    fullWidth: Boolean = false,
    size: WerewolfTabsSize = WerewolfTabsSize.Md,
    variant: WerewolfTabsVariant = WerewolfTabsVariant.Underline,
    list: @Composable () -> Unit,
    content: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.gap
    val rootGap = t.spacingLg
    // werewolf:property=list.background-color
    val listBackgroundColor: Color? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.colorBackgroundSunken
    }
    // werewolf:property=list.border-bottom-width
    val listBorderBottomWidth: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> t.borderWidth
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> null
    }
    // werewolf:property=list.border-color
    val listBorderColor = t.colorBorder
    // werewolf:property=list.border-radius
    val listBorderRadius: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.radiusElement
    }
    // werewolf:property=list.border-width
    val listBorderWidth: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.borderWidth
    }
    // werewolf:property=list.gap
    val listGap: Dp = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> t.spacingXs
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.spacing2xs
    }
    // werewolf:property=list.height
    val listHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfTabsSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=list.inset-shadow
    val listInsetShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.shadowInset
    }
    // werewolf:property=list.padding
    val listPadding: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.spacing2xs
    }
    // werewolf:property=list.padding-bottom
    val listPaddingBottom: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> t.spacingXs
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> null
    }
    val listShape = werewolfCornerShape(listBorderRadius ?: 0.dp)
    CompositionLocalProvider(LocalWerewolfTabs provides WerewolfTabsSelection(value, onValueChange, enabled, fullWidth, size, variant, rememberWerewolfMarkSlide(), if (listBorderBottomWidth != null) (listPaddingBottom ?: 0.dp) else 0.dp)) {
        Column(
            modifier = modifier
                .selectableGroup(),
            verticalArrangement = Arrangement.spacedBy(rootGap, Alignment.CenterVertically),
            horizontalAlignment = Alignment.Start,
        ) {
            if (fullWidth) {
                WerewolfEqualRow(
                    modifier = Modifier
                        .heightIn(min = listHeight)
                        .background(listBackgroundColor ?: Color.Transparent, listShape)
                        .werewolfInsetShadow(listInsetShadow, listShape, (listBorderWidth ?: 0.dp))
                        .drawBehind {
                            val edge = (listBorderBottomWidth ?: 0.dp).toPx()
                            if (edge > 0f) drawRect(color = listBorderColor, topLeft = Offset(0f, this.size.height - edge), size = Size(this.size.width, edge))
                        }
                        .then(if (listBorderWidth != null) Modifier.border(listBorderWidth, listBorderColor, listShape) else Modifier)
                        .padding(listPadding ?: 0.dp)
                        .padding(bottom = listPaddingBottom ?: 0.dp)
                        .fillMaxWidth(),
                    spacing = listGap,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    list()
                }
            } else {
                Row(
                    modifier = Modifier
                        .heightIn(min = listHeight)
                        .background(listBackgroundColor ?: Color.Transparent, listShape)
                        .werewolfInsetShadow(listInsetShadow, listShape, (listBorderWidth ?: 0.dp))
                        .drawBehind {
                            val edge = (listBorderBottomWidth ?: 0.dp).toPx()
                            if (edge > 0f) drawRect(color = listBorderColor, topLeft = Offset(0f, this.size.height - edge), size = Size(this.size.width, edge))
                        }
                        .then(if (listBorderWidth != null) Modifier.border(listBorderWidth, listBorderColor, listShape) else Modifier)
                        .padding(listPadding ?: 0.dp)
                        .padding(bottom = listPaddingBottom ?: 0.dp),
                    horizontalArrangement = Arrangement.spacedBy(listGap, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    list()
                }
            }
            content()
        }
    }
}

@Composable
fun WerewolfTabs(
    defaultValue: String? = null,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    fullWidth: Boolean = false,
    size: WerewolfTabsSize = WerewolfTabsSize.Md,
    variant: WerewolfTabsVariant = WerewolfTabsVariant.Underline,
    list: @Composable () -> Unit,
    content: @Composable () -> Unit,
) {
    var value by remember { mutableStateOf(defaultValue) }
    WerewolfTabs(
        value = value,
        onValueChange = { value = it },
        modifier = modifier,
        enabled = enabled,
        fullWidth = fullWidth,
        size = size,
        variant = variant,
        list = list,
        content = content,
    )
}

@Composable
fun WerewolfTabsTrigger(
    value: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    icon: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val group = LocalWerewolfTabs.current
    val checked = group.value == value
    val isEnabled = enabled && group.enabled
    val fullWidth = group.fullWidth
    val size = group.size
    val variant = group.variant
    val selected = checked
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=root.gap
    val rootGap = t.spacingLg
    // werewolf:property=mark.background-color
    val markBackgroundColor: Color? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.colorAccent
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.colorBackgroundSeatTop
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=mark.border-radius
    val markBorderRadius: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> t.radiusElement - t.spacing2xs
    }
    // werewolf:property=mark.box-shadow
    val markBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> null
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.shadowSeat
            }
            // werewolf:state=default
            null
        }
    }
    // werewolf:property=mark.height
    val markHeight: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> t.spacing2xs
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> null
    }
    // werewolf:property=trigger.border-radius
    val triggerBorderRadius: Dp? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> t.radiusElement
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> null
    }
    // werewolf:property=trigger.color
    val triggerColor: Color = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> run {
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run t.colorTextDisabled
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.colorTextPrimary
            }
            // werewolf:state=default
            t.colorTextSecondary
        }
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> run {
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
    }
    // werewolf:property=trigger.font-family
    val triggerFontFamily = t.fontFamilySans
    // werewolf:property=trigger.font-size
    val triggerFontSize: TextUnit = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> t.fontSizeSm
        // werewolf:size=md
        WerewolfTabsSize.Md -> t.fontSizeSm
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> t.fontSizeSm
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> t.fontSizeMd
    }
    // werewolf:property=trigger.font-weight
    val triggerFontWeight = t.fontWeightMedium
    // werewolf:property=trigger.gap
    val triggerGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfTabsSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> t.spacingSm
    }
    // werewolf:property=trigger.height
    val triggerHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> when (variant) {
            // werewolf:variant=underline
            WerewolfTabsVariant.Underline -> t.sizeElementSm - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            WerewolfTabsVariant.Segmented -> t.sizeElementSm - t.spacing2xs * 2 - t.borderWidth * 2
        }
        // werewolf:size=md
        WerewolfTabsSize.Md -> when (variant) {
            // werewolf:variant=underline
            WerewolfTabsVariant.Underline -> t.sizeElementMd - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            WerewolfTabsVariant.Segmented -> t.sizeElementMd - t.spacing2xs * 2 - t.borderWidth * 2
        }
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> when (variant) {
            // werewolf:variant=underline
            WerewolfTabsVariant.Underline -> t.sizeElementLg - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            WerewolfTabsVariant.Segmented -> t.sizeElementLg - t.spacing2xs * 2 - t.borderWidth * 2
        }
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> when (variant) {
            // werewolf:variant=underline
            WerewolfTabsVariant.Underline -> t.sizeElementXl - t.spacingXs - t.borderWidth
            // werewolf:variant=segmented
            WerewolfTabsVariant.Segmented -> t.sizeElementXl - t.spacing2xs * 2 - t.borderWidth * 2
        }
    }
    // werewolf:property=trigger.outline-color
    val triggerOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.outline-offset
    val triggerOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.outline-width
    val triggerOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.overlay
    val triggerOverlay: Color? = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> run {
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
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> null
    }
    // werewolf:property=trigger.padding-inline
    val triggerPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> t.spacingSm
        // werewolf:size=md
        WerewolfTabsSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> t.spacingLg
    }
    // werewolf:property=trigger.scale
    val triggerScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.transition-duration
    val triggerTransitionDuration = t.durationFastMs
    // werewolf:property=trigger.transition-timing-function
    val triggerTransitionTimingFunction = t.easeStandard
    // werewolf:property=icon.color
    val iconColor: Color = when (variant) {
        // werewolf:variant=underline
        WerewolfTabsVariant.Underline -> run {
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.colorIconPrimary
            }
            // werewolf:state=default
            t.colorIconSecondary
        }
        // werewolf:variant=segmented
        WerewolfTabsVariant.Segmented -> run {
            // werewolf:state=disabled
            if (!isEnabled) {
                return@run t.colorIconDisabled
            }
            // werewolf:state=hover
            if (hovered) {
                return@run t.colorIconPrimary
            }
            // werewolf:state=selected
            if (selected) {
                return@run t.colorIconPrimary
            }
            // werewolf:state=default
            t.colorIconSecondary
        }
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfTabsSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfTabsSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfTabsSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfTabsSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfTabsSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=indicator.transition-duration
    val indicatorTransitionDuration = t.durationSeatMs
    // werewolf:property=indicator.transition-timing-function
    val indicatorTransitionTimingFunction = t.easeSeat
    val markShape = werewolfCornerShape(markBorderRadius ?: 0.dp)
    val triggerShape = werewolfCornerShape(triggerBorderRadius ?: 0.dp)
    val scale by animateFloatAsState(
        targetValue = if (reduced || triggerScale == null) 1f else triggerScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = triggerTransitionDuration, easing = triggerTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides triggerColor) {
        Box(
            modifier = modifier
                .zIndex(if (checked) 0f else 1f)
                .werewolfMarkBounds(group.markSlide, value)
                .selectable(
                    selected = checked,
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = isEnabled,
                    role = Role.Tab,
                    onClick = { group.onValueChange(value) },
                )
                .hoverable(interactionSource = interactionSource),
            contentAlignment = Alignment.BottomCenter,
        ) {
            if (selected) {
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .werewolfSlidingMark(group.markSlide, value, if (reduced) null else indicatorTransitionDuration, indicatorTransitionTimingFunction.toCubicBezierEasing())
                        .then(if (markHeight != null) Modifier.wrapContentHeight(Alignment.Bottom).height(markHeight) else Modifier)
                        .then(if (markHeight != null) Modifier.offset(y = group.markOffsetY) else Modifier)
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
                    .heightIn(min = triggerHeight)
                    .werewolfOverlay(triggerOverlay ?: Color.Transparent, triggerShape, triggerOverlay != null)
                    .werewolfFocusRing(
                        triggerOutlineColor != null,
                        triggerShape,
                    )
                    .padding(start = triggerPaddingInline, end = triggerPaddingInline)
                    .werewolfVerticalControlPadding()
                    .then(if (fullWidth) Modifier.fillMaxWidth() else Modifier),
                horizontalArrangement = Arrangement.spacedBy(triggerGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CompositionLocalProvider(LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(fontFamily = LocalWerewolfFonts.current.resolve(when (triggerFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = triggerFontSize, fontWeight = werewolfFontWeight(triggerFontWeight))) {
                    if (icon != null) {
                        Box(
                            modifier = Modifier
                                .width(iconWidth)
                                .height(iconHeight),
                            contentAlignment = Alignment.Center,
                        ) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                                icon()
                            }
                        }
                    }
                    label?.invoke()
                }
            }
        }
    }
}
