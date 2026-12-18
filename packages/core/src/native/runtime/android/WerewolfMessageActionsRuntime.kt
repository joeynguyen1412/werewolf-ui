// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathBuilder
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfEasing
import dev.werewolfui.tokens.WerewolfShadowLayer

private const val MESSAGE_ACTIONS_HAPTIC_THROTTLE_MS = 50L

object WerewolfMessageActionsDefaults {
    val quickReactions: List<String> = listOf("👍", "❤️", "😂", "😮", "😢", "🙏")
}

@Immutable
data class WerewolfMessageActionsLabels(
    val toolbar: String = WerewolfStrings().messageActions,
    val react: String = WerewolfStrings().react,
    val reply: String = WerewolfStrings().reply,
    val forward: String = WerewolfStrings().forward,
    val pin: String = WerewolfStrings().pin,
    val select: String = WerewolfStrings().select,
    val moreReactions: String = WerewolfStrings().moreReactions,
    val quickReactions: String = WerewolfStrings().quickReactions,
    val emojiPicker: WerewolfEmojiPickerLabels = WerewolfEmojiPickerLabels(),
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfMessageActionsLabels = WerewolfMessageActionsLabels(
            toolbar = strings.messageActions,
            react = strings.react,
            reply = strings.reply,
            forward = strings.forward,
            pin = strings.pin,
            select = strings.select,
            moreReactions = strings.moreReactions,
            quickReactions = strings.quickReactions,
            emojiPicker = WerewolfEmojiPickerLabels.from(strings),
        )
    }
}

internal class WerewolfMessageActionsStyle(
    val rootFontFamily: String,
    val rootGap: Dp,
    val rootRadius: Dp,
    val rootBackgroundColor: Color,
    val rootPadding: Dp,
    val rootShadow: List<WerewolfShadowLayer>,
    val rootRingColor: Color,
    val reactionRadius: Dp,
    val reactionFontSize: TextUnit,
    val reactionHoverOverlay: Color,
    val reactionPressedOverlay: Color,
    val reactionScalePressed: Float,
    val reactionTransitionDurationMs: Int,
    val reactionTransitionEasing: WerewolfEasing,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
)

private val messageActionsEmojiNames: Map<String, String> by lazy {
    buildMap {
        for (category in WerewolfEmojiData.categories) {
            for (item in category.emojis) {
                putIfAbsent(item.emoji, item.name)
            }
        }
    }
}

// Reply points back toward the start of the line and forward toward its end, so both mirror in a right-to-left layout.
private fun actionGlyph(name: String, autoMirror: Boolean = false, draw: PathBuilder.() -> Unit): ImageVector =
    ImageVector.Builder(
        name = name,
        defaultWidth = WerewolfIconMetrics.Viewport,
        defaultHeight = WerewolfIconMetrics.Viewport,
        viewportWidth = WerewolfIconMetrics.ViewportPx,
        viewportHeight = WerewolfIconMetrics.ViewportPx,
        autoMirror = autoMirror,
    ).apply {
        path(
            stroke = SolidColor(Color.Black),
            strokeLineWidth = WerewolfIconMetrics.StrokeWidthPx,
            strokeLineCap = StrokeCap.Round,
            strokeLineJoin = StrokeJoin.Round,
            pathBuilder = draw,
        )
    }.build()

private object WerewolfMessageActionIcons {
    val reply: ImageVector by lazy {
        actionGlyph("WerewolfMessageReply", autoMirror = true) {
            moveTo(9f, 14f)
            lineTo(4f, 9f)
            lineTo(9f, 4f)
            moveTo(4f, 9f)
            horizontalLineTo(15f)
            curveTo(18.314f, 9f, 21f, 11.686f, 21f, 15f)
            curveTo(21f, 18.314f, 18.314f, 21f, 15f, 21f)
            horizontalLineTo(11f)
        }
    }

    val forward: ImageVector by lazy {
        actionGlyph("WerewolfMessageForward", autoMirror = true) {
            moveTo(15f, 14f)
            lineTo(20f, 9f)
            lineTo(15f, 4f)
            moveTo(20f, 9f)
            horizontalLineTo(9f)
            curveTo(5.686f, 9f, 3f, 11.686f, 3f, 15f)
            curveTo(3f, 18.314f, 5.686f, 21f, 9f, 21f)
            horizontalLineTo(13f)
        }
    }

