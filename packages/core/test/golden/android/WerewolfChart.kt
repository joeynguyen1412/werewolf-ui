// Generated file, must not be edited by hand. Source: components/chart.spec.json (werewolf-ui 0.0.0-test).
package dev.werewolfui

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.hideFromAccessibility
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.werewolfui.runtime.LocalWerewolfDifferentiateWithoutColor
import dev.werewolfui.runtime.LocalWerewolfFonts
import dev.werewolfui.runtime.LocalWerewolfStrings
import dev.werewolfui.runtime.Werewolf
import dev.werewolfui.runtime.WerewolfChartData
import dev.werewolfui.runtime.WerewolfChartFormatting
import dev.werewolfui.runtime.WerewolfChartGeometry
import dev.werewolfui.runtime.WerewolfChartItemRole
import dev.werewolfui.runtime.WerewolfChartLabels
import dev.werewolfui.runtime.WerewolfChartLayout
import dev.werewolfui.runtime.WerewolfChartLegendItem
import dev.werewolfui.runtime.WerewolfChartModel
import dev.werewolfui.runtime.WerewolfChartOrientation
import dev.werewolfui.runtime.WerewolfChartPlotView
import dev.werewolfui.runtime.WerewolfChartSpan
import dev.werewolfui.runtime.WerewolfChartStack
import dev.werewolfui.runtime.WerewolfChartState
import dev.werewolfui.runtime.WerewolfChartStyle
import dev.werewolfui.runtime.WerewolfChartType
import dev.werewolfui.runtime.WerewolfChartXScale
import dev.werewolfui.runtime.WerewolfFontRole
import dev.werewolfui.runtime.rememberLargeText
import dev.werewolfui.runtime.rememberReduceMotion
import dev.werewolfui.runtime.toCubicBezierEasing

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WerewolfChart(
    type: WerewolfChartType,
    label: String,
    data: WerewolfChartData,
    modifier: Modifier = Modifier,
    description: String? = null,
    height: Dp? = null,
    legend: Boolean? = null,
    interactive: Boolean? = null,
    pending: Boolean = false,
    haptics: Boolean = true,
    hiddenSeries: List<String>? = null,
    defaultHiddenSeries: List<String> = emptyList(),
    onHiddenSeriesChange: ((List<String>) -> Unit)? = null,
    labels: WerewolfChartLabels = WerewolfChartLabels.from(LocalWerewolfStrings.current),
    locale: java.util.Locale = java.util.Locale.getDefault(),
    formatValue: ((Double, String) -> String)? = null,
    xScale: WerewolfChartXScale = WerewolfChartXScale.Category,
    formatX: ((Double) -> String)? = null,
    domain: WerewolfChartSpan? = null,
    axes: Boolean = true,
    grid: Boolean? = null,
    stack: WerewolfChartStack = WerewolfChartStack.None,
    orientation: WerewolfChartOrientation = WerewolfChartOrientation.Vertical,
    layout: WerewolfChartLayout = WerewolfChartLayout.Grouped,
) {
    val t = Werewolf.tokens
    val fonts = LocalWerewolfFonts.current
    val reduced = rememberReduceMotion()
    val largeText = rememberLargeText()
    val differentiate = LocalWerewolfDifferentiateWithoutColor.current
    var internalHidden by remember { mutableStateOf(defaultHiddenSeries) }
    var inspected by remember { mutableStateOf<Int?>(null) }
    val currentHidden = hiddenSeries ?: internalHidden
    val hiddenSet = remember(currentHidden) { currentHidden.toSet() }
    val resolvedHeight = height ?: WerewolfChartModel.defaultHeight(type).dp
    val resolvedInteractive = interactive ?: (type != WerewolfChartType.Sparkline)
    val resolvedGrid = grid ?: axes
    val resolvedLegend = legend ?: when {
        type == WerewolfChartType.Sparkline -> false
        type == WerewolfChartType.Bar && data is WerewolfChartData.Rows && data.series.size <= 1 -> false
        else -> true
    }
    fun toggleSeries(id: String) {
        val next = if (id in currentHidden) currentHidden - id else currentHidden + id
        if (hiddenSeries == null) internalHidden = next
        onHiddenSeriesChange?.invoke(next)
    }
    val unusedFont = t.fontFamilySans
    // werewolf:state=default
    val style = WerewolfChartStyle.resolve(
        tokens = t,
        rootFontSize = t.fontSizeSm,
        rootColor = t.colorTextPrimary,
        rootGap = t.spacingMd,
        plotPendingOpacity = t.opacityPending,
    )
    val state = WerewolfChartModel.state(type = type, label = label, data = data, height = resolvedHeight.value.toDouble(), xScale = xScale, domain = domain, stack = stack, layout = layout, hidden = hiddenSet)
    val pendingAlpha by animateFloatAsState(
        targetValue = if (pending) style.plotPendingOpacity else 1f,
        animationSpec = if (reduced) snap() else tween(durationMillis = style.pendingDurationMs, easing = style.pendingEasing.toCubicBezierEasing()),
        label = "chart-pending",
    )
    val readout = when (data) {
        is WerewolfChartData.Rows -> inspected?.let { data.rows.getOrNull(it) }?.let { row ->
            WerewolfChartModel.readout(row, data.series, hiddenSet, labels) { value, id ->
                WerewolfChartFormatting.formatNumber(value, id, formatValue, locale)
            }
        }
        is WerewolfChartData.Parts -> WerewolfChartFormatting.partReadout(data.items, inspected, labels, locale, formatValue)
    }
    val readoutAlpha by animateFloatAsState(
        targetValue = if (readout != null) 1f else 0f,
        animationSpec = if (reduced) snap() else tween(durationMillis = style.readoutDurationMs, easing = style.readoutEasing.toCubicBezierEasing()),
        label = "chart-readout",
    )
    Column(modifier = modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(style.rootGap)) {
        if (type != WerewolfChartType.Sparkline) {
            Column(
                modifier = Modifier.fillMaxWidth().alpha(readoutAlpha).semantics { liveRegion = LiveRegionMode.Polite },
                verticalArrangement = Arrangement.spacedBy(style.legendItemGap),
            ) {
                if (readout != null) {
                    BasicText(text = readout.title, style = TextStyle(color = style.readoutLabelColor, fontSize = style.readoutLabelFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(style.legendGap), verticalArrangement = Arrangement.spacedBy(style.legendItemGap)) {
                        readout.entries.forEach { entry ->
                            BasicText(
                                text = "${entry.label}: ${entry.value}",
                                style = TextStyle(color = style.readoutValueColor, fontSize = style.readoutValueFontSize, fontWeight = FontWeight.Medium, fontFamily = fonts.resolve(WerewolfFontRole.Mono), fontFeatureSettings = "tnum"),
                            )
                        }
                    }
                } else {
                    BasicText(text = " ", style = TextStyle(fontSize = style.readoutLabelFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)), modifier = Modifier.semantics { hideFromAccessibility() })
                    BasicText(text = " ", style = TextStyle(fontSize = style.readoutValueFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Mono)), modifier = Modifier.semantics { hideFromAccessibility() })
                }
            }
        }
        Box(modifier = Modifier.fillMaxWidth().heightIn(min = resolvedHeight).alpha(pendingAlpha), contentAlignment = Alignment.Center) {
            when (state) {
                is WerewolfChartState.Valid -> WerewolfChartPlotView(
                    type = type, label = label, data = data, hidden = hiddenSet, height = resolvedHeight,
                    interactive = resolvedInteractive, haptics = haptics, pending = pending, locale = locale,
                    labels = labels, formatValue = formatValue, xScale = xScale, formatX = formatX,
                    domain = domain, axes = axes, grid = resolvedGrid, stack = stack, orientation = orientation,
                    layout = layout, style = style, inspected = inspected, onInspect = { inspected = it },
                )
                is WerewolfChartState.Empty -> BasicText(text = labels.empty, style = TextStyle(color = style.plotAxisColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))
                is WerewolfChartState.AllHidden -> BasicText(text = labels.noSeries, style = TextStyle(color = style.plotAxisColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))
                is WerewolfChartState.ZeroTotal -> BasicText(text = labels.zeroTotal, style = TextStyle(color = style.plotAxisColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))
                is WerewolfChartState.Invalid -> BasicText(text = "${labels.invalid}: ${state.message}", style = TextStyle(color = style.invalidColor, fontSize = style.rootFontSize, fontFamily = fonts.resolve(WerewolfFontRole.Sans)))
            }
        }
        if (resolvedLegend && data is WerewolfChartData.Rows) {
            val distinguish = data.series.size > WerewolfChartModel.PATTERN_THRESHOLD || differentiate
            if (largeText) {
                Column(verticalArrangement = Arrangement.spacedBy(style.legendGap)) {
                    data.series.forEachIndexed { index, item ->
                        WerewolfChartLegendItem(type = type, label = item.label, paletteIndex = index, style = style, comparison = item.comparison, distinguish = distinguish, hidden = item.id in hiddenSet, onToggle = { toggleSeries(item.id) })
                    }
                }
            } else {
                FlowRow(horizontalArrangement = Arrangement.spacedBy(style.legendGap), verticalArrangement = Arrangement.spacedBy(style.legendItemGap)) {
                    data.series.forEachIndexed { index, item ->
                        WerewolfChartLegendItem(type = type, label = item.label, paletteIndex = index, style = style, comparison = item.comparison, distinguish = distinguish, hidden = item.id in hiddenSet, onToggle = { toggleSeries(item.id) })
                    }
                }
            }
        }
        if (data is WerewolfChartData.Parts) {
            val coloredCount = data.items.count { it.role != WerewolfChartItemRole.Other }
            val distinguish = coloredCount > WerewolfChartModel.PATTERN_THRESHOLD || differentiate
            val shares = WerewolfChartGeometry.normalizedShares(data.items.map { it.value })
            Column(verticalArrangement = Arrangement.spacedBy(style.legendGap)) {
                data.items.forEachIndexed { index, item ->
                    val pIndex = if (item.role == WerewolfChartItemRole.Other) -1 else data.items.take(index).count { it.role != WerewolfChartItemRole.Other }
                    val valueStr = WerewolfChartFormatting.formatNumber(item.value, item.id, formatValue, locale)
                    val shareStr = WerewolfChartFormatting.formatPercentAt(shares, index, locale)
                    WerewolfChartLegendItem(type = type, label = item.label, paletteIndex = maxOf(0, pIndex), style = style, valueText = valueStr, shareText = shareStr, distinguish = distinguish, isOther = item.role == WerewolfChartItemRole.Other)
                }
            }
        }
    }
}
