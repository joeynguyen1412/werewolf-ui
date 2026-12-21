// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.StartOffset
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.semantics
import kotlinx.coroutines.launch

@Composable
fun WerewolfTypingDots(
    modifier: Modifier = Modifier,
    spacing: androidx.compose.ui.unit.Dp? = null,
    dotSize: androidx.compose.ui.unit.Dp? = null,
) {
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
        horizontalArrangement = Arrangement.spacedBy(spacing ?: theme.spacing2xs),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        alphas.forEach { dotAlpha ->
            Box(
                modifier = Modifier
                    .size(dotSize ?: theme.spacingXs)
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

data class WerewolfMessageListLabels(
    val jumpToLatest: String = WerewolfStrings().jumpToLatest,
    val typing: (List<String>) -> String = { names -> defaultMessageListTyping(names) },
) {
    companion object {
        fun from(strings: WerewolfStrings): WerewolfMessageListLabels = WerewolfMessageListLabels(
            jumpToLatest = strings.jumpToLatest,
            typing = { names -> defaultMessageListTyping(names, strings) },
        )

        fun defaultMessageListTyping(
            names: List<String>,
            strings: WerewolfStrings = WerewolfStrings(),
        ): String = when (names.size) {
            0 -> strings.typing
            1 -> strings.typingOne.replace("{name}", names[0])
            2 -> strings.typingTwo
                .replace("{first}", names[0])
                .replace("{second}", names[1])
            3 -> strings.typingThree
                .replace("{first}", names[0])
                .replace("{second}", names[1])
                .replace("{third}", names[2])
            else -> strings.typingMany
                .replace("{first}", names[0])
                .replace("{second}", names[1])
                .replace("{count}", (names.size - 2).toString())
        }
    }
}

data class WerewolfMessageListTypingUser(
    val name: String,
    val avatar: (@Composable () -> Unit)? = null,
)

@Composable
fun WerewolfMessageScroll(
    label: String,
    modifier: Modifier = Modifier,
    stickToBottom: Boolean = true,
    contentGap: androidx.compose.ui.unit.Dp,
    contentPadding: androidx.compose.ui.unit.Dp,
    viewportCornerRadius: androidx.compose.ui.unit.Dp,
    jumpPadding: androidx.compose.ui.unit.Dp,
    jumpDurationMs: Int,
    jumpEasing: dev.werewolfui.tokens.WerewolfEasing,
    jumpButton: @Composable (onClick: () -> Unit) -> Unit,
    content: @Composable ColumnScope.() -> Unit,
) {
    val theme = LocalWerewolf.current
    val reduced = rememberReduceMotion()
    val scrollState = rememberScrollState()
    val scope = rememberCoroutineScope()
    val density = LocalDensity.current
    val thresholdPx = remember(density, theme.sizeElementMd) {
        with(density) { theme.sizeElementMd.roundToPx() }
    }
    val atEnd by remember {
        derivedStateOf {
            scrollState.maxValue - scrollState.value <= thresholdPx
        }
    }
    var wasAtEnd by remember { mutableStateOf(true) }

    LaunchedEffect(Unit) {
        scrollState.scrollTo(scrollState.maxValue)
    }

    LaunchedEffect(atEnd, scrollState.isScrollInProgress) {
        if (scrollState.isScrollInProgress || atEnd) {
            wasAtEnd = atEnd
        }
    }

    LaunchedEffect(scrollState.maxValue) {
        if (stickToBottom && wasAtEnd) {
            scrollState.scrollTo(scrollState.maxValue)
        }
    }

    val away = !atEnd && scrollState.maxValue > 0
    val jumpAlpha by animateFloatAsState(
        targetValue = if (away) 1f else 0f,
        animationSpec = if (reduced) {
            snap()
        } else {
            tween(durationMillis = jumpDurationMs, easing = jumpEasing.toCubicBezierEasing())
        },
        label = "werewolfMessageJumpAlpha",
    )

    Box(
        modifier = modifier
            .clip(RoundedCornerShape(viewportCornerRadius))
            .semantics { contentDescription = label },
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .padding(contentPadding),
            verticalArrangement = Arrangement.spacedBy(contentGap),
            content = content,
        )
        if (jumpAlpha > 0f) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = jumpPadding)
                    .alpha(jumpAlpha)
                    .then(if (away) Modifier else Modifier.clearAndSetSemantics {}),
            ) {
                jumpButton {
                    if (away) {
                        wasAtEnd = true
                        scope.launch {
                            if (reduced) {
                                scrollState.scrollTo(scrollState.maxValue)
                            } else {
                                scrollState.animateScrollTo(scrollState.maxValue)
                            }
                        }
                    }
                }
            }
        }
    }
}
