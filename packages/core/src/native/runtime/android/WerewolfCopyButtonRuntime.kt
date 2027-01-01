// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer
import kotlinx.coroutines.delay

internal class WerewolfCopyButtonStyle(
    val borderRadius: Dp,
    val borderWidth: Dp,
    val fontSize: TextUnit,
    val fontWeight: Float,
    val height: Dp,
    val paddingInline: Dp,
    val gap: Dp,
    val iconWidth: Dp,
    val iconHeight: Dp,
    val backgroundColor: Color,
    val isSeated: Boolean,
    val shadow: List<WerewolfShadowLayer>?,
    val textColor: Color,
    val hoverTextColor: Color,
    val iconColor: Color,
    val hoverIconColor: Color,
    val successColor: Color,
    val disabledBackgroundColor: Color,
    val disabledTextColor: Color,
    val disabledIconColor: Color,
    val hoverOverlay: Color,
    val pressedOverlay: Color,
    val scalePressed: Float,
    val transitionDurationMs: Int,
    val transitionEasing: WerewolfEasing,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
)

@Composable
internal fun WerewolfCopyButtonHost(
    value: String,
    label: String?,
    copiedLabel: String?,
    iconOnly: Boolean,
    timeout: Int,
    enabled: Boolean,
    onCopy: ((String) -> Unit)?,
    style: WerewolfCopyButtonStyle,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val context = LocalContext.current
    val reduced = rememberReduceMotion()

    val resolvedLabel = label ?: strings.copy
    val resolvedCopiedLabel = copiedLabel ?: strings.copied

    var copied by remember { mutableStateOf(false) }
    var copyCount by remember { mutableStateOf(0) }

    LaunchedEffect(copyCount, timeout) {
        if (copyCount > 0 && timeout > 0) {
            delay(timeout.toLong())
            copied = false
        }
    }

    val interactions = remember { MutableInteractionSource() }
    val hovered by interactions.collectIsHoveredAsState()
    val pressed by interactions.collectIsPressedAsState()
    val focused by interactions.collectIsFocusedAsState()

    val shape = werewolfCornerShape(style.borderRadius)
    val animSpec = if (reduced) {
        snap<Float>()
    } else {
        tween<Float>(
            durationMillis = style.transitionDurationMs,
            easing = style.transitionEasing.toCubicBezierEasing(),
        )
    }

    val pressScale by animateFloatAsState(
        targetValue = if (pressed && enabled && !reduced) style.scalePressed else 1f,
        animationSpec = animSpec,
        label = "werewolfCopyButtonPressScale",
    )
    val copyAlpha by animateFloatAsState(
        targetValue = if (copied) 0f else 1f,
        animationSpec = animSpec,
        label = "werewolfCopyIconAlpha",
    )
    val copyScale by animateFloatAsState(
        targetValue = if (copied && !reduced) 0.75f else 1f,
        animationSpec = animSpec,
        label = "werewolfCopyIconScale",
    )
    val checkAlpha by animateFloatAsState(
        targetValue = if (copied) 1f else 0f,
        animationSpec = animSpec,
        label = "werewolfCheckIconAlpha",
    )
    val checkScale by animateFloatAsState(
        targetValue = if (!copied && !reduced) 0.75f else 1f,
        animationSpec = animSpec,
        label = "werewolfCheckIconScale",
    )

    val seated = style.isSeated && enabled
    val activeShadow = if (enabled) style.shadow else null
    val bgColor = if (enabled) style.backgroundColor else style.disabledBackgroundColor
    val overlayColor = when {
        !enabled -> Color.Transparent
        pressed -> style.pressedOverlay
        hovered -> style.hoverOverlay
        else -> Color.Transparent
    }
    val overlayActive = enabled && (pressed || hovered)
    val activeTextColor = when {
        !enabled -> style.disabledTextColor
        hovered -> style.hoverTextColor
        else -> style.textColor
    }
    val activeIconColor = when {
        !enabled -> style.disabledIconColor
        hovered -> style.hoverIconColor
        else -> style.iconColor
    }
    val checkIconColor = if (enabled) style.successColor else style.disabledIconColor
    val a11yLabel = if (copied) resolvedCopiedLabel else resolvedLabel
    val liveText = if (copied) resolvedCopiedLabel else ""
    val textStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.fontSize,
        fontWeight = werewolfFontWeight(style.fontWeight),
        color = activeTextColor,
    )

    Box(modifier = modifier) {
        Row(
            modifier = Modifier
                .werewolfHitArea()
                .graphicsLayer {
                    scaleX = pressScale
                    scaleY = pressScale
                }
                .werewolfShadow(activeShadow, shape)
                .werewolfFocusRing(color = if (focused && enabled) style.focusRingColor else null, shape = shape)
                .werewolfSeatBackground(bgColor, seated, t, shape)
                .werewolfInsetShadow(activeShadow, shape)
                .werewolfOverlay(overlayColor, shape, active = overlayActive)
                .hoverable(interactionSource = interactions, enabled = enabled)
                .clickable(
                    enabled = enabled,
                    role = Role.Button,
                    interactionSource = interactions,
                    indication = null,
                ) {
                    val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                    runCatching {
                        clipboard?.setPrimaryClip(ClipData.newPlainText(resolvedLabel, value))
                    }
                    copied = true
                    copyCount += 1
                    onCopy?.invoke(value)
                }
                .semantics { contentDescription = a11yLabel }
                .defaultMinSize(
                    minWidth = if (iconOnly) style.height else Dp.Unspecified,
                    minHeight = style.height,
                )
                .then(if (iconOnly) Modifier else Modifier.werewolfVerticalControlPadding())
                .padding(horizontal = if (iconOnly) 0.dp else style.paddingInline),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(style.gap, Alignment.CenterHorizontally),
        ) {
            Box(
                modifier = Modifier
                    .size(width = style.iconWidth, height = style.iconHeight)
                    .clearAndSetSemantics {},
                contentAlignment = Alignment.Center,
            ) {
                Image(
                    imageVector = icons.copy,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(activeIconColor),
                    modifier = Modifier
                        .size(width = style.iconWidth, height = style.iconHeight)
                        .graphicsLayer {
                            alpha = copyAlpha
                            scaleX = copyScale
                            scaleY = copyScale
                        },
                )
                Image(
                    imageVector = icons.check,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(checkIconColor),
                    modifier = Modifier
                        .size(width = style.iconWidth, height = style.iconHeight)
                        .graphicsLayer {
                            alpha = checkAlpha
                            scaleX = checkScale
                            scaleY = checkScale
                        },
                )
            }

            if (!iconOnly) {
                Box(
                    modifier = Modifier.clearAndSetSemantics {},
                    contentAlignment = Alignment.CenterStart,
                ) {
                    BasicText(
                        text = resolvedLabel,
                        style = textStyle,
                        modifier = Modifier.graphicsLayer { alpha = copyAlpha },
                    )
                    BasicText(
                        text = resolvedCopiedLabel,
                        style = textStyle,
                        modifier = Modifier.graphicsLayer { alpha = checkAlpha },
                    )
                }
            }
        }

        Box(
            modifier = Modifier
                .size(0.dp)
                .semantics {
                    liveRegion = LiveRegionMode.Polite
                    contentDescription = liveText
                },
        )
    }
}
