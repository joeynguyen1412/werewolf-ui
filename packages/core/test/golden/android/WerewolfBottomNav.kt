// Generated file, must not be edited by hand. Source: components/bottom-nav.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.round
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfBarInsets
import dev.werewolfui.runtime.werewolfBarWidth
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfGlass
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfHungAt
import dev.werewolfui.runtime.werewolfIconFrame
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfPressScale
import dev.werewolfui.runtime.werewolfReportBottomInset
import dev.werewolfui.runtime.werewolfRequireBarItems
import dev.werewolfui.tokens.WerewolfEasing

internal class WerewolfBottomNavSelection(
    val value: String?,
    val onSelect: (String) -> Unit,
    val showLabels: Boolean,
    val countLabel: (String, Int) -> String,
    val dotLabel: (String) -> String,
    val bounds: MutableMap<String, IntRect>,
    val destinations: MutableSet<String>,
)

internal val LocalWerewolfBottomNav = staticCompositionLocalOf { WerewolfBottomNavSelection(null, {}, true, { label, _ -> label }, { label -> label }, mutableStateMapOf(), mutableSetOf()) }

@Composable
fun WerewolfBottomNav(
    selectedValue: String?,
    onSelect: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = LocalWerewolfStrings.current.bottomNav,
    showLabels: Boolean = true,
    countLabel: (String, Int) -> String = LocalWerewolfStrings.current.let { strings -> { itemLabel, count -> strings.bottomNavCount.replace("{label}", itemLabel).replace("{count}", count.toString()) } },
    dotLabel: (String) -> String = LocalWerewolfStrings.current.let { strings -> { itemLabel -> strings.bottomNavDot.replace("{label}", itemLabel) } },
    children: @Composable RowScope.() -> Unit,
) {
    val t = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val bounds = remember { mutableStateMapOf<String, IntRect>() }
    val destinations = remember { mutableSetOf<String>() }
    // werewolf:property=list.background-color
    val listBackgroundColor = t.colorBackgroundMaterialChrome
    // werewolf:property=list.border-radius
    val listBorderRadius = t.radiusFull
    // werewolf:property=list.gap
    val listGap = t.spacingXs
    // werewolf:property=list.margin-bottom
    val listMarginBottom = t.spacingSm
    // werewolf:property=list.padding-block
    val listPaddingBlock = t.spacingXs
    // werewolf:property=list.padding-inline
    val listPaddingInline = t.spacingMd
    // werewolf:property=indicator.border-radius
    val indicatorBorderRadius = t.radiusFull
    // werewolf:property=indicator.overlay
    val indicatorOverlay = t.colorOverlayPressed
    // werewolf:property=indicator.transition-duration
    val indicatorTransitionDuration = t.durationSeatMs
    // werewolf:property=indicator.transition-timing-function
    val indicatorTransitionTimingFunction = t.easeSeat
    val listShape = CircleShape
    val indicatorShape = CircleShape
    val indicatorBounds = selectedValue?.let { bounds[it] }
    var placed by remember { mutableStateOf(false) }
    val targetX = (indicatorBounds?.left ?: 0).toFloat()
    val targetWidth = (indicatorBounds?.width ?: 0).toFloat()
    val animatedX by animateFloatAsState(
        targetValue = targetX,
        animationSpec = if (reduced || !placed) snap() else tween(durationMillis = indicatorTransitionDuration, easing = indicatorTransitionTimingFunction.toCubicBezierEasing()),
        label = "indicatorX",
    )
    val animatedWidth by animateFloatAsState(
        targetValue = targetWidth,
        animationSpec = if (reduced || !placed) snap() else tween(durationMillis = indicatorTransitionDuration, easing = indicatorTransitionTimingFunction.toCubicBezierEasing()),
        label = "indicatorWidth",
    )
    val indicatorX = if (placed) animatedX else targetX
    val indicatorWidth = if (placed) animatedWidth else targetWidth
    SideEffect { if (indicatorBounds != null) placed = true }
    CompositionLocalProvider(LocalWerewolfBottomNav provides WerewolfBottomNavSelection(selectedValue, onSelect, showLabels, countLabel, dotLabel, bounds, destinations)) {
        Box(
            modifier = modifier.fillMaxWidth().werewolfBarInsets(),
            contentAlignment = Alignment.BottomCenter,
        ) {
            Row(
                modifier = Modifier
                    .padding(bottom = listMarginBottom)
                    .werewolfReportBottomInset(listMarginBottom)
                    .werewolfBarWidth()
                    .werewolfGlass(listShape, listBackgroundColor)
                    .selectableGroup()
                    .semantics { contentDescription = label }
                    .padding(horizontal = listPaddingInline, vertical = listPaddingBlock)
                    .drawBehind {
                        if (indicatorBounds != null) {
                            val overhangPx = (listPaddingInline.toPx() - listPaddingBlock.toPx()).coerceAtLeast(0f)
                            val outline = indicatorShape.createOutline(Size(indicatorWidth + overhangPx + overhangPx, indicatorBounds.height.toFloat()), layoutDirection, this)
                            translate(left = indicatorX - overhangPx, top = indicatorBounds.top.toFloat()) {
                                drawOutline(outline, indicatorOverlay)
                            }
                        }
                    },
                horizontalArrangement = Arrangement.spacedBy(listGap, Alignment.CenterHorizontally),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                children()
            }
        }
        SideEffect { werewolfRequireBarItems(destinations.size) }
    }
}

