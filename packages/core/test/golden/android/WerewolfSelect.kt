// Generated file, must not be edited by hand. Source: components/select.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.text.BasicText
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBorder
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfInvalid
import dev.werewolfui.runtime.werewolfRing
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.runtime.werewolfVerticalControlPadding
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfSelectSize {
    Sm,
    Md,
    Lg,
    Xl,
}

data class WerewolfSelectOption(
    val value: String,
    val label: String,
)

enum class WerewolfSelectSheetSize {
    Sm,
    Md,
    Lg,
}

@Composable
fun WerewolfSelect(
    options: List<WerewolfSelectOption>,
    sheetTitle: String,
    modifier: Modifier = Modifier,
    value: String = "",
    onValueChange: (String) -> Unit = {},
    enabled: Boolean = true,
    placeholder: String = "",
    leadingIcon: (@Composable () -> Unit)? = null,
    invalid: Boolean = false,
    size: WerewolfSelectSize = WerewolfSelectSize.Md,
    sheetSize: WerewolfSelectSheetSize = WerewolfSelectSheetSize.Sm,
    open: Boolean? = null,
    defaultOpen: Boolean = false,
    onOpenChange: ((Boolean) -> Unit)? = null,
) {
    var storedOpen by remember { mutableStateOf(defaultOpen) }
    val isOpen = (open ?: storedOpen) && enabled
    fun setOpen(next: Boolean) {
        if (!enabled && next) return
        storedOpen = next
        onOpenChange?.invoke(next)
    }
    val picked = options.firstOrNull { it.value == value }
    WerewolfSelectTrigger(
        valueText = picked?.label ?: placeholder,
        onClick = { setOpen(true) },
        modifier = modifier,
        enabled = enabled,
        invalid = invalid,
        placeholder = picked == null,
        size = size,
        leadingIcon = leadingIcon,
    )
    WerewolfSheet(
        open = isOpen,
        onOpenChange = { setOpen(it) },
        title = sheetTitle,
        size = when (sheetSize) {
            WerewolfSelectSheetSize.Sm -> WerewolfSheetSize.Sm
            WerewolfSelectSheetSize.Md -> WerewolfSheetSize.Md
            WerewolfSelectSheetSize.Lg -> WerewolfSheetSize.Lg
        },
    ) {
        WerewolfList(label = sheetTitle, variant = WerewolfListVariant.Grouped) {
            options.forEach { option ->
                WerewolfListItem(
                    title = { WerewolfText(option.label) },
                    onClick = {
                        onValueChange(option.value)
                        setOpen(false)
                    },
                    selected = option.value == value,
                    trailing = if (option.value == value) ({ WerewolfSelectIndicator() }) else null,
                )
            }
        }
    }
}

