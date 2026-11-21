package dev.werewolfui.gallery

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.Werewolf
import dev.werewolfui.runtime.WerewolfChartLabels
import dev.werewolfui.runtime.WerewolfChartModel
import dev.werewolfui.runtime.WerewolfChartFormat
import dev.werewolfui.runtime.WerewolfChartRow
import dev.werewolfui.runtime.WerewolfChartSeries
import dev.werewolfui.runtime.WerewolfPlot
import dev.werewolfui.runtime.WerewolfPlotStats
import dev.werewolfui.runtime.WerewolfTheme
import kotlin.math.sin

// The chart spike (docs/specs/2026-11-19-native-chart-design.md, answer 6): a line chart inside a vertical scroll,
// the readout and the accessibility semantics, and a patterned eight-series chart with its draw time. Remove it when
// the spike results are in.
private fun spikeRows(count: Int, ids: List<String>): List<WerewolfChartRow> = (0 until count).map { row ->
    WerewolfChartRow(
        id = "row-$row",
        label = "Day ${row + 1}",
        values = ids.mapIndexed { index, id ->
            val value: Double? = if ((row + index * 5) % 23 == 7) null else 400.0 + 180.0 * sin(row * 0.31 + index) + index * 90.0
            id to value
        }.toMap(),
    )
}

@Composable
fun ChartSpike(modifier: Modifier = Modifier, darkTheme: Boolean = isSystemInDarkTheme()) {
    WerewolfTheme(darkTheme = darkTheme) { ChartSpikeBody(modifier) }
}

@Composable
private fun ChartSpikeBody(modifier: Modifier) {
    val tokens = Werewolf.tokens
    val direction = LocalLayoutDirection.current
    var rtl by remember { mutableStateOf(direction == LayoutDirection.Rtl) }
    var haptics by remember { mutableStateOf(true) }
    var patterned by remember { mutableStateOf(true) }
    var smallInspected by remember { mutableStateOf<Int?>(null) }
    var denseInspected by remember { mutableStateOf<Int?>(null) }
    val small = remember { spikeRows(12, listOf("views", "visits", "signups")) }
    val smallSeries = remember { listOf(WerewolfChartSeries("views", "Views"), WerewolfChartSeries("visits", "Visits"), WerewolfChartSeries("signups", "Signups", comparison = true)) }
    val denseIds = remember { (1..8).map { "s$it" } }
    val dense = remember { spikeRows(60, denseIds) }
    val denseSeries = remember { denseIds.mapIndexed { index, id -> WerewolfChartSeries(id, "Series ${index + 1}") } }
    val stats = remember { WerewolfPlotStats() }
    var report by remember { mutableStateOf("") }
    var frames by remember { mutableStateOf(0) }
    var slowFrames by remember { mutableStateOf(0) }
    var longestFrame by remember { mutableStateOf(0.0) }

    LaunchedEffect(Unit) {
        var last = 0L
        var lastReport = 0L
        while (true) {
            val now = withFrameNanos { it }
            if (last != 0L) {
                val ms = (now - last) / 1_000_000.0
                frames += 1
                if (ms > 20.0) slowFrames += 1
                if (ms > longestFrame) longestFrame = ms
            }
            last = now
            if (now - lastReport > 500_000_000L) {
                lastReport = now
                report = "${stats.summary()}\nframes $frames, over 20 ms $slowFrames, longest ${"%.1f".format(longestFrame)} ms"
            }
        }
    }
    fun readoutOf(rows: List<WerewolfChartRow>, series: List<WerewolfChartSeries>, row: Int?): String =
        row?.let { rows.getOrNull(it) }?.let {
            WerewolfChartModel.readout(it, series, emptySet(), WerewolfChartLabels()) { value, _ -> WerewolfChartFormat.value(value) }.spoken()
        } ?: " "

    CompositionLocalProvider(LocalLayoutDirection provides (if (rtl) LayoutDirection.Rtl else LayoutDirection.Ltr)) {
        Column(
            modifier
                .fillMaxSize()
                .background(tokens.colorBackgroundPage)
                .verticalScroll(rememberScrollState())
                .padding(tokens.spacingLg),
            verticalArrangement = Arrangement.spacedBy(tokens.spacingMd),
        ) {
            SpikeText("Chart spike: line form", primary = true)
            SpikeText("Drag sideways on a chart to scrub; the readout stays on the last row after you lift. Start a vertical drag on a chart and the page must still scroll. Tap the pinned row, or anywhere off it, to move or close it.")
            Row(horizontalArrangement = Arrangement.spacedBy(tokens.spacingSm)) {
                SpikeToggle("Haptics ${if (haptics) "on" else "off"}") { haptics = !haptics }
                SpikeToggle(if (rtl) "Right to left" else "Left to right") { rtl = !rtl }
                SpikeToggle("Patterns ${if (patterned) "on" else "off"}") { patterned = !patterned }
            }
            SpikeText(readoutOf(small, smallSeries, smallInspected), primary = true, minHeight = 40.dp)
            WerewolfPlot(
                label = "Weekly activity",
                rows = small,
                series = smallSeries,
                inspected = smallInspected,
                onInspect = { smallInspected = it },
                haptics = haptics,
            )
            repeat(3) { index ->
                SpikeText("Filler paragraph ${index + 1}. It only makes the page tall enough to scroll, so a vertical drag that starts on a chart can be tried above and below it. ".repeat(3))
            }
            SpikeText("Eight series, 60 rows, ${if (patterned) "patterned" else "plain"} fills", primary = true)
            SpikeText(readoutOf(dense, denseSeries, denseInspected), primary = true, minHeight = 40.dp)
            WerewolfPlot(
                label = "Eight series",
                rows = dense,
                series = denseSeries,
                inspected = denseInspected,
                onInspect = { denseInspected = it },
                haptics = haptics,
                patterned = patterned,
                stats = stats,
                height = 320.dp,
            )
            SpikeText(report)
            SpikeToggle("Reset draw and frame numbers") {
                stats.reset()
                frames = 0
                slowFrames = 0
                longestFrame = 0.0
            }
            Box(Modifier.height(96.dp))
        }
    }
}

@Composable
private fun SpikeText(text: String, primary: Boolean = false, minHeight: Dp = 0.dp) {
    val tokens = Werewolf.tokens
    BasicText(
        text = text,
        modifier = Modifier.fillMaxWidth().heightIn(min = minHeight),
        style = TextStyle(color = if (primary) tokens.colorTextPrimary else tokens.colorTextSecondary, fontSize = tokens.fontSizeSm),
    )
}

@Composable
private fun SpikeToggle(text: String, onClick: () -> Unit) {
    val tokens = Werewolf.tokens
    BasicText(
        text = text,
        modifier = Modifier
            .border(1.dp, tokens.colorBorderControl, RoundedCornerShape(tokens.radiusInner))
            .clickable(onClick = onClick)
            .padding(horizontal = tokens.spacingMd, vertical = tokens.spacingSm),
        style = TextStyle(color = tokens.colorTextPrimary, fontSize = tokens.fontSizeSm),
    )
}
