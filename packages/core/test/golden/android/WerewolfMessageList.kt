// Generated file, must not be edited by hand. Source: components/message-list.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfIcons
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.WerewolfMessageListLabels
import dev.werewolfui.runtime.WerewolfMessageListTypingUser
import dev.werewolfui.runtime.WerewolfMessageScroll
import dev.werewolfui.runtime.WerewolfTypingDots
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing
import dev.werewolfui.runtime.werewolfConversationTextStyle
import dev.werewolfui.runtime.werewolfIconMdFrame

enum class WerewolfMessageListTypingVariant {
    Default,
    Plain,
}

@Composable
fun WerewolfMessageList(
    label: String,
    modifier: Modifier = Modifier,
    typing: Boolean = false,
    typingUsers: List<WerewolfMessageListTypingUser> = emptyList(),
    typingLabel: String? = null,
    typingAvatar: (@Composable () -> Unit)? = null,
    typingVariant: WerewolfMessageListTypingVariant = WerewolfMessageListTypingVariant.Default,
    stickToBottom: Boolean = true,
    labels: WerewolfMessageListLabels = WerewolfMessageListLabels.from(LocalWerewolfStrings.current),
    content: @Composable ColumnScope.() -> Unit,
) {
    val t = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val reduced = rememberReduceMotion()
    val isTyping = typing || typingUsers.isNotEmpty()
    val typingNames = typingUsers.map { it.name }
    val typingWords = typingLabel ?: labels.typing(typingNames)
    val typingAvatars = typingUsers.mapNotNull { it.avatar }
    val dotsHeight = with(LocalDensity.current) { t.lineHeightSm.toDp() }
    val typingTextStyle = werewolfConversationTextStyle(t.fontSizeXs, smallLineHeight = true).copy(color = t.colorTextSecondary)
    WerewolfMessageScroll(
        label = label,
        modifier = modifier,
        stickToBottom = stickToBottom,
        contentGap = t.spacingMd,
        contentPadding = t.spacingMd,
        viewportCornerRadius = t.radiusContainer,
        jumpPadding = t.spacingMd,
        jumpDurationMs = t.durationFastMs,
        jumpEasing = t.easeStandard,
        jumpButton = { jump ->
            WerewolfButton(
                onClick = jump,
                variant = WerewolfButtonVariant.Secondary,
                size = WerewolfButtonSize.Sm,
                iconOnly = true,
                accessibilityLabel = labels.jumpToLatest,
            ) {
                Image(
                    imageVector = icons.arrowDown,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(LocalWerewolfContentColor.current),
                    modifier = Modifier.werewolfIconMdFrame(),
                )
            }
        },
    ) {
        content()
        AnimatedVisibility(
            visible = isTyping,
            enter = fadeIn(if (reduced) snap() else tween(durationMillis = t.durationMediumMs, easing = t.easeEnter.toCubicBezierEasing())),
            exit = fadeOut(if (reduced) snap() else tween(durationMillis = t.durationMediumMs, easing = t.easeEnter.toCubicBezierEasing())),
        ) {
            Row(
                modifier = Modifier.semantics(mergeDescendants = true) {
                    contentDescription = typingWords
                    liveRegion = LiveRegionMode.Polite
                },
                horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
                verticalAlignment = Alignment.Top,
            ) {
                if (typingAvatar != null || typingAvatars.isNotEmpty()) {
                    Box(modifier = Modifier.widthIn(min = t.spacing2xl), contentAlignment = Alignment.TopCenter) {
                        when {
                            typingAvatar != null -> typingAvatar()
                            typingAvatars.size > 1 -> WerewolfAvatarStack(count = typingAvatars.size, size = WerewolfAvatarStackSize.Sm) { index -> typingAvatars[index]() }
                            else -> typingAvatars.first()()
                        }
                    }
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                val bubbleModifier = if (typingVariant == WerewolfMessageListTypingVariant.Plain) {
                    Modifier.padding(vertical = t.spacingSm)
                } else {
                    val shape = RoundedCornerShape(t.radiusContainer)
                    Modifier
                        .background(color = t.colorBackgroundSurface, shape = shape)
                        .border(width = t.borderWidth, color = t.colorBorder, shape = shape)
                        .padding(horizontal = t.spacingMd, vertical = t.spacingSm)
                }
                Box(modifier = bubbleModifier, contentAlignment = Alignment.Center) {
                    CompositionLocalProvider(LocalWerewolfContentColor provides t.colorIconSecondary) {
                        WerewolfTypingDots(modifier = Modifier.height(dotsHeight), spacing = t.spacingXs, dotSize = t.spacingXs + t.spacing2xs)
                    }
                }
                if (typingNames.isNotEmpty()) {
                    BasicText(
                        text = typingWords,
                        style = typingTextStyle,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                }
            }
        }
    }
}
