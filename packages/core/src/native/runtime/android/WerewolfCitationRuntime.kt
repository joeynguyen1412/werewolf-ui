// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.net.Uri
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import dev.werewolfui.tokens.WerewolfEasing

fun werewolfCitationDeriveDomain(href: String): String {
    val trimmed = href.trim()
    if (trimmed.isEmpty()) return ""
    val host = runCatching { Uri.parse(trimmed).host }.getOrNull()
    if (!host.isNullOrEmpty()) {
        return stripWwwPrefix(host)
    }
    if (trimmed.startsWith("/")) return trimmed
    val withoutScheme = when {
        trimmed.startsWith("https://", ignoreCase = true) -> trimmed.substring(8)
        trimmed.startsWith("http://", ignoreCase = true) -> trimmed.substring(7)
        else -> trimmed
    }
    val clean = stripWwwPrefix(withoutScheme)
    val stop = clean.indexOfFirst { it == '/' || it == '?' || it == '#' }
    val extracted = if (stop >= 0) clean.substring(0, stop) else clean
    return extracted.ifEmpty { trimmed }
}

fun werewolfCitationSafeHref(href: String): String? {
    val trimmed = href.trim()
    if (trimmed.isEmpty()) return null
    val normalized = buildString(trimmed.length) {
        for (ch in trimmed) {
            if (!ch.isISOControl() && !ch.isWhitespace()) append(ch)
        }
    }.lowercase()
    if (normalized.startsWith("javascript:") || normalized.startsWith("vbscript:") || normalized.startsWith("data:")) {
        return null
    }
    return trimmed
}

private fun stripWwwPrefix(host: String): String =
    if (host.startsWith("www.", ignoreCase = true)) host.substring(4) else host

internal class WerewolfCitationStyle(
    val rootMinHeight: Dp,
    val rootRadius: Dp,
    val rootBackgroundColor: Color,
    val rootTextColor: Color,
    val rootFontSize: TextUnit,
    val rootFontWeight: Float,
    val rootPaddingInline: Dp,
    val rootGap: Dp,
    val rootHoverOverlay: Color,
    val rootPressedOverlay: Color,
    val rootTransitionDurationMs: Int,
    val rootTransitionEasing: WerewolfEasing,
    val contentGap: Dp,
    val domainFontSize: TextUnit,
    val domainColor: Color,
    val domainGap: Dp,
    val linkRadius: Dp,
    val linkFontSize: TextUnit,
    val linkFontWeight: Float,
    val linkColor: Color,
    val linkTransitionDurationMs: Int,
    val linkTransitionEasing: WerewolfEasing,
    val snippetFontSize: TextUnit,
    val snippetColor: Color,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
)

@Composable
internal fun WerewolfCitationTrigger(
    index: String?,
    title: String,
    resolvedDomain: String,
    showDomain: Boolean,
    accessibilityLabel: String?,
    style: WerewolfCitationStyle,
    onPress: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val fonts = LocalWerewolfFonts.current
    val interactions = remember { MutableInteractionSource() }
    val hovered by interactions.collectIsHoveredAsState()
    val pressed by interactions.collectIsPressedAsState()
    val focused by interactions.collectIsFocusedAsState()

    val hasIndex = !index.isNullOrEmpty()
    val shape = werewolfCornerShape(style.rootRadius)
    val overlayColor = when {
        pressed -> style.rootPressedOverlay
        hovered -> style.rootHoverOverlay
        else -> Color.Transparent
    }
    val overlayActive = pressed || hovered
    val defaultLabel = if (resolvedDomain.isEmpty()) title else "$title ($resolvedDomain)"
    val a11yLabel = accessibilityLabel ?: defaultLabel
    val textStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Mono),
        fontSize = style.rootFontSize,
        fontWeight = werewolfFontWeight(style.rootFontWeight),
        color = style.rootTextColor,
    )

    Row(
        modifier = modifier
            .werewolfHitArea()
            .werewolfFocusRing(color = if (focused) style.focusRingColor else null, shape = shape)
            .clip(shape)
            .background(style.rootBackgroundColor, shape)
            .werewolfOverlay(overlayColor, shape, active = overlayActive)
            .hoverable(interactionSource = interactions)
            .clickable(
                role = Role.Button,
                interactionSource = interactions,
                indication = null,
                onClick = onPress,
            )
            .semantics { contentDescription = a11yLabel }
            .heightIn(min = style.rootMinHeight)
            .padding(horizontal = style.rootPaddingInline),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(style.rootGap, Alignment.CenterHorizontally),
    ) {
        if (hasIndex) {
            BasicText(
                text = "[$index]",
                style = textStyle,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.clearAndSetSemantics {},
            )
        }
        if ((showDomain || !hasIndex) && resolvedDomain.isNotEmpty()) {
            BasicText(
                text = resolvedDomain,
                style = textStyle,
                maxLines = 1,
                softWrap = false,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.clearAndSetSemantics {},
            )
        }
    }
}

@Composable
internal fun WerewolfCitationContent(
    title: String,
    href: String,
    resolvedDomain: String,
    snippet: String?,
    style: WerewolfCitationStyle,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val uriHandler = LocalUriHandler.current

    val linkInteractions = remember { MutableInteractionSource() }
    val linkFocused by linkInteractions.collectIsFocusedAsState()
    val linkShape = werewolfCornerShape(style.linkRadius)

    val domainStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.domainFontSize,
        color = style.domainColor,
    )
    val linkStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.linkFontSize,
        fontWeight = werewolfFontWeight(style.linkFontWeight),
        color = style.linkColor,
        textDecoration = TextDecoration.Underline,
    )
    val snippetStyle = TextStyle(
        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
        fontSize = style.snippetFontSize,
        color = style.snippetColor,
    )

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(style.contentGap),
    ) {
        if (resolvedDomain.isNotEmpty()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(style.domainGap),
            ) {
                BasicText(
                    text = resolvedDomain,
                    style = domainStyle,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                )
                Image(
                    imageVector = icons.externalLink,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(style.domainColor),
                    modifier = Modifier
                        .size(t.sizeIconMd)
                        .clearAndSetSemantics {},
                )
            }
        }

        Box(
            modifier = Modifier
                .werewolfHitArea()
                .werewolfFocusRing(color = if (linkFocused) style.focusRingColor else null, shape = linkShape)
                .clip(linkShape)
                .clickable(
                    role = Role.Button,
                    interactionSource = linkInteractions,
                    indication = null,
                ) {
                    val safe = werewolfCitationSafeHref(href) ?: return@clickable
                    runCatching { uriHandler.openUri(safe) }
                },
        ) {
            BasicText(text = title, style = linkStyle)
        }

        if (!snippet.isNullOrEmpty()) {
            BasicText(text = snippet, style = snippetStyle)
        }
    }
}