@Composable
fun RowScope.WerewolfBottomNavItem(
    destination: String,
    icon: @Composable () -> Unit,
    activeIcon: @Composable () -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    count: Int = 0,
    dot: Boolean = false,
) {
    val t = LocalWerewolf.current
    val navigation = LocalWerewolfBottomNav.current
    val selected = navigation.value == destination
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val hovered by interactionSource.collectIsHoveredAsState()
    val focusVisible by interactionSource.collectIsFocusedAsState()
    // werewolf:property=item.border-radius
    val itemBorderRadius = t.radiusFull
    // werewolf:property=item.gap
    val itemGap = t.spacing2xs
    // werewolf:property=item.min-height
    val itemMinHeight = t.sizeElementXl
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
        // werewolf:state=selected+hover
        if (selected && hovered) {
            return@run t.colorOverlayPressed
        }
        // werewolf:state=selected
        if (selected) {
            return@run t.colorOverlayPressed
        }
        // werewolf:state=default
        null
    }
    // werewolf:property=item.padding-block
    val itemPaddingBlock = t.spacingXs
    // werewolf:property=item.padding-inline
    val itemPaddingInline = t.spacingXs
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
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=selected+hover
        if (selected && hovered) {
            return@run t.colorIconPrimary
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
    // werewolf:property=badge.background-color
    val badgeBackgroundColor = t.colorDanger
    // werewolf:property=badge.border-radius
    val badgeBorderRadius = t.radiusFull
    // werewolf:property=badge.color
    val badgeColor = t.colorTextOnDanger
    // werewolf:property=badge.min-height
    val badgeMinHeight = t.sizeInlineXs
    // werewolf:property=badge.min-width
    val badgeMinWidth = t.sizeInlineXs
    // werewolf:property=badge.padding-inline
    val badgePaddingInline = t.spacingXs
    // werewolf:property=dot.background-color
    val dotBackgroundColor = t.colorDanger
    // werewolf:property=dot.border-radius
    val dotBorderRadius = t.radiusFull
    // werewolf:property=dot.height
    val dotHeight = t.spacing2xs * 3
    // werewolf:property=dot.width
    val dotWidth = t.spacing2xs * 3
    // werewolf:property=label.color
    val labelColor: Color = run {
        // werewolf:state=selected+hover
        if (selected && hovered) {
            return@run t.colorTextPrimary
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
    // werewolf:property=label.font-family
    val labelFontFamily = t.fontFamilySans
    // werewolf:property=label.font-size
    val labelFontSize = t.fontSizeXs
    // werewolf:property=label.font-weight
    val labelFontWeight = t.fontWeightMedium
    val itemShape = CircleShape
    val badgeShape = CircleShape
    val dotShape = CircleShape
    val accessibleName = if (count > 0) navigation.countLabel(label, count) else if (dot) navigation.dotLabel(label) else label
    DisposableEffect(destination) {
        navigation.destinations.add(destination)
        onDispose { navigation.destinations.remove(destination) }
    }
    Column(
        modifier = modifier
            .weight(1f)
            .onGloballyPositioned { coordinates -> navigation.bounds[destination] = IntRect(coordinates.positionInParent().round(), coordinates.size) }
            .werewolfHitArea()
            .heightIn(min = itemMinHeight)
            .selectable(
                selected = selected,
                interactionSource = interactionSource,
                indication = null,
                role = Role.Tab,
                onClick = { navigation.onSelect(destination) },
            )
            .hoverable(interactionSource = interactionSource)
            .semantics { contentDescription = accessibleName }
            .werewolfPressScale(itemScale != null)
            .werewolfFocusRing(itemOutlineColor != null, itemShape)
            .padding(horizontal = itemPaddingInline, vertical = itemPaddingBlock),
        verticalArrangement = Arrangement.spacedBy(itemGap, Alignment.CenterVertically),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Box(contentAlignment = Alignment.TopEnd) {
            CompositionLocalProvider(LocalWerewolfContentColor provides iconColor) {
                Box(modifier = Modifier.werewolfIconFrame().clearAndSetSemantics {}, contentAlignment = Alignment.Center) {
                    if (selected) activeIcon() else icon()
                }
            }
            if (count > 0) {
                Box(
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .werewolfHungAt(start = t.spacingXs * 3, top = -t.spacingXs * 2)
                        .widthIn(min = badgeMinWidth)
                        .heightIn(min = badgeMinHeight)
                        .background(badgeBackgroundColor, badgeShape)
                        .padding(horizontal = badgePaddingInline)
                        .clearAndSetSemantics {},
                    contentAlignment = Alignment.Center,
                ) {
                    BasicText(
                        text = count.toString(),
                        style = TextStyle(color = badgeColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize, fontWeight = werewolfFontWeight(labelFontWeight)),
                    )
                }
            } else if (dot) {
                Box(
                    modifier = Modifier
                        .offset(x = t.spacing2xs, y = -t.spacing2xs)
                        .size(width = dotWidth, height = dotHeight)
                        .background(dotBackgroundColor, dotShape)
                        .clearAndSetSemantics {},
                )
            }
        }
        if (navigation.showLabels) {
            BasicText(
                text = label,
                modifier = Modifier.clearAndSetSemantics {},
                maxLines = 1,
                style = TextStyle(color = labelColor, fontFamily = LocalWerewolfFonts.current.resolve(when (labelFontFamily) { t.fontFamilySans -> WerewolfFontRole.Sans; else -> WerewolfFontRole.Mono }), fontSize = labelFontSize, fontWeight = werewolfFontWeight(labelFontWeight)),
            )
        }
    }
}
