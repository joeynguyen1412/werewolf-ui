// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle

data class WerewolfBreadcrumbItem(
    val label: String,
    val onClick: (() -> Unit)? = null,
)

private sealed interface BreadcrumbSegment {
    data class Item(val item: WerewolfBreadcrumbItem, val isCurrent: Boolean) : BreadcrumbSegment
    data class Ellipsis(val hidden: List<WerewolfBreadcrumbItem>) : BreadcrumbSegment
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun WerewolfBreadcrumbControl(
    items: List<WerewolfBreadcrumbItem>,
    label: String,
    maxItems: Int?,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val segments = remember(items, maxItems) {
        if (maxItems == null || maxItems < 2 || items.size <= maxItems) {
            items.mapIndexed { index, item -> BreadcrumbSegment.Item(item, index == items.lastIndex) }
        } else {
            val tailCount = (maxItems - 1).coerceAtLeast(1)
            val first = items.first()
            val hidden = items.subList(1, items.size - tailCount)
            val tail = items.subList(items.size - tailCount, items.size)
            buildList<BreadcrumbSegment> {
                add(BreadcrumbSegment.Item(first, false))
                if (hidden.isNotEmpty()) add(BreadcrumbSegment.Ellipsis(hidden))
                tail.forEachIndexed { offset, item ->
                    add(BreadcrumbSegment.Item(item, offset == tail.lastIndex))
                }
            }
        }
    }

    FlowRow(
        modifier = modifier.semantics {
            if (label.isNotEmpty()) contentDescription = label
        },
        horizontalArrangement = Arrangement.spacedBy(t.spacingSm),
        verticalArrangement = Arrangement.spacedBy(t.spacingXs, Alignment.CenterVertically),
    ) {
        segments.forEachIndexed { index, segment ->
            if (index > 0) {
                Box(
                    modifier = Modifier
                        .align(Alignment.CenterVertically)
                        .clearAndSetSemantics {},
                ) {
                    Image(
                        imageVector = icons.chevronEnd,
                        contentDescription = null,
                        colorFilter = ColorFilter.tint(t.colorIconSecondary),
                        modifier = Modifier.size(t.sizeIconMd),
                    )
                }
            }
            when (segment) {
                is BreadcrumbSegment.Item -> {
                    val item = segment.item
                    if (segment.isCurrent || item.onClick == null) {
                        BasicText(
                            text = item.label,
                            style = TextStyle(
                                color = if (segment.isCurrent) t.colorTextPrimary else t.colorTextSecondary,
                                fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                                fontSize = t.fontSizeSm,
                            ),
                            modifier = Modifier
                                .align(Alignment.CenterVertically)
                                .semantics { if (segment.isCurrent) heading() },
                        )
                    } else {
                        Box(
                            modifier = Modifier
                                .align(Alignment.CenterVertically)
                                .werewolfHitArea()
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null,
                                    role = Role.Button,
                                    onClick = item.onClick,
                                ),
                            contentAlignment = Alignment.Center,
                        ) {
                            BasicText(
                                text = item.label,
                                style = TextStyle(
                                    color = t.colorTextSecondary,
                                    fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                                    fontSize = t.fontSizeSm,
                                ),
                            )
                        }
                    }
                }
                is BreadcrumbSegment.Ellipsis -> {
                    var menuOpen by remember { mutableStateOf(false) }
                    val sections = remember(segment.hidden) {
                        listOf(
                            WerewolfMenuSection(
                                items = segment.hidden.map { hiddenItem ->
                                    WerewolfMenuItem(
                                        id = hiddenItem.label,
                                        label = hiddenItem.label,
                                        onSelect = hiddenItem.onClick ?: {},
                                    )
                                },
                            ),
                        )
                    }
                    val strings = LocalWerewolfStrings.current
                    WerewolfMenuTrigger(
                        sections = sections,
                        modifier = Modifier.align(Alignment.CenterVertically),
                        open = menuOpen,
                        onOpenChange = { menuOpen = it },
                        side = WerewolfOverlaySide.Bottom,
                        align = WerewolfOverlayAlign.Start,
                        trigger = {
                            Box(
                                modifier = Modifier
                                    .werewolfHitArea()
                                    .clickable(
                                        interactionSource = remember { MutableInteractionSource() },
                                        indication = null,
                                        role = Role.Button,
                                        onClick = { menuOpen = true },
                                    )
                                    .semantics { contentDescription = strings.showFullPath },
                                contentAlignment = Alignment.Center,
                            ) {
                                Image(
                                    imageVector = icons.ellipsis,
                                    contentDescription = null,
                                    colorFilter = ColorFilter.tint(t.colorIconSecondary),
                                    modifier = Modifier.size(t.sizeIconMd),
                                )
                            }
                        },
                    )
                }
            }
        }
    }
}