    val pin: ImageVector by lazy {
        actionGlyph("WerewolfMessagePin") {
            moveTo(15f, 4.5f)
            lineTo(11f, 8.5f)
            lineTo(7f, 10f)
            lineTo(5.5f, 11.5f)
            lineTo(12.5f, 18.5f)
            lineTo(14f, 17f)
            lineTo(15.5f, 13f)
            lineTo(19.5f, 9f)
            close()
            moveTo(9f, 15f)
            lineTo(4.5f, 19.5f)
            moveTo(14.5f, 4f)
            lineTo(20f, 9.5f)
        }
    }

    val pinFilled: ImageVector by lazy {
        ImageVector.Builder(
            name = "WerewolfMessagePinFilled",
            defaultWidth = WerewolfIconMetrics.Viewport,
            defaultHeight = WerewolfIconMetrics.Viewport,
            viewportWidth = WerewolfIconMetrics.ViewportPx,
            viewportHeight = WerewolfIconMetrics.ViewportPx,
        ).apply {
            path(fill = SolidColor(Color.Black)) {
                moveTo(15.113f, 3.21f)
                lineTo(14.078f, 4.245f)
                lineTo(15f, 5.167f)
                lineTo(11.293f, 8.874f)
                lineTo(7.172f, 10.42f)
                lineTo(5.293f, 12.299f)
                lineTo(8.586f, 15.592f)
                lineTo(4.293f, 19.885f)
                lineTo(5.707f, 21.299f)
                lineTo(10f, 17.006f)
                lineTo(13.293f, 20.299f)
                lineTo(15.172f, 18.42f)
                lineTo(16.718f, 14.299f)
                lineTo(20.425f, 10.592f)
                lineTo(21.347f, 11.514f)
                lineTo(22.382f, 10.479f)
                close()
            }
        }.build()
    }

    val select: ImageVector by lazy {
        actionGlyph("WerewolfMessageSelect") {
            moveTo(9f, 11f)
            lineTo(12f, 14f)
            lineTo(20f, 6f)
            moveTo(20f, 12f)
            verticalLineTo(18f)
            curveTo(20f, 19.105f, 19.105f, 20f, 18f, 20f)
            horizontalLineTo(6f)
            curveTo(4.895f, 20f, 4f, 19.105f, 4f, 18f)
            verticalLineTo(6f)
            curveTo(4f, 4.895f, 4.895f, 4f, 6f, 4f)
            horizontalLineTo(15f)
        }
    }
}

private object WerewolfIconMetrics {
    val Viewport: Dp = 24.dp
    const val ViewportPx: Float = 24f
    const val StrokeWidthPx: Float = 2f
}

