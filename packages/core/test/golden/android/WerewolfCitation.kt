// Generated file, must not be edited by hand. Source: components/citation.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import dev.werewolfui.runtime.LocalWerewolf
import dev.werewolfui.runtime.WerewolfCitationContent
import dev.werewolfui.runtime.WerewolfCitationStyle
import dev.werewolfui.runtime.WerewolfCitationTrigger
import dev.werewolfui.runtime.WerewolfOverlaySide
import dev.werewolfui.runtime.werewolfCitationDeriveDomain

@Composable
fun WerewolfCitation(
    title: String,
    href: String,
    modifier: Modifier = Modifier,
    index: String? = null,
    domain: String? = null,
    snippet: String? = null,
    showDomain: Boolean = false,
    open: Boolean? = null,
    defaultOpen: Boolean = false,
    onOpenChange: ((Boolean) -> Unit)? = null,
    accessibilityLabel: String? = null,
) {
    val t = LocalWerewolf.current
    t.fontFamilyMono.let {}
    t.fontFamilySans.let {}
    var storedOpen by remember { mutableStateOf(defaultOpen) }
    val isOpen = open ?: storedOpen
    val setOpen: (Boolean) -> Unit = { next ->
        if (open == null) storedOpen = next
        onOpenChange?.invoke(next)
    }
    val resolvedDomain = remember(domain, href) {
        domain?.takeIf { it.isNotEmpty() } ?: werewolfCitationDeriveDomain(href)
    }
    val style = WerewolfCitationStyle(
        rootMinHeight = t.sizeInlineSm,
        rootRadius = t.radiusFull,
        rootBackgroundColor = t.colorBackgroundGray,
        rootTextColor = t.colorTextSecondary,
        rootFontSize = t.fontSizeXs,
        rootFontWeight = t.fontWeightMedium,
        rootPaddingInline = t.spacingXs,
        rootGap = t.spacing2xs,
        rootHoverOverlay = t.colorOverlayHover,
        rootPressedOverlay = t.colorOverlayPressed,
        rootTransitionDurationMs = t.durationFastMs,
        rootTransitionEasing = t.easeStandard,
        contentGap = t.spacingXs,
        domainFontSize = t.fontSizeXs,
        domainColor = t.colorTextTertiary,
        domainGap = t.spacingSm,
        linkRadius = t.radiusInner,
        linkFontSize = t.fontSizeSm,
        linkFontWeight = t.fontWeightMedium,
        linkColor = t.colorTextPrimary,
        linkTransitionDurationMs = t.durationFastMs,
        linkTransitionEasing = t.easeStandard,
        snippetFontSize = t.fontSizeXs,
        snippetColor = t.colorTextSecondary,
        focusRingColor = t.colorFocusRing,
        focusRingWidth = t.outlineWidthFocusRing,
        focusRingOffset = t.outlineOffsetFocusRing,
    )
    WerewolfPopover(
        open = isOpen,
        onOpenChange = setOpen,
        modifier = modifier,
        side = WerewolfOverlaySide.Bottom,
        trigger = {
            WerewolfCitationTrigger(
                index = index,
                title = title,
                resolvedDomain = resolvedDomain,
                showDomain = showDomain,
                accessibilityLabel = accessibilityLabel,
                style = style,
                onPress = { setOpen(!isOpen) },
            )
        },
        content = {
            WerewolfCitationContent(
                title = title,
                href = href,
                resolvedDomain = resolvedDomain,
                snippet = snippet,
                style = style,
            )
        },
    )
}
