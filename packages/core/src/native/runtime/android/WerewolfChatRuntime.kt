// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics

@Composable
fun WerewolfTypingDots(modifier: Modifier = Modifier) {
    val theme = LocalWerewolf.current
    val color = LocalWerewolfContentColor.current
    val reduced = rememberReduceMotion()
    val transition = rememberInfiniteTransition(label = "werewolfTypingDots")
    val duration = (theme.durationLoopMs / 2).coerceAtLeast(1)
    val alphas = List(3) { index ->
        val value by transition.animateFloat(
            initialValue = 1f,
            targetValue = 0.35f,
            animationSpec = infiniteRepeatable(
                animation = tween(durationMillis = duration, easing = FastOutSlowInEasing),
                repeatMode = RepeatMode.Reverse,
                initialStartOffset = StartOffset((theme.durationLoopMs * index * 0.15f).toInt()),
            ),
            label = "werewolfTypingDot$index",
        )
        if (reduced) 1f else value
    }

    Row(
        modifier = modifier.semantics { hideFromAccessibility() },
        horizontalArrangement = Arrangement.spacedBy(theme.spacing2xs),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        alphas.forEach { dotAlpha ->
            Box(
                modifier = Modifier
                    .size(theme.spacingXs)
                    .alpha(dotAlpha)
                    .background(color = color, shape = CircleShape),
            )
        }
    }
}

private const val MAX_UNREAD_BADGE = 99

fun werewolfUnreadBadgeText(count: Int): String = if (count > MAX_UNREAD_BADGE) "${MAX_UNREAD_BADGE}+" else count.toString()

@Composable
fun WerewolfUnreadDot(color: androidx.compose.ui.graphics.Color, modifier: Modifier = Modifier) {
    val theme = LocalWerewolf.current
    Box(
        modifier = modifier
            .size(theme.spacingSm)
            .background(color = color, shape = CircleShape)
            .clearAndSetSemantics {},
    )
}

@Composable
fun WerewolfConversationTrailing(
    modifier: Modifier = Modifier,
    content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit,
) {
    val theme = LocalWerewolf.current
    androidx.compose.foundation.layout.Column(
        modifier = modifier,
        horizontalAlignment = Alignment.End,
        verticalArrangement = Arrangement.spacedBy(theme.spacing2xs),
        content = content,
    )
}

@Composable
fun werewolfConversationTextStyle(
    size: androidx.compose.ui.unit.TextUnit,
    weight: Float? = null,
    smallLineHeight: Boolean = false,
): androidx.compose.ui.text.TextStyle {
    val theme = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    return fonts.textStyle(
        WerewolfFontRole.Sans,
        size,
        weight ?: theme.fontWeightRegular,
        if (smallLineHeight) theme.lineHeightXs else theme.lineHeightSm,
    )
}
