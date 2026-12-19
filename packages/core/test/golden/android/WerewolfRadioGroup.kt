// Generated file, must not be edited by hand. Source: components/radio-group.spec.json (werewolf-ui 0.0.0-test).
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfRadioGroupOrientation {
    Vertical,
    Horizontal,
}

internal class WerewolfRadioGroupSelection(
    val value: String?,
    val onValueChange: (String) -> Unit,
    val enabled: Boolean,
)

internal val LocalWerewolfRadioGroup = staticCompositionLocalOf { WerewolfRadioGroupSelection(null, {}, true) }

@Composable
fun WerewolfRadioGroup(
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    orientation: WerewolfRadioGroupOrientation = WerewolfRadioGroupOrientation.Vertical,
    items: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    // werewolf:property=root.column-gap
    val rootColumnGap: Dp? = when (orientation) {
        // werewolf:orientation=vertical
        WerewolfRadioGroupOrientation.Vertical -> null
        // werewolf:orientation=horizontal
        WerewolfRadioGroupOrientation.Horizontal -> t.spacingLg
    }
    // werewolf:property=root.gap
    val rootGap: Dp? = when (orientation) {
        // werewolf:orientation=vertical
        WerewolfRadioGroupOrientation.Vertical -> t.spacingMd
        // werewolf:orientation=horizontal
        WerewolfRadioGroupOrientation.Horizontal -> null
    }
    CompositionLocalProvider(LocalWerewolfRadioGroup provides WerewolfRadioGroupSelection(value, onValueChange, enabled)) {
        Column(
            modifier = modifier
                .selectableGroup(),
            verticalArrangement = Arrangement.spacedBy((rootGap ?: 0.dp), Alignment.CenterVertically),
            horizontalAlignment = Alignment.Start,
        ) {
            if (orientation == WerewolfRadioGroupOrientation.Vertical) {
                Column(
                    verticalArrangement = Arrangement.spacedBy((rootGap ?: 0.dp), Alignment.CenterVertically),
                    horizontalAlignment = Alignment.Start,
                ) {
                    items()
                }
            }
            if (orientation == WerewolfRadioGroupOrientation.Horizontal) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy((rootColumnGap ?: 0.dp), Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.Top,
                ) {
                    items()
                }
            }
        }
    }
}

@Composable
fun WerewolfRadioGroup(
    defaultValue: String? = null,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    orientation: WerewolfRadioGroupOrientation = WerewolfRadioGroupOrientation.Vertical,
    items: @Composable () -> Unit,
) {
    var value by remember { mutableStateOf(defaultValue) }
    WerewolfRadioGroup(
        value = value,
        onValueChange = { value = it },
        modifier = modifier,
        enabled = enabled,
        orientation = orientation,
        items = items,
    )
}