@Composable
internal fun WerewolfMessageActionsHost(
    onReact: ((String) -> Unit)?,
    quickReactions: List<String>,
    frequentEmoji: List<String>?,
    onReply: (() -> Unit)?,
    onForward: (() -> Unit)?,
    pinned: Boolean,
    onPinnedChange: ((Boolean) -> Unit)?,
    onSelect: (() -> Unit)?,
    sections: List<WerewolfMenuSection>,
    labels: WerewolfMessageActionsLabels,
    disabled: Boolean,
    haptics: Boolean,
    onOpenChange: ((Boolean) -> Unit)?,
    style: WerewolfMessageActionsStyle,
    modifier: Modifier = Modifier,
    pickerSheet: @Composable (open: Boolean, onOpenChange: (Boolean) -> Unit, onSelect: (String) -> Unit) -> Unit,
    content: @Composable () -> Unit,
) {
    val theme = LocalWerewolf.current
    val haptic = LocalHapticFeedback.current
    var open by remember { mutableStateOf(false) }
    var pickerOpen by remember { mutableStateOf(false) }
    var windowOffset by remember { mutableStateOf(Offset.Zero) }
    var anchorBounds by remember { mutableStateOf<Rect?>(null) }
    var lastHapticAt by remember { mutableStateOf(0L) }

    val builtInItems = remember(onReply, onForward, pinned, onPinnedChange, onSelect, labels, theme.sizeIconMd) {
        buildList {
            if (onReply != null) {
                add(
                    WerewolfMenuItem(
                        id = "reply",
                        label = labels.reply,
                        leadingIcon = {
                            Image(
                                imageVector = WerewolfMessageActionIcons.reply,
                                contentDescription = null,
                                modifier = Modifier.size(theme.sizeIconMd),
                                colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                            )
                        },
                        onSelect = onReply,
                    ),
                )
            }
            if (onForward != null) {
                add(
                    WerewolfMenuItem(
                        id = "forward",
                        label = labels.forward,
                        leadingIcon = {
                            Image(
                                imageVector = WerewolfMessageActionIcons.forward,
                                contentDescription = null,
                                modifier = Modifier.size(theme.sizeIconMd),
                                colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                            )
                        },
                        onSelect = onForward,
                    ),
                )
            }
            if (onPinnedChange != null) {
                add(
                    WerewolfMenuItem(
                        id = "pin",
                        label = labels.pin,
                        leadingIcon = {
                            Image(
                                imageVector = if (pinned) WerewolfMessageActionIcons.pinFilled else WerewolfMessageActionIcons.pin,
                                contentDescription = null,
                                modifier = Modifier.size(theme.sizeIconMd),
                                colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                            )
                        },
                        onSelect = { onPinnedChange(!pinned) },
                    ),
                )
            }
            if (onSelect != null) {
                add(
                    WerewolfMenuItem(
                        id = "select",
                        label = labels.select,
                        leadingIcon = {
                            Image(
                                imageVector = WerewolfMessageActionIcons.select,
                                contentDescription = null,
                                modifier = Modifier.size(theme.sizeIconMd),
                                colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                            )
                        },
                        onSelect = onSelect,
                    ),
                )
            }
        }
    }

    val allSections = remember(builtInItems, sections) {
        buildList {
            if (builtInItems.isNotEmpty()) add(WerewolfMenuSection(items = builtInItems))
            addAll(sections)
        }
    }

    val accessibilityActions = remember(onReact, labels.react, allSections, disabled) {
        if (disabled) {
            emptyList()
        } else {
            buildList {
                if (onReact != null) {
                    add(
                        CustomAccessibilityAction(label = labels.react) {
                            pickerOpen = true
                            true
                        },
                    )
                }
                for (section in allSections) {
                    for (item in section.items) {
                        if (!item.disabled) {
                            add(
                                CustomAccessibilityAction(label = item.label) {
                                    item.onSelect()
                                    true
                                },
                            )
                        }
                    }
                }
            }
        }
    }

    val hasContent = onReact != null || allSections.isNotEmpty()
    val dismiss = {
        if (open) {
            open = false
            onOpenChange?.invoke(false)
        }
    }

    Box(
        modifier = modifier
            .onGloballyPositioned { coords ->
                windowOffset = coords.positionInWindow()
            }
            .then(
                if (disabled || !hasContent) {
                    Modifier
                } else {
                    Modifier.pointerInput(disabled, haptics, hasContent) {
                        detectTapGestures(
                            onLongPress = { offset ->
                                val px = windowOffset.x + offset.x
                                val py = windowOffset.y + offset.y
                                anchorBounds = Rect(px, py, px + 1f, py + 1f)
                                if (haptics) {
                                    val now = System.currentTimeMillis()
                                    if (now - lastHapticAt >= MESSAGE_ACTIONS_HAPTIC_THROTTLE_MS) {
                                        lastHapticAt = now
                                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                    }
                                }
                                if (!open) {
                                    open = true
                                    onOpenChange?.invoke(true)
                                }
                            },
                        )
                    }
                },
            )
            .semantics {
                if (accessibilityActions.isNotEmpty()) {
                    customActions = accessibilityActions
                }
            },
    ) {
        content()
    }

    WerewolfPresent(
        open = open && !disabled && hasContent,
        layer = WerewolfLayer.Menu,
        title = labels.toolbar,
        onDismissRequest = dismiss,
        dismissOnScrim = true,
        modal = false,
        side = WerewolfOverlaySide.Bottom,
        align = WerewolfOverlayAlign.Start,
        anchorBounds = anchorBounds,
    ) {
        WerewolfMenuContent(
            sections = allSections,
            onDismiss = dismiss,
            header = if (onReact != null) {
                {
                    WerewolfMessageActionsQuickStrip(
                        quickReactions = quickReactions,
                        labels = labels,
                        style = style,
                        onReact = { emoji ->
                            onReact(emoji)
                            dismiss()
                        },
                        onOpenPicker = {
                            dismiss()
                            pickerOpen = true
                        },
                    )
                }
            } else {
                null
            },
        )
    }

    if (onReact != null) {
        pickerSheet(pickerOpen, { pickerOpen = it }) { emoji ->
            onReact(emoji)
            pickerOpen = false
        }
    }
}

