// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.tokens.WerewolfEasing

internal class WerewolfCollapsibleStyle(
    val triggerMinHeight: Dp,
    val triggerPaddingInline: Dp,
    val triggerPaddingBlock: Dp,
    val triggerGap: Dp,
    val triggerRadius: Dp,
    val triggerFontSize: TextUnit,
    val triggerFontWeight: Float,
    val triggerColor: Color,
    val triggerDisabledColor: Color,
    val triggerHoverOverlay: Color,
    val triggerPressedOverlay: Color,
    val triggerScalePressed: Float,
    val triggerTransitionDurationMs: Int,
    val triggerTransitionEasing: WerewolfEasing,
    val iconColor: Color,
    val iconDisabledColor: Color,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
    val contentFontSize: TextUnit,
    val contentColor: Color,
    val contentTransitionDurationMs: Int,
    val contentTransitionEasing: WerewolfEasing,
    val bodyPaddingBlock: Dp,
)

@Composable
internal fun WerewolfCollapsibleHost(
    open: Boolean?,
    defaultOpen: Boolean,
    onOpenChange: ((Boolean) -> Unit)?,
    enabled: Boolean,
    style: WerewolfCollapsibleStyle,
    modifier: Modifier = Modifier,
    trigger: @Composable (Boolean) -> Unit,
    content: @Composable () -> Unit,
) {
    val fonts = LocalWerewolfFonts.current
    val strings = LocalWerewolfStrings.current
    val reduced = rememberReduceMotion()
    var storedOpen by remember { mutableStateOf(defaultOpen) }
    val isOpen = open ?: storedOpen
    val stateDesc = if (isOpen) strings.expanded else strings.collapsed

    val interactions = remember { MutableInteractionSource() }
    val hovered by interactions.collectIsHoveredAsState()
    val pressed by interactions.collectIsPressedAsState()
    val focused by interactions.collectIsFocusedAsState()

    val triggerShape = werewolfCornerShape(style.triggerRadius)
    val pressScale by animateFloatAsState(
        targetValue = if (pressed && enabled && !reduced) style.triggerScalePressed else 1f,
        animationSpec = if (reduced) {
            snap()
        } else {
            tween(
                durationMillis = style.triggerTransitionDurationMs,
                easing = style.triggerTransitionEasing.toCubicBezierEasing(),
            )
        },
        label = "werewolfCollapsibleScale",
    )
    val overlayColor = when {
        !enabled -> Color.Transparent
        pressed -> style.triggerPressedOverlay
        hovered -> style.triggerHoverOverlay
        else -> Color.Transparent
    }
    val overlayActive = enabled && (pressed || hovered)
    val triggerTextColor = if (enabled) style.triggerColor else style.triggerDisabledColor
    val triggerTextStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.triggerFontSize,
        fontWeight = werewolfFontWeight(style.triggerFontWeight),
        color = triggerTextColor,
    )
    val contentTextStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.contentFontSize,
        color = style.contentColor,
    )

    val contentAlphaSpec = if (reduced) {
        snap()
    } else {
        tween<Float>(
            durationMillis = style.contentTransitionDurationMs,
            easing = style.contentTransitionEasing.toCubicBezierEasing(),
        )
    }
    val contentSizeSpec = if (reduced) {
        snap()
    } else {
        tween<IntSize>(
            durationMillis = style.contentTransitionDurationMs,
            easing = style.contentTransitionEasing.toCubicBezierEasing(),
        )
    }
    val contentExitAlphaSpec = rememberWerewolfExitSpec<Float>(reduced, style.contentTransitionDurationMs)
    val contentExitSizeSpec = rememberWerewolfExitSpec<IntSize>(reduced, style.contentTransitionDurationMs)

    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .werewolfHitArea()
                .graphicsLayer {
                    scaleX = pressScale
                    scaleY = pressScale
                }
                .werewolfFocusRing(color = if (focused && enabled) style.focusRingColor else null, shape = triggerShape)
                .clip(triggerShape)
                .werewolfOverlay(overlayColor, triggerShape, active = overlayActive)
                .hoverable(interactionSource = interactions, enabled = enabled)
                .clickable(
                    enabled = enabled,
                    role = Role.Button,
                    interactionSource = interactions,
                    indication = null,
                ) {
                    val next = !isOpen
                    if (open == null) storedOpen = next
                    onOpenChange?.invoke(next)
                }
                .semantics { stateDescription = stateDesc }
                .heightIn(min = style.triggerMinHeight)
                .padding(horizontal = style.triggerPaddingInline, vertical = style.triggerPaddingBlock),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(style.triggerGap),
        ) {
            CompositionLocalProvider(
                LocalWerewolfContentColor provides triggerTextColor,
                LocalWerewolfTextStyle provides triggerTextStyle,
            ) {
                trigger(isOpen)
            }
        }

        AnimatedVisibility(
            visible = isOpen,
            enter = if (reduced) {
                fadeIn(animationSpec = contentAlphaSpec)
            } else {
                fadeIn(animationSpec = contentAlphaSpec) + expandVertically(animationSpec = contentSizeSpec)
            },
            exit = if (reduced) {
                fadeOut(animationSpec = contentExitAlphaSpec)
            } else {
                fadeOut(animationSpec = contentExitAlphaSpec) + shrinkVertically(animationSpec = contentExitSizeSpec)
            },
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = style.bodyPaddingBlock),
            ) {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides style.contentColor,
                    LocalWerewolfTextStyle provides contentTextStyle,
                ) {
                    content()
                }
            }
        }
    }
}
