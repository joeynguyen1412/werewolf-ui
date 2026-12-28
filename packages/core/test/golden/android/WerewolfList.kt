// Generated file, must not be edited by hand. Source: components/list.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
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
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.CollectionInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collectionInfo
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfInLayer
import dev.werewolfui.runtime.LocalWerewolfLineLimit
import dev.werewolfui.runtime.LocalWerewolfList
import dev.werewolfui.runtime.LocalWerewolfRowClipped
import dev.werewolfui.runtime.LocalWerewolfRowPress
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfListAction
import dev.werewolfui.runtime.WerewolfListScope
import dev.werewolfui.runtime.WerewolfSwipeRow
import dev.werewolfui.runtime.rememberLargeText
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfCropTop
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfInsetShadow
import dev.werewolfui.runtime.werewolfListClosesOnScroll
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfSeatBackground
import dev.werewolfui.runtime.werewolfShadow
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

enum class WerewolfListVariant {
    Grouped,
    Cards,
}

internal class WerewolfListInherited(
    val variant: WerewolfListVariant,
)

internal val LocalWerewolfListInherited = staticCompositionLocalOf { WerewolfListInherited(WerewolfListVariant.Grouped) }

@Composable
fun WerewolfList(
    label: String,
    modifier: Modifier = Modifier,
    variant: WerewolfListVariant = WerewolfListVariant.Grouped,
    selectionMode: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) {
    val t = LocalWerewolf.current
    val inLayer = LocalWerewolfInLayer.current
    // werewolf:property=root.background-color
    val rootBackgroundColor: Color? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.colorBackgroundSurface
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    // werewolf:property=root.border-radius
    val rootBorderRadius: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.radiusContainer
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    // werewolf:property=root.border-width
    val rootBorderWidth: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.borderWidth
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    // werewolf:property=root.box-shadow
    val rootBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.shadowPanel
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    // werewolf:property=root.font-family
    val rootFontFamily = t.fontFamilySans
    // werewolf:property=root.gap
    val rootGap: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> null
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> t.spacingSm
    }
    // werewolf:property=separator.border-top-width
    val separatorBorderTopWidth: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.borderWidth
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    val rootShape = werewolfCornerShape(rootBorderRadius ?: 0.dp)
    val rootTextStyle = LocalWerewolfTextStyle.current.copy(
        fontFamily = LocalWerewolfFonts.current.resolve(when (rootFontFamily) {     t.fontFamilySans -> WerewolfFontRole.Sans     else -> WerewolfFontRole.Mono }),
    )
    WerewolfListScope(cards = variant == WerewolfListVariant.Cards, selectionMode = selectionMode) {
        CompositionLocalProvider(
            LocalWerewolfTextStyle provides rootTextStyle,
            LocalWerewolfListInherited provides WerewolfListInherited(variant),
        ) {
            Column(
                modifier = modifier
                    .fillMaxWidth()
                    .werewolfListClosesOnScroll()
                    .semantics {
                        collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1)
                        contentDescription = label
                    }
                    .werewolfShadow(rootBoxShadow, rootShape)
                    .background(rootBackgroundColor ?: Color.Transparent, rootShape)
                    .werewolfInsetShadow(rootBoxShadow, rootShape, (rootBorderWidth ?: 0.dp))
                    .then(if (rootBorderRadius != null) Modifier.clip(rootShape) else Modifier)
                    .then(if (inLayer && rootBorderWidth != null) Modifier.border(rootBorderWidth, t.colorBorder, rootShape) else Modifier)
                    .werewolfCropTop((separatorBorderTopWidth ?: 0.dp)),
                verticalArrangement = Arrangement.spacedBy((rootGap ?: 0.dp), Alignment.Top),
                horizontalAlignment = Alignment.Start,
            ) {
                content()
            }
        }
    }
}

