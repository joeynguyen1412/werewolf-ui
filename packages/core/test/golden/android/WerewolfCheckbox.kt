// Generated file, must not be edited by hand. Source: components/checkbox.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.triStateToggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfLineHeightSp
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer


@Composable
fun WerewolfCheckbox(
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    indeterminate: Boolean = false,
    invalid: Boolean = false,
    required: Boolean = false,
    description: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=row.gap
    val rowGap = t.spacingSm
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=indeterminate+disabled
        if (indeterminate && !enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorBackgroundDisabled
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.colorAccent
        }
        // werewolf:state=indeterminate+pressed
        if (indeterminate && pressed) {
            return@run t.colorAccent
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.colorAccent
        }
        // werewolf:state=indeterminate+hover
        if (indeterminate && hovered) {
            return@run t.colorAccent
        }
        // werewolf:state=checked
        if (checked) {
            return@run t.colorAccent
        }
        // werewolf:state=indeterminate
        if (indeterminate) {
            return@run t.colorAccent
        }
        // werewolf:state=default
        t.colorBackgroundSunken
    }
    // werewolf:property=root.border-color
    val rootBorderColor: Color? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run null
        }
        // werewolf:state=indeterminate+disabled
        if (indeterminate && !enabled) {
            return@run null
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run null
        }
        // werewolf:state=indeterminate+pressed
        if (indeterminate && pressed) {
            return@run null
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run null
        }
        // werewolf:state=indeterminate+hover
        if (indeterminate && hovered) {
            return@run null
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorBorderStrong
        }
        // werewolf:state=checked
        if (checked) {
            return@run null
        }
        // werewolf:state=indeterminate
        if (indeterminate) {
            return@run null
        }
        // werewolf:state=default
        t.colorBorderControl
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius = t.radiusInner
    // werewolf:property=root.border-width
    val rootBorderWidth = t.borderWidth
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run null
        }
        // werewolf:state=indeterminate+disabled
        if (indeterminate && !enabled) {
            return@run null
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=indeterminate+pressed
        if (indeterminate && pressed) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=indeterminate+hover
        if (indeterminate && hovered) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=checked
        if (checked) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=indeterminate
        if (indeterminate) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=root.height
    val rootHeight = t.spacingLg + t.spacingXs
    // werewolf:property=root.inset-shadow
    val rootInsetShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run null
        }
        // werewolf:state=indeterminate+disabled
        if (indeterminate && !enabled) {
            return@run null
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run null
        }
        // werewolf:state=indeterminate+pressed
        if (indeterminate && pressed) {
            return@run null
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run null
        }
        // werewolf:state=indeterminate+hover
        if (indeterminate && hovered) {
            return@run null
        }
        // werewolf:state=checked
        if (checked) {
            return@run null
        }
        // werewolf:state=indeterminate
        if (indeterminate) {
            return@run null
        }
        // werewolf:state=default
        t.shadowInset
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
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.colorOverlayPressedOnAccent
        }
        // werewolf:state=indeterminate+pressed
        if (indeterminate && pressed) {
            return@run t.colorOverlayPressedOnAccent
        }
        // werewolf:state=checked+hover
        if (checked && hovered) {
            return@run t.colorOverlayHoverOnAccent
        }
        // werewolf:state=indeterminate+hover
        if (indeterminate && hovered) {
            return@run t.colorOverlayHoverOnAccent
        }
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
    // werewolf:property=root.scale
    val rootScale: Float? = run {
        // werewolf:state=checked+pressed
        if (checked && pressed) {
            return@run t.scalePressed
        }
        // werewolf:state=indeterminate+pressed
        if (indeterminate && pressed) {
            return@run t.scalePressed
        }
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
    // werewolf:property=root.width
    val rootWidth = t.spacingLg + t.spacingXs
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=indeterminate+disabled
        if (indeterminate && !enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconOnAccent
    }
    // werewolf:property=icon.height
    val iconHeight = t.sizeIconMd
    // werewolf:property=icon.width
    val iconWidth = t.sizeIconMd
    // werewolf:property=text.gap
    val textGap = t.spacingXs
    // werewolf:property=label.color
    val labelColor: Color = run {
        // werewolf:state=checked+disabled
        if (checked && !enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=indeterminate+disabled
        if (indeterminate && !enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=disabled
        if (!enabled) {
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
    val rootShape = werewolfCornerShape(rootBorderRadius)
    val animatedRootBackgroundColor by animateColorAsState(
        targetValue = rootBackgroundColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "rootBackgroundColor",
    )
    val animatedIconColor by animateColorAsState(
        targetValue = iconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "iconColor",
    )
    val animatedLabelColor by animateColorAsState(
        targetValue = labelColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "labelColor",
    )
    val animatedDescriptionColor by animateColorAsState(
        targetValue = descriptionColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "descriptionColor",
    )
    val scale by animateFloatAsState(
        targetValue = if (reduced || rootScale == null) 1f else rootScale,
        animationSpec = if (reduced) snap() else tween(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction.toCubicBezierEasing()),
        label = "scale",
    )
    Row(
        modifier = modifier
            .triStateToggleable(
                state = if (indeterminate) ToggleableState.Indeterminate else if (checked) ToggleableState.On else ToggleableState.Off,
                interactionSource = interactionSource,
                indication = null,
                enabled = enabled,
                role = Role.Checkbox,
                onClick = { onCheckedChange(indeterminate || !checked) },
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
                .width(rootWidth)
                .height(rootHeight)
                .then(if (rootWidth == null) Modifier.fillMaxWidth() else Modifier)
                .werewolfShadow(rootBoxShadow, rootShape)
                .background(animatedRootBackgroundColor, rootShape)
                .werewolfInsetShadow(rootBoxShadow, rootShape, rootBorderWidth)
                .werewolfInsetShadow(rootInsetShadow, rootShape, rootBorderWidth)
                .border(rootBorderWidth, rootBorderColor ?: Color.Transparent, rootShape)
                .werewolfOverlay(rootOverlay ?: Color.Transparent, rootShape, rootOverlay != null)
                .werewolfFocusRing(
                    rootOutlineColor != null,
                    rootShape,
                ),
            contentAlignment = Alignment.Center,
        ) {
            if (checked && !indeterminate) {
                Image(
                    imageVector = LocalWerewolfIcons.current.check,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(animatedIconColor),
                    modifier = Modifier.size(width = iconWidth, height = iconHeight),
                )
            }
            if (indeterminate) {
                Image(
                    imageVector = LocalWerewolfIcons.current.minus,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(animatedIconColor),
                    modifier = Modifier.size(width = iconWidth, height = iconHeight),
                )
            }
        }
        if (label != null) {
            Column(
                verticalArrangement = Arrangement.spacedBy(textGap, Alignment.Top),
                horizontalAlignment = Alignment.Start,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedLabelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize, lineHeight = werewolfLineHeightSp(labelFontSize, t), lineHeightStyle = LineHeightStyle(alignment = LineHeightStyle.Alignment.Center, trim = LineHeightStyle.Trim.None), fontWeight = werewolfFontWeight(labelFontWeight)),
                    LocalWerewolfContentColor provides animatedLabelColor,
                ) {
                    label?.invoke()
                }
                if (description != null) {
                    CompositionLocalProvider(
                        LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedDescriptionColor, fontFamily = LocalWerewolfFonts.current.resolve(when (descriptionFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = descriptionFontSize),
                        LocalWerewolfContentColor provides animatedDescriptionColor,
                    ) {
                        description?.invoke()
                    }
                }
            }
        }
    }
}

@Composable
fun WerewolfCheckbox(
    defaultChecked: Boolean = false,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    indeterminate: Boolean = false,
    invalid: Boolean = false,
    required: Boolean = false,
    description: (@Composable () -> Unit)? = null,
    label: (@Composable () -> Unit)? = null,
) {
    var checked by remember { mutableStateOf(defaultChecked) }
    var mixed by remember { mutableStateOf(indeterminate) }
    WerewolfCheckbox(
        checked = checked,
        onCheckedChange = { mixed = false; checked = it },
        modifier = modifier,
        enabled = enabled,
        indeterminate = mixed,
        invalid = invalid,
        required = required,
        description = description,
        label = label,
    )
}
