// Generated file, must not be edited by hand. Source: components/message-bubble.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.selection.toggleable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.Dp
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfStrings
import dev.werewolfui.runtime.WerewolfText
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfCornerShape
import dev.werewolfui.runtime.werewolfFocusRing
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfOverlay
import dev.werewolfui.runtime.werewolfPressScale

enum class WerewolfMessageBubbleSide {
    Start,
    End,
}

enum class WerewolfMessageBubbleVariant {
    Default,
    Accent,
    Plain,
}

enum class WerewolfMessageBubbleStatus {
    Sending,
    Sent,
    Delivered,
    Read,
    Failed,
}

data class WerewolfMessageReaction(
    val emoji: String,
    val count: Int,
    val reacted: Boolean = false,
)

data class WerewolfMessageBubbleLabels(
    val sending: String = WerewolfStrings().messageSending,
    val sent: String = WerewolfStrings().messageSent,
    val delivered: String = WerewolfStrings().messageDelivered,
    val read: String = WerewolfStrings().messageRead,
    val failed: String = WerewolfStrings().messageFailed,
    val retry: String = WerewolfStrings().retry,
    val edited: String = WerewolfStrings().messageEdited,
    val pinned: String = WerewolfStrings().messagePinned,
    val forwarded: String = WerewolfStrings().messageForwarded,
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfMessageBubbleLabels = WerewolfMessageBubbleLabels(
            sending = strings.messageSending,
            sent = strings.messageSent,
            delivered = strings.messageDelivered,
            read = strings.messageRead,
            failed = strings.messageFailed,
            retry = strings.retry,
            edited = strings.messageEdited,
            pinned = strings.messagePinned,
            forwarded = strings.messageForwarded,
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WerewolfMessageBubble(
    modifier: Modifier = Modifier,
    value: String? = null,
    side: WerewolfMessageBubbleSide = WerewolfMessageBubbleSide.Start,
    variant: WerewolfMessageBubbleVariant = WerewolfMessageBubbleVariant.Default,
    author: (@Composable () -> Unit)? = null,
    avatar: (@Composable () -> Unit)? = null,
    time: (@Composable () -> Unit)? = null,
    status: WerewolfMessageBubbleStatus? = null,
    onRetry: (() -> Unit)? = null,
    edited: Boolean = false,
    pinned: Boolean = false,
    forwarded: Boolean = false,
    grouped: Boolean = false,
    reactions: List<WerewolfMessageReaction> = emptyList(),
    onReactionToggle: ((String) -> Unit)? = null,
    labels: WerewolfMessageBubbleLabels = WerewolfMessageBubbleLabels.from(LocalWerewolfStrings.current),
    content: @Composable () -> Unit,
) {
    val t = LocalWerewolf.current
    val rootFontFamily = t.fontFamilySans
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val reduced = rememberReduceMotion()
    val settled = reduced || LocalInspectionMode.current
    val appearAlpha = remember { Animatable(if (settled) 1f else 0f) }
    LaunchedEffect(Unit) {
        appearAlpha.animateTo(1f, animationSpec = if (reduced) snap() else tween(durationMillis = t.durationMediumMs, easing = t.easeEnter.toCubicBezierEasing()))
    }

    // werewolf:property=bubble.background-color
    val bubbleBackgroundColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.colorBackgroundSurface
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> t.colorAccent
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> null
    }
    // werewolf:property=bubble.border-color
    val bubbleBorderColor: Color? = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.colorBorder
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> null
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> null
    }
    // werewolf:property=bubble.border-radius
    val bubbleBorderRadius: Dp? = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.radiusContainer
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> t.radiusContainer
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> null
    }
    // werewolf:property=bubble.border-width
    val bubbleBorderWidth: Dp? = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.borderWidth
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> null
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> null
    }
    // werewolf:property=bubble.color
    val bubbleColor: Color = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.colorTextPrimary
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> t.colorTextOnAccent
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> t.colorTextPrimary
    }
    // werewolf:property=bubble.padding-block
    val bubblePaddingBlock: Dp? = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.spacingSm
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> t.spacingSm
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> null
    }
    // werewolf:property=bubble.padding-inline
    val bubblePaddingInline: Dp? = when (variant) {
        // werewolf:variant=default
        WerewolfMessageBubbleVariant.Default -> t.spacingMd
        // werewolf:variant=accent
        WerewolfMessageBubbleVariant.Accent -> t.spacingMd
        // werewolf:variant=plain
        WerewolfMessageBubbleVariant.Plain -> null
    }

    val isEnd = side == WerewolfMessageBubbleSide.End
    val hasFooter = time != null || status != null || edited || pinned
    val bubbleShape = bubbleBorderRadius?.let { werewolfCornerShape(it) }
    val sansFamily = fonts.resolve(WerewolfFontRole.Sans)

    val avatarSlot: @Composable () -> Unit = {
        if (avatar != null) {
            Box(
                modifier = Modifier.width(t.spacing2xl).clearAndSetSemantics { },
                contentAlignment = Alignment.TopCenter,
            ) {
                if (!grouped) avatar()
            }
        }
    }

    val bodyColumn: @Composable (Modifier) -> Unit = { bodyModifier ->
        Column(
            modifier = bodyModifier.semantics(mergeDescendants = true) { },
            horizontalAlignment = if (isEnd) Alignment.End else Alignment.Start,
            verticalArrangement = Arrangement.spacedBy(t.spacingXs),
        ) {
            if (author != null && !grouped) {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides t.colorTextSecondary,
                    LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = t.fontSizeXs, fontWeight = werewolfFontWeight(t.fontWeightMedium)),
                ) {
                    author()
                }
            }
            if (forwarded) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(t.spacing2xs),
                ) {
                    Image(
                        imageVector = icons.arrowForwardUp,
                        contentDescription = null,
                        modifier = Modifier.size(t.sizeIconSm),
                        colorFilter = ColorFilter.tint(t.colorIconSecondary),
                    )
                    CompositionLocalProvider(
                        LocalWerewolfContentColor provides t.colorTextTertiary,
                        LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = t.fontSizeXs),
                    ) {
                        WerewolfText(labels.forwarded)
                    }
                }
            }
            var contentModifier: Modifier = Modifier
            if (bubbleShape != null && bubbleBackgroundColor != null) {
                contentModifier = contentModifier.background(bubbleBackgroundColor, bubbleShape)
            }
            if (bubbleShape != null && bubbleBorderColor != null && bubbleBorderWidth != null) {
                contentModifier = contentModifier.border(bubbleBorderWidth, bubbleBorderColor, bubbleShape)
            }
            if (bubblePaddingInline != null && bubblePaddingBlock != null) {
                contentModifier = contentModifier.padding(horizontal = bubblePaddingInline, vertical = bubblePaddingBlock)
            }
            Box(modifier = contentModifier) {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides bubbleColor,
                    LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = t.fontSizeSm),
                ) {
                    content()
                }
            }
            if (reactions.isNotEmpty()) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
                    verticalArrangement = Arrangement.spacedBy(t.spacingXs),
                ) {
                    for (reaction in reactions) {
                        val chipShape = werewolfCornerShape(t.radiusFull)
                        val chipBg = if (reaction.reacted) t.colorAccentMuted else t.colorBackgroundSurface
                        val chipFg = if (reaction.reacted) t.colorTextOnMuted else t.colorTextSecondary
                        val interactionSource = remember(reaction.emoji) { MutableInteractionSource() }
                        val pressed by interactionSource.collectIsPressedAsState()
                        val hovered by interactionSource.collectIsHoveredAsState()
                        val focused by interactionSource.collectIsFocusedAsState()
                        var chipModifier: Modifier = Modifier
                        if (onReactionToggle != null) {
                            chipModifier = chipModifier
                                .toggleable(
                                    value = reaction.reacted,
                                    interactionSource = interactionSource,
                                    indication = null,
                                    role = Role.Checkbox,
                                    onValueChange = { onReactionToggle(reaction.emoji) },
                                )
                                .werewolfHitArea()
                                .werewolfFocusRing(focused, chipShape)
                                .werewolfPressScale(pressed)
                        }
                        Box(modifier = chipModifier, contentAlignment = Alignment.Center) {
                            var pillModifier = Modifier
                                .heightIn(min = t.sizeInlineMd)
                                .background(chipBg, chipShape)
                            if (!reaction.reacted) {
                                pillModifier = pillModifier.border(t.borderWidth, t.colorBorder, chipShape)
                            }
                            if (onReactionToggle != null) {
                                pillModifier = pillModifier
                                    .werewolfOverlay(t.colorOverlayHover, chipShape, active = hovered)
                                    .werewolfOverlay(t.colorOverlayPressed, chipShape, active = pressed)
                            }
                            Box(
                                modifier = pillModifier.padding(horizontal = t.spacingSm, vertical = t.spacing2xs),
                                contentAlignment = Alignment.Center,
                            ) {
                                CompositionLocalProvider(
                                    LocalWerewolfContentColor provides chipFg,
                                    LocalWerewolfTextStyle provides TextStyle(
                                        fontFamily = sansFamily,
                                        fontSize = t.fontSizeXs,
                                        fontWeight = werewolfFontWeight(t.fontWeightMedium),
                                        fontFeatureSettings = "tnum",
                                    ),
                                ) {
                                    WerewolfText("${reaction.emoji} ${reaction.count}")
                                }
                            }
                        }
                    }
                }
            }
            if (hasFooter) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
                ) {
                    CompositionLocalProvider(
                        LocalWerewolfContentColor provides t.colorTextTertiary,
                        LocalWerewolfTextStyle provides TextStyle(fontFamily = sansFamily, fontSize = t.fontSizeXs),
                    ) {
                        if (time != null) time()
                        if (edited) WerewolfText(labels.edited)
                        if (pinned) {
                            Image(
                                imageVector = icons.pin,
                                contentDescription = labels.pinned,
                                modifier = Modifier.size(t.sizeIconSm),
                                colorFilter = ColorFilter.tint(t.colorIconSecondary),
                            )
                        }
                        if (status != null) {
                            val statusVector = when (status) {
                                WerewolfMessageBubbleStatus.Sending -> icons.clock
                                WerewolfMessageBubbleStatus.Sent -> icons.check
                                WerewolfMessageBubbleStatus.Delivered -> icons.checkDouble
                                WerewolfMessageBubbleStatus.Read -> icons.checkDouble
                                WerewolfMessageBubbleStatus.Failed -> icons.alertCircle
                            }
                            val statusTint = when (status) {
                                WerewolfMessageBubbleStatus.Read -> t.colorIconAccent
                                WerewolfMessageBubbleStatus.Failed -> t.colorTextDanger
                                else -> t.colorIconSecondary
                            }
                            val statusText = when (status) {
                                WerewolfMessageBubbleStatus.Sending -> labels.sending
                                WerewolfMessageBubbleStatus.Sent -> labels.sent
                                WerewolfMessageBubbleStatus.Delivered -> labels.delivered
                                WerewolfMessageBubbleStatus.Read -> labels.read
                                WerewolfMessageBubbleStatus.Failed -> labels.failed
                            }
                            Row(
                                modifier = Modifier.semantics(mergeDescendants = true) { contentDescription = statusText },
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(t.spacing2xs),
                            ) {
                                Image(
                                    imageVector = statusVector,
                                    contentDescription = null,
                                    modifier = Modifier.size(t.sizeIconSm),
                                    colorFilter = ColorFilter.tint(statusTint),
                                )
                                if (status == WerewolfMessageBubbleStatus.Failed) {
                                    CompositionLocalProvider(LocalWerewolfContentColor provides t.colorTextDanger) {
                                        WerewolfText(labels.failed)
                                    }
                                }
                            }
                        }
                    }
                    if (status == WerewolfMessageBubbleStatus.Failed && onRetry != null) {
                        Box(
                            modifier = Modifier.clickable(role = Role.Button, onClick = onRetry).werewolfHitArea(),
                            contentAlignment = Alignment.Center,
                        ) {
                            CompositionLocalProvider(
                                LocalWerewolfContentColor provides t.colorTextPrimary,
                                LocalWerewolfTextStyle provides TextStyle(
                                    fontFamily = sansFamily,
                                    fontSize = t.fontSizeXs,
                                    fontWeight = werewolfFontWeight(t.fontWeightMedium),
                                    textDecoration = TextDecoration.Underline,
                                ),
                            ) {
                                WerewolfText(labels.retry)
                            }
                        }
                    }
                }
            }
        }
    }

    Row(
        modifier = modifier
            .fillMaxWidth()
            .graphicsLayer {
                alpha = appearAlpha.value
                translationY = (1f - appearAlpha.value) * t.spacingSm.toPx()
            },
        horizontalArrangement = Arrangement.spacedBy(t.spacingSm, if (isEnd) Alignment.End else Alignment.Start),
        verticalAlignment = Alignment.Top,
    ) {
        if (isEnd) {
            if (variant != WerewolfMessageBubbleVariant.Plain) {
                Spacer(modifier = Modifier.widthIn(min = t.spacing3xl))
            }
            bodyColumn(Modifier.weight(1f, fill = false))
            avatarSlot()
        } else {
            avatarSlot()
            bodyColumn(Modifier.weight(1f, fill = false))
            if (variant != WerewolfMessageBubbleVariant.Plain) {
                Spacer(modifier = Modifier.widthIn(min = t.spacing3xl))
            }
        }
    }
}
