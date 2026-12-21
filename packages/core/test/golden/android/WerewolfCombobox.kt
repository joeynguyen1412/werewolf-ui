// Generated file, must not be edited by hand. Source: components/combobox.spec.json (werewolf-ui 0.0.0-test).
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
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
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

enum class WerewolfComboboxSize {
    Sm,
    Md,
    Lg,
    Xl,
}

data class WerewolfComboboxOption(
    val value: String,
    val label: String,
    val disabled: Boolean = false,
)

enum class WerewolfComboboxSheetSize {
    Sm,
    Md,
    Lg,
}

@Composable
fun WerewolfCombobox(
    options: List<WerewolfComboboxOption>,
    sheetTitle: String,
    emptyText: String,
    modifier: Modifier = Modifier,
    value: String = "",
    onValueChange: (String) -> Unit = {},
    query: String? = null,
    onQueryChange: ((String) -> Unit)? = null,
    enabled: Boolean = true,
    placeholder: String = "",
    leadingIcon: (@Composable () -> Unit)? = null,
    invalid: Boolean = false,
    size: WerewolfComboboxSize = WerewolfComboboxSize.Md,
    sheetSize: WerewolfComboboxSheetSize = WerewolfComboboxSheetSize.Lg,
    open: Boolean? = null,
    defaultOpen: Boolean = false,
    onOpenChange: ((Boolean) -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    var storedOpen by remember { mutableStateOf(defaultOpen) }
    var storedQuery by remember { mutableStateOf("") }
    val activeQuery = query ?: storedQuery
    fun setQuery(next: String) {
        storedQuery = next
        onQueryChange?.invoke(next)
    }
    val isOpen = (open ?: storedOpen) && enabled
    fun setOpen(next: Boolean) {
        if (!enabled && next) return
        storedOpen = next
        if (!next) storedQuery = ""
        onOpenChange?.invoke(next)
    }
    val picked = options.firstOrNull { it.value == value }
    val filteredOptions = if (onQueryChange != null || activeQuery.isEmpty()) options else options.filter { it.label.contains(activeQuery, ignoreCase = true) }
    WerewolfComboboxTrigger(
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
            WerewolfComboboxSheetSize.Sm -> WerewolfSheetSize.Sm
            WerewolfComboboxSheetSize.Md -> WerewolfSheetSize.Md
            WerewolfComboboxSheetSize.Lg -> WerewolfSheetSize.Lg
        },
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(t.spacingMd)) {
            WerewolfInput(
                onValueChange = { setQuery(it) },
                placeholder = placeholder,
                value = activeQuery,
                clearable = true,
                onClear = { setQuery("") },
            )
            if (filteredOptions.isEmpty()) {
                WerewolfEmptyState(
                    title = { WerewolfText(emptyText) },
                    modifier = Modifier.fillMaxWidth(),
                )
            } else {
            WerewolfList(label = sheetTitle, variant = WerewolfListVariant.Grouped) {
                filteredOptions.forEach { option ->
                    WerewolfListItem(
                        title = { WerewolfText(option.label) },
                        onClick = {
                            onValueChange(option.value)
                            setOpen(false)
                        },
                        selected = option.value == value,
                        enabled = !option.disabled,
                        trailing = if (option.value == value) ({ WerewolfComboboxIndicator() }) else null,
                    )
                }
            }
            }
        }
    }
}

