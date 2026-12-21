// Werewolf native runtime. Hand-written, independent of the seed.
package dev.werewolfui.runtime

import android.content.Context
import android.text.format.DateFormat
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.snapping.rememberSnapFlingBehavior
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import java.util.Calendar
import java.util.Locale
import kotlin.math.abs

enum class WerewolfTimeStep(val minutes: Int) {
    One(1),
    Five(5),
    Fifteen(15),
    Thirty(30),
}

object WerewolfTimeMath {
    fun parse(value: String?): Pair<Int, Int>? {
        if (value == null || value.length != 5 || value[2] != ':') return null
        val hour = value.substring(0, 2).toIntOrNull() ?: return null
        val minute = value.substring(3, 5).toIntOrNull() ?: return null
        if (hour !in 0..23 || minute !in 0..59) return null
        return hour to minute
    }

    fun format(hour: Int, minute: Int): String =
        String.format(Locale.US, "%02d:%02d", hour.coerceIn(0, 23), minute.coerceIn(0, 59))

    fun snapMinute(minute: Int, step: Int): Int {
        val safeStep = step.coerceAtLeast(1)
        val clamped = minute.coerceIn(0, 59)
        var best = 0
        var bestDistance = Int.MAX_VALUE
        var candidate = 0
        while (candidate < 60) {
            val distance = abs(candidate - clamped)
            if (distance < bestDistance) {
                bestDistance = distance
                best = candidate
            }
            candidate += safeStep
        }
        return best
    }

    fun to12Hour(hour24: Int): Pair<Int, Boolean> = when {
        hour24 == 0 -> 12 to false
        hour24 < 12 -> hour24 to false
        hour24 == 12 -> 12 to true
        else -> (hour24 - 12) to true
    }

    fun to24Hour(hour12: Int, isPm: Boolean): Int {
        val clamped = hour12.coerceIn(1, 12)
        return when {
            !isPm && clamped == 12 -> 0
            !isPm -> clamped
            isPm && clamped == 12 -> 12
            else -> clamped + 12
        }
    }

    fun initialDraft(value: String?, step: WerewolfTimeStep): Pair<Int, Int> {
        val parsed = parse(value)
        if (parsed != null) return parsed.first to snapMinute(parsed.second, step.minutes)
        val cal = Calendar.getInstance()
        return cal.get(Calendar.HOUR_OF_DAY) to snapMinute(cal.get(Calendar.MINUTE), step.minutes)
    }

    fun displayText(context: Context, value: String?): String? {
        val parsed = parse(value) ?: return null
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, parsed.first)
            set(Calendar.MINUTE, parsed.second)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        return DateFormat.getTimeFormat(context).format(cal.time)
    }
}

@Composable
fun WerewolfTimeColumns(
    hour: Int,
    minute: Int,
    minuteStep: WerewolfTimeStep,
    hourLabel: String,
    minuteLabel: String,
    onTimeChange: (Int, Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val theme = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val reduceMotion = rememberReduceMotion()
    val context = LocalContext.current
    val density = LocalDensity.current
    val is24Hour = remember(context) { DateFormat.is24HourFormat(context) }
    val rowHeight = maxOf(
        theme.sizeTargetMin,
        with(density) { theme.lineHeightMd.toDp() } + theme.spacingXs * 2,
    )
    val minuteOptions = remember(minuteStep) {
        (0 until 60 step minuteStep.minutes).toList()
    }
    val snappedMinute = WerewolfTimeMath.snapMinute(minute, minuteStep.minutes)
    val minuteIndex = minuteOptions.indexOf(snappedMinute).coerceAtLeast(0)

    val amPmStrings = remember {
        val raw = java.text.DateFormatSymbols.getInstance().amPmStrings
        if (raw.size >= 2) listOf(raw[0], raw[1]) else listOf("AM", "PM")
    }

    val currentHour by rememberUpdatedState(hour)
    val currentMinute by rememberUpdatedState(snappedMinute)

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(theme.spacingXs),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(theme.spacingSm),
        ) {
            CompositionLocalProvider(
                LocalWerewolfContentColor provides theme.colorTextSecondary,
                LocalWerewolfTextStyle provides TextStyle(
                    fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                    fontSize = theme.fontSizeXs,
                    fontWeight = werewolfFontWeight(theme.fontWeightMedium),
                ),
            ) {
                Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.Center) { WerewolfText(text = hourLabel) }
                Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.Center) { WerewolfText(text = minuteLabel) }
            }
            if (!is24Hour) {
                Box(modifier = Modifier.weight(1f))
            }
        }
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(rowHeight * 3),
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(rowHeight)
                    .background(theme.colorAccentMuted, werewolfCornerShape(theme.radiusElement)),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(theme.spacingSm),
            ) {
                if (is24Hour) {
                    val hours24 = remember { (0..23).toList() }
                    WheelColumn(
                        items = hours24,
                        selectedIndex = currentHour.coerceIn(0, 23),
                        label = { String.format(Locale.US, "%02d", it) },
                        columnLabel = hourLabel,
                        rowHeight = rowHeight,
                        reduceMotion = reduceMotion,
                        modifier = Modifier.weight(1f),
                        onSelect = { idx -> onTimeChange(hours24[idx], currentMinute) },
                    )
                } else {
                    val (hour12, isPm) = WerewolfTimeMath.to12Hour(currentHour)
                    val hours12 = remember { (1..12).toList() }
                    WheelColumn(
                        items = hours12,
                        selectedIndex = (hour12 - 1).coerceIn(0, 11),
                        label = { it.toString() },
                        columnLabel = hourLabel,
                        rowHeight = rowHeight,
                        reduceMotion = reduceMotion,
                        modifier = Modifier.weight(1f),
                        onSelect = { idx ->
                            val nextHour24 = WerewolfTimeMath.to24Hour(hours12[idx], isPm)
                            onTimeChange(nextHour24, currentMinute)
                        },
                    )
                }
                WheelColumn(
                    items = minuteOptions,
                    selectedIndex = minuteIndex,
                    label = { String.format(Locale.US, "%02d", it) },
                    columnLabel = minuteLabel,
                    rowHeight = rowHeight,
                    reduceMotion = reduceMotion,
                    modifier = Modifier.weight(1f),
                    onSelect = { idx -> onTimeChange(currentHour, minuteOptions[idx]) },
                )
                if (!is24Hour) {
                    val (_, isPm) = WerewolfTimeMath.to12Hour(currentHour)
                    WheelColumn(
                        items = amPmStrings,
                        selectedIndex = if (isPm) 1 else 0,
                        label = { it },
                        columnLabel = "",
                        rowHeight = rowHeight,
                        reduceMotion = reduceMotion,
                        modifier = Modifier.weight(1f),
                        onSelect = { idx ->
                            val (hour12, _) = WerewolfTimeMath.to12Hour(currentHour)
                            onTimeChange(WerewolfTimeMath.to24Hour(hour12, idx == 1), currentMinute)
                        },
                    )
                }
            }
        }
    }
}

