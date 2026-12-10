// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import dev.werewolfui.tokens.WerewolfEasing

internal class WerewolfCalendarStyle(
    val rootFontFamily: String,
    val rootColor: Color,
    val rootPadding: Dp,
    val labelFontSize: TextUnit,
    val labelFontWeight: Float,
    val labelHeight: Dp,
    val headFontSize: TextUnit,
    val headFontWeight: Float,
    val headColor: Color,
    val itemHeight: Dp,
    val itemBorderWidth: Dp,
    val itemRadius: Dp,
    val itemFontSize: TextUnit,
    val itemFontWeight: Float,
    val itemHoverOverlay: Color,
    val itemPressedOverlay: Color,
    val itemDisabledColor: Color,
    val selectedBackgroundColor: Color,
    val selectedColor: Color,
    val iconColor: Color,
    val rangeBackgroundColor: Color,
    val rangeColor: Color,
    val focusRingColor: Color,
    val focusRingWidth: Dp,
    val focusRingOffset: Dp,
    val itemTransitionDurationMs: Int,
    val itemTransitionEasing: WerewolfEasing,
    val itemScalePressed: Float,
)

private data class DaySelectionState(
    val isSelected: Boolean,
    val isSolidEnd: Boolean,
    val isRangeMiddle: Boolean,
    val isStart: Boolean,
    val isEnd: Boolean,
    val roundStart: Boolean,
    val roundEnd: Boolean,
)