@Composable
private fun WerewolfComboboxTrigger(
    onClick: () -> Unit,
    valueText: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    invalid: Boolean = false,
    placeholder: Boolean = false,
    size: WerewolfComboboxSize = WerewolfComboboxSize.Md,
    leadingIcon: (@Composable () -> Unit)? = null,
) {
    @Suppress("NAME_SHADOWING") val modifier = modifier.werewolfInvalid(invalid)
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=group.background-color
    val groupBackgroundColor: Color? = run {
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
    // werewolf:property=group.border-color
    val groupBorderColor: Color = run {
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
    // werewolf:property=group.border-radius
    val groupBorderRadius = t.radiusElement
    // werewolf:property=group.border-width
    val groupBorderWidth = t.borderWidth
    // werewolf:property=group.box-shadow
    val groupBoxShadow: List<WerewolfShadowLayer>? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.shadowGlowAccent
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.color
    val groupColor: Color = run {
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
    // werewolf:property=group.font-family
    val groupFontFamily = t.fontFamilySans
    // werewolf:property=group.font-size
    val groupFontSize = t.fontSizeInput
    // werewolf:property=group.gap
    val groupGap: Dp = when (size) {
        // werewolf:size=sm
        WerewolfComboboxSize.Sm -> t.spacingXs
        // werewolf:size=md
        WerewolfComboboxSize.Md -> t.spacingSm
        // werewolf:size=lg
        WerewolfComboboxSize.Lg -> t.spacingSm
        // werewolf:size=xl
        WerewolfComboboxSize.Xl -> t.spacingSm
    }
    // werewolf:property=group.height
    val groupHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfComboboxSize.Sm -> t.sizeElementSm
        // werewolf:size=md
        WerewolfComboboxSize.Md -> t.sizeElementMd
        // werewolf:size=lg
        WerewolfComboboxSize.Lg -> t.sizeElementLg
        // werewolf:size=xl
        WerewolfComboboxSize.Xl -> t.sizeElementXl
    }
    // werewolf:property=group.padding-inline
    val groupPaddingInline: Dp = when (size) {
        // werewolf:size=sm
        WerewolfComboboxSize.Sm -> t.spacingMd
        // werewolf:size=md
        WerewolfComboboxSize.Md -> t.spacingMd
        // werewolf:size=lg
        WerewolfComboboxSize.Lg -> t.spacingMd
        // werewolf:size=xl
        WerewolfComboboxSize.Xl -> t.spacingLg
    }
    // werewolf:property=group.ring-color
    val groupRingColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorBorder
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.ring-width
    val groupRingWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing + t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=group.transition-duration
    val groupTransitionDuration = t.durationFastMs
    // werewolf:property=group.transition-timing-function
    val groupTransitionTimingFunction = t.easeStandard
    // werewolf:property=groupIcon.color
    val groupIconColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=groupIcon.height
    val groupIconHeight: Dp = when (size) {
        // werewolf:size=sm
        WerewolfComboboxSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfComboboxSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfComboboxSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfComboboxSize.Xl -> t.sizeIconLg
    }
    // werewolf:property=groupIcon.width
    val groupIconWidth: Dp = when (size) {
        // werewolf:size=sm
        WerewolfComboboxSize.Sm -> t.sizeIconMd
        // werewolf:size=md
        WerewolfComboboxSize.Md -> t.sizeIconMd
        // werewolf:size=lg
        WerewolfComboboxSize.Lg -> t.sizeIconMd
        // werewolf:size=xl
        WerewolfComboboxSize.Xl -> t.sizeIconLg
    }
    val groupShape = werewolfCornerShape(groupBorderRadius)
    val animatedGroupBackgroundColor by animateColorAsState(
        targetValue = groupBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = groupTransitionDuration, easing = groupTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupBackgroundColor",
    )
    val animatedGroupColor by animateColorAsState(
        targetValue = groupColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = groupTransitionDuration, easing = groupTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupColor",
    )
    val animatedGroupIconColor by animateColorAsState(
        targetValue = groupIconColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = groupTransitionDuration, easing = groupTransitionTimingFunction.toCubicBezierEasing()),
        label = "groupIconColor",
    )
    CompositionLocalProvider(LocalWerewolfContentColor provides animatedGroupColor) {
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
                .heightIn(min = groupHeight)
                .werewolfShadow(groupBoxShadow, groupShape)
                .background(animatedGroupBackgroundColor, groupShape)
                .werewolfInsetShadow(groupBoxShadow, groupShape, groupBorderWidth)
                .werewolfBorder(groupBorderWidth, groupBorderColor, groupShape, dashed = !enabled)
                .werewolfRing(
                    groupRingColor,
                    groupRingWidth,
                    groupShape,
                )
                .padding(start = groupPaddingInline, end = groupPaddingInline)
                .werewolfVerticalControlPadding(),
            horizontalArrangement = Arrangement.spacedBy(groupGap, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (leadingIcon != null) {
                leadingIcon?.invoke()
            }
            BasicText(
                text = valueText,
                style = LocalWerewolfTextStyle.current.copy(
                    color = LocalWerewolfContentColor.current,
                    fontFamily = LocalWerewolfFonts.current.resolve(
                        when (groupFontFamily) {
                            t.fontFamilySans -> WerewolfFontRole.Sans
                            else -> WerewolfFontRole.Mono
                        },
                    ),
                    fontSize = groupFontSize,
                ),
            )
            Spacer(Modifier.weight(1f))
            Image(
                imageVector = LocalWerewolfIcons.current.chevronDown,
                contentDescription = null,
                colorFilter = ColorFilter.tint(animatedGroupIconColor),
                modifier = Modifier.size(width = groupIconWidth, height = groupIconHeight),
            )
        }
    }
}

@Composable
private fun WerewolfComboboxIndicator(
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