@Composable
private fun WerewolfMessageActionsQuickStrip(
    quickReactions: List<String>,
    labels: WerewolfMessageActionsLabels,
    style: WerewolfMessageActionsStyle,
    onReact: (String) -> Unit,
    onOpenPicker: () -> Unit,
) {
    val theme = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val reduced = rememberReduceMotion()
    val reactionShape = werewolfCornerShape(style.reactionRadius)

    Row(
        modifier = Modifier
            .padding(style.rootPadding)
            .semantics { contentDescription = labels.quickReactions },
        horizontalArrangement = Arrangement.spacedBy(style.rootGap),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        for (emoji in quickReactions) {
            val interaction = remember(emoji) { MutableInteractionSource() }
            val hovered by interaction.collectIsHoveredAsState()
            val pressed by interaction.collectIsPressedAsState()
            val focused by interaction.collectIsFocusedAsState()
            val scale by animateFloatAsState(
                targetValue = if (pressed && !reduced) style.reactionScalePressed else 1f,
                animationSpec = tween(
                    durationMillis = style.reactionTransitionDurationMs,
                    easing = style.reactionTransitionEasing.toCubicBezierEasing(),
                ),
                label = "messageActionReactionScale",
            )
            val overlay = when {
                pressed -> style.reactionPressedOverlay
                hovered -> style.reactionHoverOverlay
                else -> Color.Transparent
            }
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    // No werewolfHitArea in this strip: six 44dp boxes and the More button are wider than the menu, which
                    // squeezed More to nothing. Compose still widens each button's touch bounds to the 48dp minimum.
                    .sizeIn(minWidth = theme.sizeElementMd, minHeight = theme.sizeElementMd)
                    .graphicsLayer {
                        scaleX = scale
                        scaleY = scale
                    }
                    .werewolfFocusRing(visible = focused, shape = reactionShape)
                    .clip(reactionShape)
                    .background(overlay)
                    .hoverable(interactionSource = interaction)
                    .clickable(
                        interactionSource = interaction,
                        indication = null,
                        role = Role.Button,
                        onClick = { onReact(emoji) },
                    )
                    .semantics {
                        contentDescription = messageActionsEmojiNames[emoji] ?: emoji
                    },
            ) {
                BasicText(
                    text = emoji,
                    style = TextStyle(fontSize = style.reactionFontSize),
                )
            }
        }

        val plusInteraction = remember { MutableInteractionSource() }
        val plusHovered by plusInteraction.collectIsHoveredAsState()
        val plusPressed by plusInteraction.collectIsPressedAsState()
        val plusFocused by plusInteraction.collectIsFocusedAsState()
        val plusScale by animateFloatAsState(
            targetValue = if (plusPressed && !reduced) style.reactionScalePressed else 1f,
            animationSpec = tween(
                durationMillis = style.reactionTransitionDurationMs,
                easing = style.reactionTransitionEasing.toCubicBezierEasing(),
            ),
            label = "messageActionMoreReactionsScale",
        )
        val plusOverlay = when {
            plusPressed -> style.reactionPressedOverlay
            plusHovered -> style.reactionHoverOverlay
            else -> Color.Transparent
        }
        Box(
            contentAlignment = Alignment.Center,
            modifier = Modifier
                .sizeIn(minWidth = theme.sizeElementSm, minHeight = theme.sizeElementSm)
                .graphicsLayer {
                    scaleX = plusScale
                    scaleY = plusScale
                }
                .werewolfFocusRing(visible = plusFocused, shape = reactionShape)
                .clip(reactionShape)
                .background(plusOverlay)
                .hoverable(interactionSource = plusInteraction)
                .clickable(
                    interactionSource = plusInteraction,
                    indication = null,
                    role = Role.Button,
                    onClick = onOpenPicker,
                )
                .semantics {
                    contentDescription = labels.moreReactions
                },
        ) {
            Image(
                imageVector = icons.plus,
                contentDescription = null,
                modifier = Modifier.size(theme.sizeIconMd),
                colorFilter = ColorFilter.tint(theme.colorIconPrimary),
            )
        }
    }
}
