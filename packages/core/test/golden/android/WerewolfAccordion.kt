// Generated file, must not be edited by hand. Source: components/accordion.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.BasicText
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
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.rememberWerewolfExitSpec
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHalfTurn
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfIconMdFrame
import dev.werewolfui.tokens.WerewolfEasing

internal class WerewolfAccordionSelection(
    val value: String?,
    val onToggle: (String) -> Unit,
    val enabled: Boolean,
)

internal val LocalWerewolfAccordion = staticCompositionLocalOf { WerewolfAccordionSelection(null, {}, true) }

@Composable
fun WerewolfAccordion(
    value: String?,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    collapsible: Boolean = true,
    enabled: Boolean = true,
    item: @Composable () -> Unit,
) {
    CompositionLocalProvider(LocalWerewolfAccordion provides WerewolfAccordionSelection(value, { picked -> if (picked == value) { if (collapsible) onValueChange("") } else onValueChange(picked) }, enabled)) {
        Column(modifier = modifier.fillMaxWidth()) {
            item()
        }
    }
}

@Composable
fun WerewolfAccordion(
    defaultValue: String? = null,
    modifier: Modifier = Modifier,
    collapsible: Boolean = true,
    enabled: Boolean = true,
    item: @Composable () -> Unit,
) {
    var value by remember { mutableStateOf(defaultValue) }
    WerewolfAccordion(
        value = value,
        onValueChange = { value = it.ifEmpty { null } },
        modifier = modifier,
        collapsible = collapsible,
        enabled = enabled,
        item = item,
    )
}

@Composable
fun WerewolfAccordionItem(
    value: String,
    title: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    content: @Composable () -> Unit,
) {
    val selection = LocalWerewolfAccordion.current
    val open = selection.value == value
    val itemEnabled = enabled && selection.enabled
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val reduced = rememberReduceMotion()
    val interactions = remember { MutableInteractionSource() }
    val focusVisible by interactions.collectIsFocusedAsState()
    // werewolf:property=item.border-bottom-width
    val itemBorderBottomWidth = t.borderWidth
    // werewolf:property=item.border-color
    val itemBorderColor = t.colorBorder
    // werewolf:property=trigger.border-radius
    val triggerBorderRadius = t.radiusInner
    // werewolf:property=trigger.color
    val triggerColor: Color = run {
        // werewolf:state=disabled
        if (!itemEnabled) {
            return@run t.colorTextDisabled
        }
        // werewolf:state=default
        t.colorTextPrimary
    }
    // werewolf:property=trigger.font-family
    val triggerFontFamily = t.fontFamilySans
    // werewolf:property=trigger.font-size
    val triggerFontSize = t.fontSizeSm
    // werewolf:property=trigger.font-weight
    val triggerFontWeight = t.fontWeightMedium
    // werewolf:property=trigger.gap
    val triggerGap = t.spacingSm
    // werewolf:property=trigger.min-height
    val triggerMinHeight = t.sizeElementMd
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
    // werewolf:property=trigger.padding-block
    val triggerPaddingBlock = t.spacingMd
    // werewolf:property=icon.color
    val iconColor: Color = run {
        // werewolf:state=disabled
        if (!itemEnabled) {
            return@run t.colorIconDisabled
        }
        // werewolf:state=default
        t.colorIconSecondary
    }
    // werewolf:property=icon.transition-duration
    val iconTransitionDuration = t.durationMediumMs
    // werewolf:property=icon.transition-timing-function
    val iconTransitionTimingFunction = t.easeStandard
    // werewolf:property=content.color
    val contentColor = t.colorTextSecondary
    // werewolf:property=content.font-family
    val contentFontFamily = t.fontFamilySans
    // werewolf:property=content.font-size
    val contentFontSize = t.fontSizeSm
    // werewolf:property=content.transition-duration
    val contentTransitionDuration = t.durationMediumMs
    // werewolf:property=content.transition-timing-function
    val contentTransitionTimingFunction = t.easeEnter
    // werewolf:property=body.padding-bottom
    val bodyPaddingBottom = t.spacingMd
    val itemShape = RectangleShape
    val triggerShape = werewolfCornerShape(triggerBorderRadius)
    val triggerTextStyle = TextStyle(fontFamily = fonts.resolve(WerewolfFontRole.Sans), fontSize = triggerFontSize, fontWeight = werewolfFontWeight(triggerFontWeight), color = triggerColor)
    val contentTextStyle = TextStyle(fontFamily = fonts.resolve(WerewolfFontRole.Sans), fontSize = contentFontSize, color = contentColor)
    val contentAlphaSpec = if (reduced) snap() else tween<Float>(durationMillis = contentTransitionDuration, easing = contentTransitionTimingFunction.toCubicBezierEasing())
    val contentSizeSpec = if (reduced) snap() else tween<IntSize>(durationMillis = contentTransitionDuration, easing = contentTransitionTimingFunction.toCubicBezierEasing())
    val contentExitAlphaSpec = rememberWerewolfExitSpec<Float>(reduced, contentTransitionDuration)
    val contentExitSizeSpec = rememberWerewolfExitSpec<IntSize>(reduced, contentTransitionDuration)
    Column(
        modifier = modifier
        .fillMaxWidth()
        .drawBehind {
            val stroke = itemBorderBottomWidth.toPx()
            drawRect(color = itemBorderColor, topLeft = Offset(0f, size.height - stroke), size = Size(size.width, stroke))
        },
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .semantics {
                    heading()
                    stateDescription = if (open) strings.expanded else strings.collapsed
                }
                .clickable(enabled = itemEnabled, role = Role.Button, interactionSource = interactions, indication = null) { selection.onToggle(value) }
                .werewolfHitArea()
                .heightIn(min = triggerMinHeight)
                .werewolfFocusRing(triggerOutlineColor != null, triggerShape)
                .padding(vertical = triggerPaddingBlock)
            ,
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(triggerGap),
        ) {
            BasicText(text = title, style = triggerTextStyle, modifier = Modifier.weight(1f))
            Image(
                imageVector = icons.chevronDown,
                contentDescription = null,
                colorFilter = ColorFilter.tint(iconColor),
                modifier = Modifier
                    .werewolfIconMdFrame()
                    .werewolfHalfTurn(open, iconTransitionDuration, iconTransitionTimingFunction),
            )
        }
        AnimatedVisibility(
            visible = open,
            enter = if (reduced) fadeIn(animationSpec = contentAlphaSpec) else fadeIn(animationSpec = contentAlphaSpec) + expandVertically(animationSpec = contentSizeSpec),
            exit = if (reduced) fadeOut(animationSpec = contentExitAlphaSpec) else fadeOut(animationSpec = contentExitAlphaSpec) + shrinkVertically(animationSpec = contentExitSizeSpec),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = bodyPaddingBottom),
            ) {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides contentColor,
                    LocalWerewolfTextStyle provides contentTextStyle,
                ) {
                    content()
                }
            }
        }
    }
}
