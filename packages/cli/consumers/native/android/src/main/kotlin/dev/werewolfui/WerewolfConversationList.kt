// Generated file, must not be edited by hand. Source: components/conversation-list.spec.json (werewolf-ui 0.1.0-beta.9).
package dev.werewolfui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextOverflow
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.LocalWerewolfContentColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfLineLimit
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.LocalWerewolfTextStyle
import dev.werewolfui.runtime.WerewolfConversationTrailing
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.WerewolfListAction
import dev.werewolfui.runtime.WerewolfTypingDots
import dev.werewolfui.runtime.WerewolfUnreadDot
import dev.werewolfui.runtime.werewolfConversationTextStyle
import dev.werewolfui.runtime.werewolfFontWeight
import dev.werewolfui.runtime.werewolfHitArea
import dev.werewolfui.runtime.werewolfUnreadBadgeText

@Composable
fun WerewolfConversationList(
    label: String,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    WerewolfList(
        label = label,
        modifier = modifier,
        variant = WerewolfListVariant.Grouped,
        content = content,
    )
}

@Composable
fun WerewolfConversationListItem(
    title: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    active: Boolean = false,
    avatar: (@Composable () -> Unit)? = null,
    preview: (@Composable () -> Unit)? = null,
    time: (@Composable () -> Unit)? = null,
    typing: Boolean = false,
    typingLabel: String? = null,
    unread: Int? = null,
    unreadDot: Boolean = false,
    enabled: Boolean = true,
    leadingActions: List<WerewolfListAction> = emptyList(),
    trailingActions: List<WerewolfListAction> = emptyList(),
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val strings = LocalWerewolfStrings.current
    val lineLimit = LocalWerewolfLineLimit.current
    val count = unread?.takeIf { it > 0 }
    val isUnread = count != null || unreadDot
    val isTyping = typing || typingLabel != null
    val unreadText = when {
        count == 1 -> strings.unreadMessageSingular
        count != null -> strings.unreadMessagesPlural.replace("{count}", count.toString())
        unreadDot -> strings.unread
        else -> null
    }
    val hitModifier = if (onClick != null) modifier.werewolfHitArea() else modifier
    val rowModifier = if (unreadText != null) {
        hitModifier.semantics { stateDescription = unreadText }
    } else {
        hitModifier
    }
    val titleColor = if (active) t.colorTextOnMuted else t.colorTextPrimary
    val titleStyle = werewolfConversationTextStyle(t.fontSizeSm, if (isUnread) t.fontWeightSemibold else t.fontWeightMedium)
    val previewColor = if (isUnread) t.colorTextPrimary else t.colorTextSecondary
    val previewStyle = werewolfConversationTextStyle(t.fontSizeSm)
    val typingStyle = werewolfConversationTextStyle(t.fontSizeSm).copy(color = t.colorTextSecondary)
    val timeStyle = werewolfConversationTextStyle(t.fontSizeXs, smallLineHeight = true).copy(fontFeatureSettings = "tnum")
    val unreadStyle = TextStyle(
        color = t.colorTextOnAccent,
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = t.fontSizeXs,
        fontWeight = werewolfFontWeight(t.fontWeightMedium),
        fontFeatureSettings = "tnum",
    )
    val supportingSlot: (@Composable () -> Unit)? = when {
        isTyping -> {
            {
                CompositionLocalProvider(LocalWerewolfContentColor provides t.colorTextSecondary) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        WerewolfTypingDots()
                        BasicText(
                            text = typingLabel ?: strings.typing,
                            style = typingStyle,
                            maxLines = lineLimit,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }
        preview != null -> {
            {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides previewColor,
                    LocalWerewolfTextStyle provides previewStyle,
                ) {
                    preview()
                }
            }
        }
        else -> null
    }
    val trailingSlot: (@Composable () -> Unit)? = if (time != null || isUnread) {
        {
            WerewolfConversationTrailing {
                if (time != null) {
                    CompositionLocalProvider(
                        LocalWerewolfContentColor provides t.colorTextTertiary,
                        LocalWerewolfTextStyle provides timeStyle,
                    ) {
                        time()
                    }
                }
                if (count != null) {
                    Box(
                        modifier = Modifier
                            .defaultMinSize(minWidth = t.sizeInlineSm, minHeight = t.sizeInlineSm)
                            .background(color = t.colorAccent, shape = RoundedCornerShape(t.radiusFull))
                            .padding(horizontal = t.spacingXs)
                            .clearAndSetSemantics {},
                        contentAlignment = Alignment.Center,
                    ) {
                        BasicText(
                            text = werewolfUnreadBadgeText(count),
                            style = unreadStyle,
                        )
                    }
                } else if (unreadDot) {
                    WerewolfUnreadDot(color = t.colorAccent)
                }
            }
        }
    } else {
        null
    }
    WerewolfListItem(
        title = {
            CompositionLocalProvider(
                LocalWerewolfContentColor provides titleColor,
                LocalWerewolfTextStyle provides titleStyle,
            ) {
                title()
            }
        },
        modifier = rowModifier,
        onClick = onClick,
        selected = active,
        enabled = enabled,
        leadingActions = leadingActions,
        trailingActions = trailingActions,
        leading = avatar,
        supporting = supportingSlot,
        trailing = trailingSlot,
    )
}