@Composable
private fun WerewolfSelectTrigger(
    onClick: () -> Unit,
    valueText: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    placeholder: Boolean = false,
    size: WerewolfSelectSize = WerewolfSelectSize.Md,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=trigger.background-color
    val triggerBackgroundColor: Color? = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run null
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBackgroundRaised
        }
        // werewolf:state=default
        t.colorBackgroundWell
    }
    // werewolf:property=trigger.border-color
    val triggerBorderColor: Color = run {
        // werewolf:state=invalid
        if (invalid) {
            return@run t.colorBorderDanger
        }
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=hover
        if (hovered) {
            return@run t.colorBorderControl
        }
        // werewolf:state=default
        t.colorBorderStrong
    }
    // werewolf:property=trigger.border-radius
    val triggerBorderRadius = t.radiusElement
    // werewolf:property=trigger.border-width
    val triggerBorderWidth = t.borderWidth
    // werewolf:property=trigger.box-shadow
    val triggerBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.color
    val triggerColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=placeholder
        if (placeholder) {
            return@run t.colorTextSecondary
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=trigger.font-family
    val triggerFontFamily = t.fontFamilySans
    // werewolf:property=trigger.font-size
    val triggerFontSize = t.fontSizeInput
    // werewolf:property=trigger.gap
    val triggerGap = t.spacingSm
    // werewolf:property=trigger.height
    val triggerHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSelectSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfSelectSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfSelectSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfSelectSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=trigger.padding-inline
    val triggerPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSelectSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfSelectSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfSelectSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfSelectSize.Xl -> t.spacingLg
    }
    // werewolf:property=trigger.ring-color
    val triggerRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.ring-width
    val triggerRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=trigger.transition-duration
    val triggerTransitionDuration = t.durationFastMs
    // werewolf:property=trigger.transition-timing-function
    val triggerTransitionTimingFunction = t.easeStandard
    // werewolf:property=leadingIcon.color
    val leadingIconColor = t.colorIconSecondary
    // werewolf:property=leadingIcon.height
    val leadingIconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSelectSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfSelectSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfSelectSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfSelectSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=leadingIcon.width
    val leadingIconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSelectSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfSelectSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfSelectSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfSelectSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=icon.height
    val iconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSelectSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfSelectSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfSelectSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfSelectSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=icon.width
    val iconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfSelectSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfSelectSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfSelectSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfSelectSize.Xl -> t.sizeIconLg
    }
    val triggerShape = werewolfCornerShape(triggerBorderRadius)
    val animatedTriggerBackgroundColor by animateColorAsState(
        targetValue = triggerBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = triggerTransitionDuration, easing = triggerTransitionTimingFunction.toCubicBezierEasing()),
        label = "triggerBackgroundColor",
    )
    val animatedTriggerColor by animateColorAsState(
        targetValue = triggerColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = triggerTransitionDuration, easing = triggerTransitionTimingFunction.toCubicBezierEasing()),
        label = "triggerColor",
    )
    val animatedLeadingIconColor by animateColorAsState(
        targetValue = leadingIconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = triggerTransitionDuration, easing = triggerTransitionTimingFunction.toCubicBezierEasing()),
        label = "leadingIconColor",
    )
    val animatedIconColor by animateColorAsState(
        targetValue = iconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = triggerTransitionDuration, easing = triggerTransitionTimingFunction.toCubicBezierEasing()),
        label = "iconColor",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides animatedTriggerColor) {
        Row(
            modifier = modifier
                .semantics { role = Role.DropdownList }
                .clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    onClick = onClick,
                )
                .hoverable(interactionSource = interactionSource)
                .werewolfHitArea()
                .heightIn(min = triggerHeight)
                .werewolfShadow(triggerBoxShadow, triggerShape)
                .background(animatedTriggerBackgroundColor, triggerShape)
                .werewolfInsetShadow(triggerBoxShadow, triggerShape, triggerBorderWidth)
                .werewolfBorder(triggerBorderWidth, triggerBorderColor, triggerShape, dashed = !enabled)
                .werewolfRing(
                    triggerRingColor,
                    triggerRingWidth,
                    triggerShape,
                )
                .padding(start = triggerPaddingInline, end = triggerPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.spacedBy(triggerGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leadingIcon != null) {
                Box(
                    modifier = Modifier
                        .width(leadingIconWidth)
                        .height(leadingIconHeight),
                ) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides animatedLeadingIconColor) {
                        leadingIcon()
                    }
                }
            }
            BasicText(
                text = valueText,
                style = LocalWerewolfTextStyle.current.copy(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (triggerFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = triggerFontSize,
                ),
            )
            Spacer(Modifier.weight(1f))
            Image(
                imageVector = LocalWerewolfIcons.current.chevronDown,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedIconColor),
                modifier = Modifier.size(width = iconWidth, height = iconHeight),
            )
        }
    }
}

@Composable
private fun WerewolfSelectIndicator(
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    // werewolf:property=indicator.color
    val indicatorColor = t.colorIconPrimary
    // werewolf:property=indicator.height
    val indicatorHeight = t.sizeIconMd
    // werewolf:property=indicator.width
    val indicatorWidth = t.sizeIconMd
    CompositionLocalProvider(LocalWerewolfContentColor provides indicatorColor) {
        Box(
            modifier = modifier,
            contentAlignment = Alignment.Center,
        ) {
            Image(
                imageVector = LocalWerewolfIcons.current.check,
                contentDescription = null,
                colorFilter = ColorFilter.tint(indicatorColor),
                modifier = Modifier.size(width = indicatorWidth, height = indicatorHeight),
            )
        }
    }
}