@Composable
private fun <T> WheelColumn(
    items: List<T>,
    selectedIndex: Int,
    label: (T) -> String,
    columnLabel: String,
    rowHeight: androidx.compose.ui.unit.Dp,
    reduceMotion: Boolean,
    modifier: Modifier = Modifier,
    onSelect: (Int) -> Unit,
) {
    val theme = LocalWerewolf.current
    val fonts = LocalWerewolfFonts.current
    val density = LocalDensity.current
    val rowHeightPx = with(density) { rowHeight.roundToPx() }
    val listState = rememberLazyListState(initialFirstVisibleItemIndex = selectedIndex)
    val flingBehavior = rememberSnapFlingBehavior(lazyListState = listState)
    var pendingScrollIndex by remember { mutableStateOf<Int?>(null) }
    val currentSelected by rememberUpdatedState(selectedIndex)
    val currentOnSelect by rememberUpdatedState(onSelect)

    LaunchedEffect(selectedIndex) {
        if (!listState.isScrollInProgress && listState.firstVisibleItemIndex != selectedIndex) {
            listState.scrollToItem(selectedIndex)
        }
    }

    LaunchedEffect(pendingScrollIndex) {
        val target = pendingScrollIndex ?: return@LaunchedEffect
        if (reduceMotion) listState.scrollToItem(target)
        else listState.animateScrollToItem(target)
        pendingScrollIndex = null
    }

    LaunchedEffect(listState, rowHeightPx, items.size) {
        var wasScrolling = false
        snapshotFlow { listState.isScrollInProgress }
            .collect { scrolling ->
                if (wasScrolling && !scrolling) {
                    val offsetIndex = if (rowHeightPx > 0 && listState.firstVisibleItemScrollOffset > rowHeightPx / 2) {
                        listState.firstVisibleItemIndex + 1
                    } else {
                        listState.firstVisibleItemIndex
                    }
                    val centered = offsetIndex.coerceIn(0, (items.size - 1).coerceAtLeast(0))
                    if (centered != currentSelected) {
                        currentOnSelect(centered)
                    } else if (listState.firstVisibleItemScrollOffset != 0) {
                        listState.scrollToItem(centered)
                    }
                }
                wasScrolling = scrolling
            }
    }

    LazyColumn(
        state = listState,
        flingBehavior = flingBehavior,
        contentPadding = PaddingValues(vertical = rowHeight),
        modifier = modifier
            .height(rowHeight * 3)
            .semantics {
                if (columnLabel.isNotEmpty()) contentDescription = columnLabel
            },
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        itemsIndexed(items) { index, item ->
            val isSelected = index == selectedIndex
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(rowHeight)
                    .clickable {
                        currentOnSelect(index)
                        pendingScrollIndex = index
                    }
                    .semantics { selected = isSelected },
                contentAlignment = Alignment.Center,
            ) {
                CompositionLocalProvider(
                    LocalWerewolfContentColor provides if (isSelected) theme.colorTextOnMuted else theme.colorTextPrimary,
                    LocalWerewolfTextStyle provides TextStyle(
                        fontFamily = fonts.resolve(WerewolfFontRole.Sans),
                        fontSize = theme.fontSizeMd,
                        fontWeight = werewolfFontWeight(if (isSelected) theme.fontWeightMedium else theme.fontWeightRegular),
                    ),
                ) {
                    WerewolfText(text = label(item))
                }
            }
        }
    }
}
