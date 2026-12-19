// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import kotlin.math.max
import kotlin.math.min

private sealed interface PaginationSegment {
    data class Page(val number: Int) : PaginationSegment
    data class Ellipsis(val slot: Int) : PaginationSegment
}

private fun paginationRange(page: Int, pageCount: Int, siblingCount: Int): List<PaginationSegment> {
    if (pageCount < 1) return emptyList()
    val current = min(max(page, 1), pageCount)
    val siblings = max(siblingCount, 0)
    val start = max(min(current - siblings, pageCount - siblings * 2 - 2), 3)
    val end = min(max(current + siblings, siblings * 2 + 3), pageCount - 2)
    return buildList {
        add(PaginationSegment.Page(1))
        if (start > 3) {
            add(PaginationSegment.Ellipsis(0))
        } else if (pageCount - 1 > 2) {
            add(PaginationSegment.Page(2))
        }
        if (start <= end) {
            for (value in start..end) {
                add(PaginationSegment.Page(value))
            }
        }
        if (end < pageCount - 2) {
            add(PaginationSegment.Ellipsis(1))
        } else if (pageCount - 1 > 1) {
            add(PaginationSegment.Page(pageCount - 1))
        }
        if (pageCount > 1) {
            add(PaginationSegment.Page(pageCount))
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun WerewolfPaginationControl(
    page: Int,
    pageCount: Int,
    onPageChange: ((Int) -> Unit)?,
    siblingCount: Int,
    label: String,
    previousLabel: String,
    nextLabel: String,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val icons = LocalWerewolfIcons.current
    val strings = LocalWerewolfStrings.current
    val shape = werewolfCornerShape(t.radiusElement)
    val items = remember(page, pageCount, siblingCount) {
        paginationRange(page, pageCount, siblingCount)
    }
    val canGoPrevious = page > 1 && pageCount > 1
    val canGoNext = page < pageCount

    FlowRow(
        modifier = modifier.semantics {
            if (label.isNotEmpty()) contentDescription = label
        },
        horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
        verticalArrangement = Arrangement.spacedBy(t.spacingXs, Alignment.CenterVertically),
    ) {
        Box(
            modifier = Modifier
                .werewolfHitArea()
                .clip(shape)
                .background(if (canGoPrevious) Color.Transparent else t.colorBackgroundDisabled, shape)
                .clickable(
                    enabled = canGoPrevious && onPageChange != null,
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    role = Role.Button,
                    onClick = { onPageChange?.invoke(page - 1) },
                )
                .defaultMinSize(minWidth = t.sizeElementSm, minHeight = t.sizeElementSm)
                .padding(horizontal = t.spacingSm, vertical = t.spacing2xs)
                .semantics { contentDescription = previousLabel },
            contentAlignment = Alignment.Center,
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Image(
                    imageVector = icons.chevronStart,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(if (canGoPrevious) t.colorTextSecondary else t.colorTextDisabled),
                    modifier = Modifier.size(t.sizeIconMd),
                )
                BasicText(
                    text = previousLabel,
                    style = TextStyle(
                        color = if (canGoPrevious) t.colorTextSecondary else t.colorTextDisabled,
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontSize = t.fontSizeSm,
                        fontWeight = werewolfFontWeight(t.fontWeightMedium),
                    ),
                )
            }
        }

        items.forEach { segment ->
            when (segment) {
                is PaginationSegment.Page -> {
                    val isCurrent = segment.number == page
                    val base = Modifier
                        .werewolfHitArea()
                        .then(
                            if (isCurrent) {
                                Modifier
                                    .werewolfShadow(t.shadowSeat, shape)
                                    .clip(shape)
                                    .werewolfSeatBackground(t.colorBackgroundSeatTop, seated = true, tokens = t, shape = shape)
                                    .werewolfInsetShadow(t.shadowSeat, shape)
                            } else {
                                Modifier.clip(shape)
                            },
                        )
                        .clickable(
                            enabled = onPageChange != null,
                            interactionSource = remember { MutableInteractionSource() },
                            indication = null,
                            role = Role.Button,
                            onClick = { onPageChange?.invoke(segment.number) },
                        )
                        .defaultMinSize(minWidth = t.sizeElementSm, minHeight = t.sizeElementSm)
                        .padding(horizontal = t.spacingSm, vertical = t.spacing2xs)
                        .semantics {
                            contentDescription = strings.page.replace("{page}", segment.number.toString())
                            selected = isCurrent
                        }
                    Box(
                        modifier = base,
                        contentAlignment = Alignment.Center,
                    ) {
                        BasicText(
                            text = segment.number.toString(),
                            style = TextStyle(
                                color = if (isCurrent) t.colorTextPrimary else t.colorTextSecondary,
                                fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                                fontSize = t.fontSizeSm,
                                fontWeight = werewolfFontWeight(t.fontWeightMedium),
                                fontFeatureSettings = "tnum",
                            ),
                        )
                    }
                }
                is PaginationSegment.Ellipsis -> {
                    Box(
                        modifier = Modifier
                            .align(Alignment.CenterVertically)
                            .defaultMinSize(minWidth = t.sizeElementSm, minHeight = t.sizeElementSm)
                            .clearAndSetSemantics {},
                        contentAlignment = Alignment.Center,
                    ) {
                        Image(
                            imageVector = icons.ellipsis,
                            contentDescription = null,
                            colorFilter = ColorFilter.tint(t.colorIconSecondary),
                            modifier = Modifier.size(t.sizeIconMd),
                        )
                    }
                }
            }
        }

        Box(
            modifier = Modifier
                .werewolfHitArea()
                .clip(shape)
                .background(if (canGoNext) Color.Transparent else t.colorBackgroundDisabled, shape)
                .clickable(
                    enabled = canGoNext && onPageChange != null,
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    role = Role.Button,
                    onClick = { onPageChange?.invoke(page + 1) },
                )
                .defaultMinSize(minWidth = t.sizeElementSm, minHeight = t.sizeElementSm)
                .padding(horizontal = t.spacingSm, vertical = t.spacing2xs)
                .semantics { contentDescription = nextLabel },
            contentAlignment = Alignment.Center,
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                BasicText(
                    text = nextLabel,
                    style = TextStyle(
                        color = if (canGoNext) t.colorTextSecondary else t.colorTextDisabled,
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontSize = t.fontSizeSm,
                        fontWeight = werewolfFontWeight(t.fontWeightMedium),
                    ),
                )
                Image(
                    imageVector = icons.chevronEnd,
                    contentDescription = null,
                    colorFilter = ColorFilter.tint(if (canGoNext) t.colorTextSecondary else t.colorTextDisabled),
                    modifier = Modifier.size(t.sizeIconMd),
                )
            }
        }
    }
}