@Composable
fun WerewolfRadioGroupItem(
    value: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    description: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
    val group = LocalWerewolfRadioGroup.current
    val checked = group.value == value
    val isEnabled = enabled && group.enabled
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=row.gap
    val rowGap = t.spacingSm
    // werewolf:property=item.background-color
    val itemBackgroundColor: Color? = run {
        // werewolf:state=checked+disabled
        if (checked && !isEnabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.border-color
    val itemBorderColor: Color? = run {
        // werewolf:state=checked+disabled
        if (checked && !isEnabled) {
            return@run null
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run null
        }
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=default
        t.colorBorderControl
    }
    // werewolf:property=item.border-radius
    val itemBorderRadius = t.radiusFull
    // werewolf:property=item.border-width
    val itemBorderWidth = t.borderWidth
    // werewolf:property=item.color
    val itemColor: Color? = run {
        // werewolf:state=checked+disabled
        if (checked && !isEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.height
    val itemHeight = t.spacingXl
    // werewolf:property=item.outline-color
    val itemOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.outline-offset
    val itemOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.outline-width
    val itemOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.overlay
    val itemOverlay: Color? = run {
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
    // werewolf:property=item.scale
    val itemScale: Float? = run {
        // werewolf:state=pressed
        if (pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.transition-duration
    val itemTransitionDuration = t.durationFastMs
    // werewolf:property=item.transition-timing-function
    val itemTransitionTimingFunction = t.easeStandard
    // werewolf:property=item.width
    val itemWidth = t.spacingXl
    // werewolf:property=indicator.background-color
    val indicatorBackgroundColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !isEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorAccentHot
    }
    // werewolf:property=indicator.border-radius
    val indicatorBorderRadius = t.radiusFull
    // werewolf:property=indicator.box-shadow
    val indicatorBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=checked+disabled
        if (checked && !isEnabled) {
            return@run null
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run null
        }
        // werewolf:state=default
        t.shadowGlowAccent
    }
    // werewolf:property=indicator.height
    val indicatorHeight = t.spacingSm + t.spacing2xs
    // werewolf:property=indicator.transition-duration
    val indicatorTransitionDuration = t.durationTactileMs
    // werewolf:property=indicator.transition-timing-function
    val indicatorTransitionTimingFunction = t.easeTactile
    // werewolf:property=indicator.width
    val indicatorWidth = t.spacingSm + t.spacing2xs
    // werewolf:property=text.gap
    val textGap = t.spacingXs
    // werewolf:property=label.color
    val labelColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !isEnabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=disabled
        if (!isEnabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeSm
    // werewolf:property=label.font-weight
    val labelFontWeight = t.fontWeightMedium
    // werewolf:property=description.color
    val descriptionColor = t.colorTextSecondary
    // werewolf:property=description.font-family
    val descriptionFontFamily = t.fontFamilySans
    // werewolf:property=description.font-size
    val descriptionFontSize = t.fontSizeSm
    val itemShape = CircleShape
    val indicatorShape = CircleShape
    val scale by animateFloatAsState(
        targetValue = if (reduced || itemScale == null) 1f else itemScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = itemTransitionDuration, easing = itemTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    Row(
        modifier = modifier
            .selectable(
                selected = checked,
                interactionSource = interactionSource,
                indication = null,
                enabled = isEnabled,
                role = Role.RadioButton,
                onClick = { group.onValueChange(value) },
            )
            .hoverable(interactionSource = interactionSource)
            .werewolfHitArea(),
        horizontalArrangement = Arrangement.spacedBy(rowGap, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.Top,
    ) {
        Box(
            modifier = Modifier
                .graphicsLayer {
                    scaleX = scale
                    scaleY = scale
                }
                .width(itemWidth)
                .height(itemHeight)
                .then(if (itemWidth == null) Modifier.fillMaxWidth() else Modifier)
                .background(itemBackgroundColor ?: Color.Transparent, itemShape)
                .border(itemBorderWidth, itemBorderColor ?: Color.Transparent, itemShape)
                .werewolfOverlay(itemOverlay ?: Color.Transparent, itemShape, itemOverlay != null)
                .werewolfFocusRing(
                    itemOutlineColor != null,
                    itemShape,
                ),
            contentAlignment = Alignment.Center,
        ) {
            CompositionLocalProvider(LocalWerewolfContentColor provides (itemColor ?: Color.Transparent)) {
                if (checked) {
                    Box(
                        modifier = Modifier
                            .width(indicatorWidth)
                            .height(indicatorHeight)
                            .werewolfShadow(indicatorBoxShadow, indicatorShape)
                            .background(indicatorBackgroundColor, indicatorShape),
                    )
                }
            }
        }
        if (label != null) {
            Column(
                verticalArrangement = Arrangement.spacedBy(textGap, Alignment.Top),
                horizontalAlignment = Alignment.Start,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = labelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize, fontWeight = werewolfFontWeight(labelFontWeight)),
                    LocalWerewolfContentColor provides labelColor,
                ) {
                    label?.invoke()
                }
                if (description != null) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = descriptionColor, fontFamily = LocalWerewolfFonts.current.resolve(when (descriptionFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = descriptionFontSize),
                        LocalWerewolfContentColor provides descriptionColor,
                    ) {
                        description?.invoke()
                    }
                }
            }
        }
    }
}