/** Token-driven 7-column month grid for single and range date picking on Android API 24+. */
@Composable
internal fun WerewolfCalendarGrid(
    isRange: Boolean,
    value: WerewolfDatePickerValue?,
    minDate: String?,
    maxDate: String?,
    weekStartsOn: Int?,
    rangeStartLabel: String,
    rangeEndLabel: String,
    enabled: Boolean,
    style: WerewolfCalendarStyle,
    onChange: (WerewolfDatePickerValue?) -> Unit,
    modifier: Modifier = Modifier,
) {
    val t = LocalWerewolf.current
    val icons = LocalWerewolfIcons.current
    val fonts = LocalWerewolfFonts.current
    val strings = LocalWerewolfStrings.current
    val reduced = rememberReduceMotion()
    val todayIso = remember { WerewolfCalendarMath.todayIsoDate() }
    val resolvedWeekStart = weekStartsOn ?: remember { WerewolfCalendarMath.defaultWeekStartsOn() }
    var displayedMonth by remember {
        mutableStateOf(WerewolfCalendarMath.initialMonth(value, todayIso, minDate, maxDate))
    }

    val canPrev = enabled && WerewolfCalendarMath.canNavigateMonth(displayedMonth.year, displayedMonth.month, -1, minDate, maxDate)
    val canNext = enabled && WerewolfCalendarMath.canNavigateMonth(displayedMonth.year, displayedMonth.month, 1, minDate, maxDate)
    val cells = WerewolfCalendarMath.monthGridDays(displayedMonth.year, displayedMonth.month, resolvedWeekStart)
    val rows = cells.chunked(7)
    val weekdays = WerewolfCalendarMath.weekdaySymbols(resolvedWeekStart)
    val monthTitle = WerewolfCalendarMath.monthYearTitle(displayedMonth.year, displayedMonth.month)

    Column(
        verticalArrangement = Arrangement.spacedBy(t.spacingSm),
        modifier = modifier.padding(style.rootPadding),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(t.spacingXs),
            modifier = Modifier
                .fillMaxWidth()
                .defaultMinSize(minHeight = style.labelHeight),
        ) {
            CalendarNavButton(
                icon = icons.chevronEnd,
                flip = true,
                enabled = canPrev,
                iconColor = style.iconColor,
                disabledColor = style.itemDisabledColor,
                pressedOverlay = style.itemPressedOverlay,
                radius = style.itemRadius,
                reduced = reduced,
                contentDescription = strings.previousMonth,
                onClick = {
                    displayedMonth = WerewolfCalendarMath.shiftMonth(displayedMonth.year, displayedMonth.month, -1)
                },
            )
            BasicText(
                text = monthTitle,
                style = TextStyle(
                    fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                    fontSize = style.labelFontSize,
                    fontWeight = werewolfFontWeight(style.labelFontWeight),
                    color = style.rootColor,
                    textAlign = TextAlign.Center,
                ),
                modifier = Modifier
                    .weight(1f)
                    .semantics {
                        heading()
                        liveRegion = LiveRegionMode.Polite
                    },
            )
            CalendarNavButton(
                icon = icons.chevronEnd,
                flip = false,
                enabled = canNext,
                iconColor = style.iconColor,
                disabledColor = style.itemDisabledColor,
                pressedOverlay = style.itemPressedOverlay,
                radius = style.itemRadius,
                reduced = reduced,
                contentDescription = strings.nextMonth,
                onClick = {
                    displayedMonth = WerewolfCalendarMath.shiftMonth(displayedMonth.year, displayedMonth.month, 1)
                },
            )
        }

        Row(modifier = Modifier.fillMaxWidth()) {
            for (weekday in weekdays) {
                BasicText(
                    text = weekday,
                    style = TextStyle(
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontSize = style.headFontSize,
                        fontWeight = werewolfFontWeight(style.headFontWeight),
                        color = style.headColor,
                        textAlign = TextAlign.Center,
                    ),
                    modifier = Modifier
                        .weight(1f)
                        .padding(bottom = t.spacingXs)
                        .clearAndSetSemantics {},
                )
            }
        }

        Column(verticalArrangement = Arrangement.spacedBy(t.spacing2xs)) {
            for (row in rows) {
                Row(modifier = Modifier.fillMaxWidth()) {
                    for (cell in row) {
                        val cellMinHeight = maxOf(style.itemHeight, t.sizeTargetMin)
                        if (!cell.inMonth) {
                            Spacer(
                                modifier = Modifier
                                    .weight(1f)
                                    .defaultMinSize(minHeight = cellMinHeight),
                            )
                        } else {
                            val cellDisabled = WerewolfCalendarMath.isDateDisabled(cell.iso, minDate, maxDate, !enabled)
                            val state = selectionState(isRange = isRange, value = value, iso = cell.iso)
                            val isToday = cell.iso == todayIso
                            val textColor = when {
                                cellDisabled -> style.itemDisabledColor
                                state.isSolidEnd -> style.selectedColor
                                state.isRangeMiddle -> style.rangeColor
                                else -> style.rootColor
                            }
                            val fill = when {
                                state.isSolidEnd -> style.selectedBackgroundColor
                                state.isRangeMiddle -> style.rangeBackgroundColor
                                else -> Color.Transparent
                            }
                            val startRadius = if (state.roundStart) style.itemRadius else 0.dp
                            val endRadius = if (state.roundEnd) style.itemRadius else 0.dp
                            val cellShape = werewolfCornerShape(startRadius, endRadius, endRadius, startRadius)
                            val interaction = remember { MutableInteractionSource() }
                            val pressed by interaction.collectIsPressedAsState()
                            val overlay = when {
                                !pressed || cellDisabled -> Color.Transparent
                                state.isSolidEnd -> t.colorOverlayPressedOnAccent
                                else -> style.itemPressedOverlay
                            }
                            val a11yLabel = WerewolfCalendarMath.dayAccessibilityLabel(
                                year = cell.year,
                                month = cell.month,
                                day = cell.day,
                                isSelected = state.isSelected,
                                isRangeStart = state.isStart,
                                isRangeEnd = state.isEnd,
                                rangeStartLabel = rangeStartLabel,
                                rangeEndLabel = rangeEndLabel,
                                selectedLabel = strings.selected,
                            )

                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .weight(1f)
                                    .defaultMinSize(minHeight = cellMinHeight)
                                    .graphicsLayer {
                                        if (!reduced && pressed && !cellDisabled) {
                                            scaleX = t.scalePressed
                                            scaleY = t.scalePressed
                                        }
                                    }
                                    .semantics(mergeDescendants = true) {
                                        contentDescription = a11yLabel
                                        selected = state.isSelected
                                        if (cellDisabled) disabled()
                                    }
                                    .clickable(
                                        interactionSource = interaction,
                                        indication = null,
                                        enabled = !cellDisabled,
                                        role = Role.Button,
                                        onClick = {
                                            if (isRange) {
                                                val current = (value as? WerewolfDatePickerValue.Range)?.let {
                                                    WerewolfDateRange(it.from, it.to)
                                                }
                                                val next = WerewolfCalendarMath.selectRange(current, cell.iso, minDate, maxDate, !enabled)
                                                onChange(next?.let { WerewolfDatePickerValue.Range(it.from, it.to) })
                                            } else {
                                                val current = (value as? WerewolfDatePickerValue.Single)?.date
                                                val next = WerewolfCalendarMath.selectSingle(current, cell.iso, minDate, maxDate, !enabled)
                                                onChange(next?.let { WerewolfDatePickerValue.Single(it) })
                                            }
                                        },
                                    ),
                            ) {
                                Box(
                                    contentAlignment = Alignment.Center,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .defaultMinSize(minHeight = style.itemHeight)
                                        .clip(cellShape)
                                        .background(fill)
                                        .background(overlay)
                                        .then(
                                            if (isToday) {
                                                Modifier.border(
                                                    style.itemBorderWidth,
                                                    textColor,
                                                    werewolfCornerShape(style.itemRadius),
                                                )
                                            } else {
                                                Modifier
                                            },
                                        )
                                        .padding(vertical = t.spacing2xs),
                                ) {
                                    BasicText(
                                        text = cell.day.toString(),
                                        style = TextStyle(
                                            fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                                            fontSize = style.itemFontSize,
                                            fontWeight = werewolfFontWeight(style.itemFontWeight),
                                            color = textColor,
                                            fontFeatureSettings = "tnum",
                                            textAlign = TextAlign.Center,
                                        ),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun CalendarNavButton(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    flip: Boolean,
    enabled: Boolean,
    iconColor: Color,
    disabledColor: Color,
    pressedOverlay: Color,
    radius: Dp,
    reduced: Boolean,
    contentDescription: String,
    onClick: () -> Unit,
) {
    val t = LocalWerewolf.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val shape = werewolfCornerShape(radius)

    Box(
        contentAlignment = Alignment.Center,
        modifier = Modifier
            .werewolfHitArea()
            .size(t.sizeElementSm)
            .graphicsLayer {
                if (!reduced && pressed && enabled) {
                    scaleX = t.scalePressed
                    scaleY = t.scalePressed
                }
            }
            .clip(shape)
            .background(if (pressed && enabled) pressedOverlay else Color.Transparent)
            .semantics {
                this.contentDescription = contentDescription
                if (!enabled) disabled()
            }
            .clickable(
                interactionSource = interaction,
                indication = null,
                enabled = enabled,
                role = Role.Button,
                onClick = onClick,
            ),
    ) {
        Image(
            imageVector = icon,
            contentDescription = null,
            colorFilter = ColorFilter.tint(if (enabled) iconColor else disabledColor),
            modifier = Modifier
                .size(t.sizeIconMd)
                .then(if (flip) Modifier.graphicsLayer { scaleX = -1f } else Modifier),
        )
    }
}

private fun selectionState(
    isRange: Boolean,
    value: WerewolfDatePickerValue?,
    iso: String,
): DaySelectionState {
    if (!isRange) {
        val picked = (value as? WerewolfDatePickerValue.Single)?.date == iso
        return DaySelectionState(
            isSelected = picked,
            isSolidEnd = picked,
            isRangeMiddle = false,
            isStart = false,
            isEnd = false,
            roundStart = true,
            roundEnd = true,
        )
    }
    val range = value as? WerewolfDatePickerValue.Range
        ?: return DaySelectionState(false, false, false, false, false, true, true)
    val to = range.to
    if (to != null) {
        if (range.from == to && iso == range.from) {
            return DaySelectionState(true, true, false, true, true, true, true)
        }
        if (iso == range.from) {
            return DaySelectionState(true, true, false, true, false, true, false)
        }
        if (iso == to) {
            return DaySelectionState(true, true, false, false, true, false, true)
        }
        if (iso > range.from && iso < to) {
            return DaySelectionState(true, false, true, false, false, false, false)
        }
        return DaySelectionState(false, false, false, false, false, true, true)
    }
    val isAnchor = iso == range.from
    return DaySelectionState(isAnchor, isAnchor, false, isAnchor, false, true, true)
}