@Composable
fun WerewolfListItem(
    title: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    selected: Boolean = false,
    onSelectedChange: ((Boolean) -> Unit)? = null,
    enabled: Boolean = true,
    chevron: Boolean = false,
    leadingActions: List<WerewolfListAction> = emptyList(),
    trailingActions: List<WerewolfListAction> = emptyList(),
    leading: (@Composable () -> Unit)? = null,
    supporting: (@Composable () -> Unit)? = null,
    trailing: (@Composable () -> Unit)? = null,
) {
    val t = LocalWerewolf.current
    val inherited = LocalWerewolfListInherited.current
    val variant = inherited.variant
    val list = LocalWerewolfList.current
    val selectionMode = list.selectionMode
    val largeText = rememberLargeText()
    val inLayer = LocalWerewolfInLayer.current
    val reduced = rememberReduceMotion()
    val interactionSource = remember { MutableInteractionSource() }
    val pressable = enabled && (selectionMode || onClick != null)
    val markedLeading: (@Composable () -> Unit)? = if (selectionMode) {
        {
            Row(horizontalArrangement = Arrangement.spacedBy(t.spacingMd), verticalAlignment = Alignment.CenterVertically) {
                WerewolfCheckbox(checked = selected, onCheckedChange = { }, enabled = enabled, modifier = Modifier.clearAndSetSemantics { })
                leading?.invoke()
            }
        }
    } else {
        leading
    }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=separator.border-color
    val separatorBorderColor: Color? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.colorBorder
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    // werewolf:property=separator.border-top-width
    val separatorBorderTopWidth: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> t.borderWidth
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> null
    }
    // werewolf:property=listItem.background-color
    val listItemBackgroundColor: Color? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.colorBackgroundPickedTop
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.colorBackgroundPickedTop
            }
            // werewolf:state=default
            t.colorBackgroundSurface
        }
    }
    // werewolf:property=listItem.border-radius
    val listItemBorderRadius: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> null
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> t.radiusContainer
    }
    // werewolf:property=listItem.border-width
    val listItemBorderWidth: Dp? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> null
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> t.borderWidth
    }
    // werewolf:property=listItem.box-shadow
    val listItemBoxShadow: List<WerewolfShadowLayer>? = when (variant) {
        // werewolf:variant=grouped
        WerewolfListVariant.Grouped -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.shadowPicked
            }
            // werewolf:state=default
            null
        }
        // werewolf:variant=cards
        WerewolfListVariant.Cards -> run {
            // werewolf:state=selected
            if (selected) {
                return@run t.shadowPicked
            }
            // werewolf:state=default
            t.shadowPanel
        }
    }
    // werewolf:property=listItem.gap
    val listItemGap = t.spacingMd
    // werewolf:property=listItem.min-height
    val listItemMinHeight = t.sizeTargetMin
    // werewolf:property=listItem.outline-color
    val listItemOutlineColor: Color? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.colorFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=listItem.outline-offset
    val listItemOutlineOffset: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineOffsetFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=listItem.outline-width
    val listItemOutlineWidth: Dp? = run {
        // werewolf:state=focus-visible
        if (focusVisible) {
            return@run t.outlineWidthFocusRing
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=listItem.overlay
    val listItemOverlay: Color? = run {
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
    // werewolf:property=listItem.padding-block
    val listItemPaddingBlock = t.spacingSm
    // werewolf:property=listItem.padding-inline
    val listItemPaddingInline = t.spacingLg
    // werewolf:property=listItem.transition-duration
    val listItemTransitionDuration = t.durationFastMs
    // werewolf:property=listItem.transition-timing-function
    val listItemTransitionTimingFunction = t.easeStandard
    // werewolf:property=leading.color
    val leadingColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=title.color
    val titleColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=title.font-family
    val titleFontFamily = t.fontFamilySans
    // werewolf:property=title.font-size
    val titleFontSize = t.fontSizeSm
    // werewolf:property=title.font-weight
    val titleFontWeight = t.fontWeightMedium
    // werewolf:property=supporting.color
    val supportingColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextSecondary
    }
    // werewolf:property=supporting.font-family
    val supportingFontFamily = t.fontFamilySans
    // werewolf:property=supporting.font-size
    val supportingFontSize = t.fontSizeXs
    // werewolf:property=trailing.color
    val trailingColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextSecondary
    }
    // werewolf:property=trailing.font-family
    val trailingFontFamily = t.fontFamilySans
    // werewolf:property=trailing.font-size
    val trailingFontSize = t.fontSizeSm
    // werewolf:property=trailing.gap
    val trailingGap = t.spacingSm
    // werewolf:property=chevron.color
    val chevronColor: Color = run {
        // werewolf:state=disabled
        if (!enabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=chevron.height
    val chevronHeight = t.sizeIconMd
    // werewolf:property=chevron.width
    val chevronWidth = t.sizeIconMd
    val listItemShape = werewolfCornerShape(listItemBorderRadius ?: 0.dp)
    val focusInside = variant == WerewolfListVariant.Grouped || LocalWerewolfRowClipped.current
    val listItemFocusShape = if (focusInside) werewolfCornerShape(t.radiusContainer - t.borderWidth - t.outlineWidthFocusRing / 2) else listItemShape
    val animatedListItemBackgroundColor by animateColorAsState(
        targetValue = listItemBackgroundColor ?: Color.Transparent,
        animationSpec = if (reduced) snap() else tween(durationMillis = listItemTransitionDuration, easing = listItemTransitionTimingFunction.toCubicBezierEasing()),
        label = "listItemBackgroundColor",
    )
    val animatedLeadingColor by animateColorAsState(
        targetValue = leadingColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = listItemTransitionDuration, easing = listItemTransitionTimingFunction.toCubicBezierEasing()),
        label = "leadingColor",
    )
    val animatedTitleColor by animateColorAsState(
        targetValue = titleColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = listItemTransitionDuration, easing = listItemTransitionTimingFunction.toCubicBezierEasing()),
        label = "titleColor",
    )
    val animatedSupportingColor by animateColorAsState(
        targetValue = supportingColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = listItemTransitionDuration, easing = listItemTransitionTimingFunction.toCubicBezierEasing()),
        label = "supportingColor",
    )
    val animatedTrailingColor by animateColorAsState(
        targetValue = trailingColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = listItemTransitionDuration, easing = listItemTransitionTimingFunction.toCubicBezierEasing()),
        label = "trailingColor",
    )
    val animatedChevronColor by animateColorAsState(
        targetValue = chevronColor,
        animationSpec = if (reduced) snap() else tween(durationMillis = listItemTransitionDuration, easing = listItemTransitionTimingFunction.toCubicBezierEasing()),
        label = "chevronColor",
    )
    CompositionLocalProvider(LocalWerewolfLineLimit provides if (largeText) Int.MAX_VALUE else 1) {
        WerewolfSwipeRow(
            leading = if (selectionMode) emptyList() else leadingActions,
            trailing = if (selectionMode) emptyList() else trailingActions,
            enabled = enabled,
        ) { swipe ->
            val rowPress = LocalWerewolfRowPress.current
            val rowInteraction: Modifier = if (selectionMode) {
                Modifier.toggleable(
                    value = selected,
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    role = Role.Checkbox,
                    onValueChange = { rowPress { onSelectedChange?.invoke(!selected) } },
                )
            } else if (onClick != null) {
                Modifier
                    .clickable(
                        interactionSource = interactionSource,
                        indication = null,
                        enabled = enabled,
                        role = Role.Button,
                        onClick = { rowPress(onClick) },
                    )
                    .semantics { if (selected) this.selected = true }
            } else {
                Modifier.semantics(mergeDescendants = true) { if (selected) this.selected = true }
            }
            Column(
                modifier = modifier.then(swipe)
                    .then(rowInteraction)
                    .then(if (pressable) Modifier.hoverable(interactionSource = interactionSource) else Modifier)
                    .then(if (pressable) Modifier.werewolfHitArea() else Modifier),
                verticalArrangement = Arrangement.Top,
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                if (variant == WerewolfListVariant.Grouped) {
                    Box(
                        modifier = Modifier
                            .then(if (separatorBorderTopWidth != null) Modifier.fillMaxWidth().height(separatorBorderTopWidth) else Modifier)
                            .background(separatorBorderColor ?: Color.Transparent),
                    )
                }
                Row(
                    modifier = Modifier
                        .heightIn(min = listItemMinHeight)
                        .werewolfShadow(listItemBoxShadow, listItemShape)
                        .werewolfSeatBackground(animatedListItemBackgroundColor, listItemBackgroundColor == t.colorBackgroundPickedTop, t, listItemShape, picked = true)
                        .werewolfInsetShadow(listItemBoxShadow, listItemShape, (listItemBorderWidth ?: 0.dp))
                        .then(if (inLayer && listItemBorderWidth != null) Modifier.border(listItemBorderWidth, t.colorBorder, listItemShape) else Modifier)
                        .werewolfOverlay(listItemOverlay ?: Color.Transparent, listItemShape, listItemOverlay != null)
                        .werewolfFocusRing(
                            listItemOutlineColor != null,
                            listItemFocusShape,
                            inside = focusInside,
                            inset = t.borderWidth,
                        )
                        .padding(start = listItemPaddingInline, end = listItemPaddingInline)
                        .padding(top = if (supporting != null) t.spacingMd else listItemPaddingBlock, bottom = if (supporting != null) t.spacingMd else listItemPaddingBlock)
                        .fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(listItemGap, Alignment.Start),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (markedLeading != null) {
                        Box(
                        ) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides animatedLeadingColor) {
                                markedLeading()
                            }
                        }
                    }
                    Box(Modifier.weight(1f)) {
                        Column(
                            verticalArrangement = Arrangement.Top,
                            horizontalAlignment = Alignment.Start,
                        ) {
                            CompositionLocalProvider(
                                LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedTitleColor, fontFamily = LocalWerewolfFonts.current.resolve(when (titleFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = titleFontSize, fontWeight = werewolfFontWeight(titleFontWeight)),
                                LocalWerewolfContentColor provides animatedTitleColor,
                            ) {
                                title()
                            }
                            if (supporting != null) {
                                CompositionLocalProvider(
                                    LocalWerewolfTextStyle provides LocalWerewolfTextStyle.current.copy(color = animatedSupportingColor, fontFamily = LocalWerewolfFonts.current.resolve(when (supportingFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = supportingFontSize),
                                    LocalWerewolfContentColor provides animatedSupportingColor,
                                ) {
                                    supporting?.invoke()
                                }
                            }
                        }
                    }
                    if (trailing != null) {
                        Box(
                        ) {
                            CompositionLocalProvider(LocalWerewolfContentColor provides animatedTrailingColor) {
                                trailing()
                            }
                        }
                    }
                    if (chevron) {
                        Image(
                            imageVector = LocalWerewolfIcons.current.chevronEnd,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(animatedChevronColor),
                            modifier = Modifier.size(width = chevronWidth, height = chevronHeight),
                        )
                    }
                }
            }
        }
    }
}
